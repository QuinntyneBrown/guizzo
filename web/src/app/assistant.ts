import { signal } from '@angular/core';

interface Session {
  prompt(input: string, options: { signal: AbortSignal }): Promise<string>;
  destroy(): void;
}
interface Model {
  availability(): Promise<string>;
  create(options: {
    signal: AbortSignal;
    monitor: (events: EventTarget) => void;
  }): Promise<Session>;
}
export class Assistant {
  private get model() {
    return (window as Window & { LanguageModel?: Model }).LanguageModel;
  }
  private controller?: AbortController;
  status = signal('Unchecked');
  progress = signal(0);
  proposal = signal('');
  text = '';
  previous: string | null = null;
  task = 'Refine prompt';
  async check() {
    try {
      this.status.set((await this.model?.availability()) ?? 'unavailable');
    } catch {
      this.status.set('unavailable');
    }
  }
  cancel() {
    this.controller?.abort();
    this.status.set('Cancelled. Retry or continue manually.');
  }
  async run(download = false) {
    if (!this.model || (!download && this.status() !== 'available')) return;
    const controller = (this.controller = new AbortController());
    const { signal } = controller;
    const original = this.text;
    this.status.set(download ? 'Downloading' : 'Working');
    this.progress.set(0);
    let session: Session | undefined;
    try {
      session = await this.model.create({
        signal,
        monitor: (events) =>
          events.addEventListener('downloadprogress', (e) => {
            if (!signal.aborted) this.progress.set(Math.round((e as ProgressEvent).loaded * 100));
          }),
      });
      signal.throwIfAborted();
      if (!download) {
        const output = await session.prompt(
          this.task + ' and return only JSON {"text":"draft"}. Selected context: ' + original,
          { signal },
        );
        signal.throwIfAborted();
        const data = JSON.parse(output);
        if (
          !data ||
          Object.keys(data).length !== 1 ||
          typeof data.text !== 'string' ||
          !data.text.trim() ||
          data.text.length > 65536 ||
          this.text !== original
        )
          throw Error();
        this.proposal.set(data.text);
      }
      this.status.set('available');
    } catch {
      if (!signal.aborted)
        this.status.set(download ? 'Download failed. Retry.' : 'Invalid proposal. Edit or retry.');
    } finally {
      session?.destroy();
    }
  }
  apply() {
    this.previous = this.text;
    this.text = this.proposal();
    this.proposal.set('');
  }
  undo() {
    if (this.previous !== null) this.text = this.previous;
    this.previous = null;
  }
}
