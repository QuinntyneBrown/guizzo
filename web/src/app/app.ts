import { Assistant } from './assistant';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
const empty = () => ({
  id: '',
  title: '',
  priority: 1,
  date: '',
  metric: '',
  unit: '',
  direction: 'Increase',
  baseline: 0,
  target: 0,
  status: 'Active',
});
type Goal = ReturnType<typeof empty>;
type Check = { goal: string; value: number; note: string; time: string };
const newItem = () => ({
  id: '',
  title: '',
  goal: '',
  window: '',
  milestone: '',
  feature: '',
  project: '',
  repository: '',
  ref: '',
  horizon: 'Next',
  position: 0,
  contribution: 0,
  value: 1,
  effort: 1,
  estimate: 0,
  dependency: '',
  acceptance: '',
  approved: false,
  ready: false,
  now: false,
  declined: false,
  until: null as string | null,
  deadline: '',
  pin: false,
});
type Item = ReturnType<typeof newItem>;
const newWindow = () => ({
  id: '',
  provider: 'codex',
  account: '',
  label: 'short',
  remaining: null as number | null,
  reserve: 0,
  allowance: null as number | null,
  freshHours: 24,
  renewHours: 0,
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  source: 'manual',
  observed: null as string | null,
  reset: '',
  signedIn: false,
});
type State = {
  now: string;
  jobs: {
    agent: string | null;
    summary: string | null;
    waiting: string | null;
    goal: string | null;
    effort: number | null;
    aligned: boolean | null;
    id: string;
    accepted: string | null;
  }[];
  previews: {
    id: string;
    body: string;
    destination: string;
    account: string;
    provider: string;
    labels: string[];
  }[];
  manual: boolean;
  configured: boolean;
  fixture: boolean;
  sample: boolean;
  history: ReturnType<typeof newWindow>[];
  capacity: {
    available: number | null;
    unused: number | null;
    status: string;
    ageHours: number | null;
    held: number;
    used: number | null;
  }[];
  windows: ReturnType<typeof newWindow>[];
  plan: { item: Item; reason: string }[];
  goals: Goal[];
  checks: Check[];
  revision: number;
};
@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  assist = new Assistant();
  state = signal<State | null>(null);
  error = signal('');
  draft = empty();
  review = false;
  week = new Date().toLocaleDateString('sv-SE');
  inWeek(instant: string) {
    const start = new Date(this.week + 'T00:00:00');
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const date = new Date(instant);
    return date >= start && date < end;
  }
  title(id: string, s: State) {
    return s.plan.find((d) => d.item.id === id)?.item.title;
  }
  metric(c: Check, s: State) {
    return s.goals.find((g) => g.id === c.goal)?.metric;
  }
  accepted(s: State) {
    return s.jobs.filter((j) => j.accepted && this.inWeek(j.accepted));
  }
  alignment(s: State, id?: string) {
    const jobs = this.accepted(s).filter((j) => !id || j.goal === id);
    if (!jobs.length) return 'no accepted work';
    if (jobs.some((j) => j.effort == null || j.aligned == null)) return 'unknown';
    const total = jobs.reduce((sum, j) => sum + j.effort!, 0);
    const points = jobs.reduce((sum, j) => sum + (j.aligned ? j.effort! : 0), 0);
    return (
      Math.round((100 * points) / total) +
      '% · ' +
      points +
      ' of ' +
      total +
      ' points · ' +
      Math.round((100 * (total - points)) / total) +
      '% unaligned'
    );
  }
  efficiency(s: State, index: number) {
    const w = s.windows[index],
      c = s.capacity[index];
    if (w.allowance == null || w.allowance <= w.reserve || c.used == null || c.available == null)
      return 'unknown · excluded from averages';
    const usable = w.allowance - w.reserve;
    return (
      Math.round((100 * c.used) / usable) +
      '% · ' +
      Math.max(0, usable - c.used) +
      ' requests unused' +
      (c.status === 'Estimated' ? ' · estimated' : '')
    );
  }
  drift(s: State) {
    const active = s.goals.filter((g) => g.status === 'Active');
    return [
      ...active
        .filter((g) => !this.accepted(s).some((j) => j.goal === g.id))
        .map((g) => g.title + ' · no accepted work'),
      ...active
        .filter((g) => g.date < new Date(s.now).toLocaleDateString('sv-SE'))
        .map((g) => g.title + ' · past target date'),
      ...s.plan
        .filter((d) => d.item.ready && !d.item.contribution)
        .map((d) => d.item.title + ' · no contribution'),
      ...this.accepted(s)
        .filter((j) => j.aligned === false)
        .map((j) => this.title(j.id, s) + ' · unaligned'),
    ];
  }

  job(id: string, s: State) {
    return s.jobs.find((j) => j.id === id);
  }
  started(id: string, s: State) {
    return s.jobs.some((j) => j.id === id);
  }
  observed(s: State) {
    return s.checks.some((c) => this.inWeek(c.time));
  }
  unlinked(s: State) {
    return s.plan.filter((d) => !d.item.goal).length;
  }
  blocked(s: State) {
    return s.plan.filter((d) => /^\d+\./.test(d.reason)).length;
  }
  deferTimes: Record<string, string> = {};
  override(id: string, mode: string) {
    const until = mode === 'defer' ? new Date(this.deferTimes[id]).toISOString() : null;
    return this.request('override', { id, mode, until });
  }
  previewId = '';
  preview(i: Item, s: State) {
    return s.previews.find((p) => p.id === i.id);
  }
  whatIf = false;
  proposedReserve = 0;
  windowId = '';
  compared = signal<{ id: string; reserve: number; revision: number; lines: string[] } | null>(
    null,
  );
  async simulate(apply = false) {
    const s = this.state()!;
    const id = this.windowId || s.windows[0].id;
    const reserve = this.proposedReserve;
    const previous = this.compared();
    if (apply) {
      if (previous?.revision === s.revision && previous.id === id && previous.reserve === reserve)
        await this.request('simulate', { id, reserve, apply: true });
      this.compared.set(null);
      return;
    }
    try {
      const reply = await fetch('/api/simulate/' + s.revision, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, reserve, apply: false }),
      });
      if (!reply.ok) throw Error();
      const next: State['plan'] = await reply.json();
      this.compared.set({
        id,
        reserve,
        revision: s.revision,
        lines: s.plan.map(
          (d) =>
            d.item.title +
            ' · ' +
            d.reason +
            ' → ' +
            next.find((n) => n.item.id === d.item.id)?.reason,
        ),
      });
    } catch {
      this.error.set('Check reserve or reload to review changes.');
    }
  }
  identity = signal('');
  async identify() {
    this.identity.set('Checking local Tutti…');
    try {
      const response = await fetch('/api/identity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const value = await response.json();
      this.identity.set(response.ok ? 'Connected · ' + value.name : value);
    } catch {
      this.identity.set('Check the local Tutti service.');
    }
  }
  profiles = ['claude', 'codex', 'agy', 'copilot'];
  item = newItem();
  win = newWindow();
  roadmap = false;
  groupBy = 'Horizon';
  goalFilter = '';
  providerFilter = '';
  readyFilter = '';
  approvalFilter = '';
  clearFilters() {
    this.goalFilter = this.providerFilter = this.readyFilter = this.approvalFilter = '';
  }
  groups(s: State) {
    const map = new Map<string, State['plan']>();
    for (const d of [...s.plan].sort((a, b) => a.item.position - b.item.position)) {
      const i = d.item;
      const goal = s.goals.find((g) => g.id === i.goal);
      if (this.goalFilter && this.goalFilter !== i.goal) continue;
      if (
        this.providerFilter &&
        s.windows.find((w) => w.id === i.window)?.provider !== this.providerFilter
      )
        continue;
      if (this.readyFilter && this.readyFilter !== (i.ready ? 'Ready' : 'Draft')) continue;
      if (this.approvalFilter && this.approvalFilter !== (i.approved ? 'Approved' : 'Not approved'))
        continue;
      const key =
        this.groupBy === 'Goal'
          ? goal?.title || 'Inbox'
          : this.groupBy === 'Date'
            ? i.deadline || 'Undated'
            : i.horizon;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(d);
    }
    return [...map.entries()];
  }
  reasons(s: State) {
    const failures = s.plan.filter((d) => /^\d+\./.test(d.reason)).map((d) => d.reason);
    return [...new Set(failures)].map(
      (reason) => reason + ' × ' + failures.filter((x) => x === reason).length,
    );
  }
  next(s: State) {
    if (!s.goals.length) return 'Next action · Create a goal';
    const first = s.plan[0];
    if (first?.reason === 'Scheduled') return 'Next action · ' + first.item.title;
    if (first?.reason.startsWith('3.') && first.item.ready)
      return 'Review and approve · ' + first.item.title;
    if (!s.windows.length || s.capacity.some((c) => ['Unknown', 'Stale'].includes(c.status)))
      return 'Enter allowances to check capacity';
    return 'Add or prepare work for an active goal';
  }
  explanation(i: Item, s: State) {
    const w = s.windows.find((w) => w.id === i.window);
    const account = s.windows.filter((o) => o.account === w?.account && o.provider === w?.provider);
    const reset = account.map((o) => o.reset).sort()[0];
    const estimated = account.some((o) => s.capacity[s.windows.indexOf(o)].status === 'Estimated');
    const goal = s.goals.find((g) => g.id === i.goal);
    return (
      'Why now · priority ' +
      goal?.priority +
      ' · contribution × value ' +
      i.contribution * i.value +
      ' · deadline ' +
      (i.deadline || 'unknown') +
      ' · milestone ' +
      (i.milestone || 'unknown') +
      '. ' +
      w?.provider +
      ' ' +
      w?.account +
      ' is approved and fits ' +
      (account.length === 1 ? 'the account window' : 'all ' + account.length + ' windows') +
      '. Earliest reset ' +
      this.local(reset) +
      ' · ' +
      i.estimate +
      ' requests · ' +
      (estimated ? 'estimated capacity' : 'manual capacity') +
      '.'
    );
  }
  describe(i: Item, s: State) {
    const w = s.windows.find((w) => w.id === i.window);
    const goal = s.goals.find((g) => g.id === i.goal);
    return (
      (goal ? goal.title + ' · priority ' + goal.priority : 'Inbox') +
      ' · ' +
      (w ? w.provider + ' ' + w.account : 'No account')
    );
  }
  local(instant: string) {
    return new Date(instant).toLocaleString();
  }
  async saveWindow() {
    if (!this.win.reset) return this.error.set('Enter a reset time.');
    await this.request('windows', { ...this.win, reset: new Date(this.win.reset).toISOString() });
  }
  async saveItem() {
    if (await this.request('items', this.item)) this.item = newItem();
  }
  editItem(i: Item) {
    this.item = { ...i };
  }
  approve(i: Item) {
    this.request('items', { ...i, approved: !i.approved });
  }
  values: Record<string, number> = {};
  notes: Record<string, string> = {};
  theme = localStorage.getItem('theme') ?? 'system';
  setTheme(theme: string) {
    this.theme = theme;
    localStorage.setItem('theme', theme);
    if (theme === 'system') delete document.documentElement.dataset['theme'];
    else document.documentElement.dataset['theme'] = theme;
  }
  constructor() {
    this.setTheme(this.theme);
    void this.request();
    setInterval(() => void this.refreshPlan(), 1500);
  }
  notice = signal('');
  private async refreshPlan() {
    const previous = this.state();
    if (!previous || (!previous.windows.length && !previous.plan.length)) return;
    try {
      const response = await fetch('/api');
      if (!response.ok) return;
      const latest: State = await response.json();
      if (this.state() !== previous) return;
      if (latest.revision !== previous.revision) {
        this.notice.set('Changes in another tab. Reload before saving.');
        return;
      }
      if (
        JSON.stringify(previous.plan) !== JSON.stringify(latest.plan) ||
        JSON.stringify(previous.capacity) !== JSON.stringify(latest.capacity)
      ) {
        this.state.set(latest);
        this.notice.set('Plan refreshed. ' + this.next(latest));
      }
    } catch {
      this.notice.set('Offline. Displaying the last plan.');
    }
  }
  pending = signal(false);
  loading = signal(false);
  failed = signal<{ path: string; body: unknown } | null>(null);
  async retry() {
    const failed = this.failed();
    if (!failed) return;
    if (failed.body === this.draft) return this.save();
    if (failed.body === this.item) return this.saveItem();
    return this.request(failed.path, failed.body);
  }
  async request(path = '', body?: unknown) {
    if (this.pending()) return false;
    this.pending.set(true);
    this.failed.set(null);
    const timer = setTimeout(() => this.loading.set(true), 300);
    this.error.set('');
    try {
      const response = await fetch(
        '/api' + (path ? '/' + path + '/' + this.state()?.revision : ''),
        path
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            }
          : {},
      );
      if (!response.ok) {
        if (response.status === 409) {
          const latest: State = await (await fetch('/api')).json();
          const id = (body as { id?: string })?.id;
          const current =
            path === 'goals'
              ? latest.goals.find((g) => g.id === id)
              : latest.plan.find((d) => d.item.id === id)?.item;
          this.error.set(
            'Workspace changed. Your draft is preserved. Review the newer values before reloading. ' +
              (current ? JSON.stringify(current) : ''),
          );
        } else {
          const issue = await response.json().catch(() => null);
          this.error.set(typeof issue === 'string' ? issue : 'Check the required fields.');
        }
        return false;
      }
      const result: State = await response.json();
      if (!this.state()) this.week = new Date(result.now).toLocaleDateString('sv-SE');
      this.previewId = '';
      this.compared.set(null);
      this.state.set(result);
      return true;
    } catch {
      this.failed.set({ path, body });
      this.error.set('Cannot reach Guizzo. Your changes are still here.');
      return false;
    } finally {
      clearTimeout(timer);
      this.loading.set(false);
      this.pending.set(false);
    }
  }
  edit(g: Goal) {
    this.draft = { ...g };
  }
  async save() {
    if (await this.request('goals', this.draft)) this.draft = empty();
  }
  update(g: Goal, status: string) {
    this.request('goals', { ...g, status });
  }
  history(g: Goal) {
    return this.state()?.checks.filter((c) => c.goal === g.id) ?? [];
  }
  progress(g: Goal) {
    const c = this.history(g).at(-1);
    return c
      ? Math.round((100 * (c.value - g.baseline)) / (g.target - g.baseline)) + '%'
      : 'unknown';
  }
  async record(g: Goal) {
    if (
      await this.request('checks', { goal: g.id, value: this.values[g.id], note: this.notes[g.id] })
    ) {
      delete this.values[g.id];
      delete this.notes[g.id];
    }
  }
}
