import { signal } from '@angular/core';

interface Session {
  prompt(input: string, options: { signal: AbortSignal }): Promise<string>;
  destroy(): void;
}
interface Model {
  availability(options: object): Promise<string>;
  create(options: object): Promise<Session>;
}

export type Task = 'milestones' | 'split' | 'critique' | 'prompt';
export type Draft =
  | { task: 'milestones'; titles: string[] }
  | { task: 'split'; work: { title: string; prompt: string; checks: string[] }[] }
  | { task: 'critique'; notes: string[] }
  | { task: 'prompt'; prompt: string };

const instructions: Record<Task, string> = {
  milestones: 'Propose up to 5 milestones for the goal. Return only JSON {"milestones":[{"title":string}]}.',
  split: 'Split the work into up to 5 bounded tasks. Return only JSON {"work":[{"title":string,"prompt":string,"checks":[string]}]}.',
  critique: 'Say where the planned work does not move the goal metric. Return only JSON {"notes":[string]}.',
  prompt: 'Refine the prompt so that it is bounded and checkable. Return only JSON {"prompt":string}.',
};

/** The same options for the check and the session, so that availability means this session. */
const options = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };

/** Refuses anything beyond the expected shape, so model text can carry no approval, limit or capacity. */
function parse(task: Task, output: string): Draft {
  const data = JSON.parse(output) as Record<string, unknown>;
  const only = (value: unknown, keys: string[]) => {
    if (!value || typeof value !== 'object' || Object.keys(value).sort().join() !== [...keys].sort().join()) throw Error();
    return value as Record<string, unknown>;
  };
  const text = (value: unknown, maximum: number) => {
    if (typeof value !== 'string' || !value.trim() || value.length > maximum) throw Error();
    return value.trim();
  };
  const list = (value: unknown) => {
    if (!Array.isArray(value) || !value.length || value.length > 20) throw Error();
    return value as unknown[];
  };
  switch (task) {
    case 'milestones':
      return { task, titles: list(only(data, ['milestones'])['milestones']).map((m) => text(only(m, ['title'])['title'], 200)) };
    case 'split':
      return {
        task,
        work: list(only(data, ['work'])['work']).map((entry) => {
          const work = only(entry, ['title', 'prompt', 'checks']);
          return {
            title: text(work['title'], 200),
            prompt: text(work['prompt'], 65536),
            checks: list(work['checks']).map((c) => text(c, 500)),
          };
        }),
      };
    case 'critique':
      return { task, notes: list(only(data, ['notes'])['notes']).map((n) => text(n, 1000)) };
    default:
      return { task, prompt: text(only(data, ['prompt'])['prompt'], 65536) };
  }
}

/** Drafts in the browser with its built-in model. Nothing here talks to any server. */
export class Assistant {
  private get model() {
    return (window as Window & { LanguageModel?: Model }).LanguageModel;
  }
  private controller?: AbortController;
  readonly state = signal<'checking' | 'unavailable' | 'downloadable' | 'downloading' | 'available'>('checking');
  readonly working = signal(false);
  readonly progress = signal(0);
  /** Why there is no draft, or why the model can't be used. */
  readonly problem = signal('');

  async check() {
    if (!this.model) {
      this.problem.set('This browser has no on-device model.');
      return this.state.set('unavailable');
    }
    try {
      const state = await this.model.availability(options);
      if (state === 'available' || state === 'downloadable' || state === 'downloading') return this.state.set(state);
      this.problem.set('This device or browser can’t run the on-device model.');
    } catch {
      this.problem.set('The browser could not say whether the model is available.');
    }
    this.state.set('unavailable');
  }

  cancel() {
    this.controller?.abort();
  }

  private async session(signal: AbortSignal) {
    return this.model!.create({
      ...options,
      signal,
      monitor: (events: EventTarget) =>
        events.addEventListener('downloadprogress', (e) => {
          if (!signal.aborted) this.progress.set(Math.round((e as ProgressEvent).loaded * 100));
        }),
    });
  }

  /** Must be called from a click: a download starts only when the owner asks. */
  async download() {
    const controller = (this.controller = new AbortController());
    this.problem.set('');
    this.progress.set(0);
    this.state.set('downloading');
    try {
      (await this.session(controller.signal)).destroy();
      this.state.set('available');
    } catch {
      this.problem.set(controller.signal.aborted ? 'You stopped waiting for the download.' : 'The download failed.');
      this.state.set('downloadable');
    }
  }

  /** Null when there is no usable draft. `problem` then says why. */
  async draft(task: Task, context: string): Promise<Draft | null> {
    const controller = (this.controller = new AbortController());
    this.problem.set('');
    this.working.set(true);
    let session: Session | undefined;
    try {
      session = await this.session(controller.signal);
      const output = await session.prompt(`${instructions[task]}\n\nContext:\n${context}`, { signal: controller.signal });
      controller.signal.throwIfAborted();
      return parse(task, output);
    } catch (error) {
      this.problem.set(
        controller.signal.aborted ? 'Cancelled. Nothing changed.'
          : (error as Error).name === 'QuotaExceededError' ? 'The selected context is too long for the model. Select less and retry.'
          : 'The model’s answer didn’t match the expected shape, so nothing was applied.',
      );
      return null;
    } finally {
      session?.destroy();
      this.working.set(false);
    }
  }
}
