import { Item, Workspace } from './model';

/** The body of an item as the API accepts it, ready to edit. */
export function toInput(item: Item) {
  return {
    title: item.title, prompt: item.prompt, kind: item.kind, goalId: item.goalId, milestoneId: item.milestoneId,
    featureId: item.featureId, contribution: item.contribution, value: item.value, effort: item.effort,
    ready: item.ready, checks: item.checks.map((c) => c.text), dependencies: [...item.dependencies],
    providers: [...item.providers], estimates: item.estimates.map((e) => ({ ...e })), project: item.project,
    repository: item.repository, ref: item.ref, timeLimitSeconds: item.timeLimitSeconds, costLimit: item.costLimit,
    publish: item.publish, horizon: item.horizon, due: item.due, version: item.version as number | null,
  };
}

export const inInbox = (item: Item) => !item.goalId && !item.milestoneId && !item.featureId && !item.closedAt;

/** The state of a work item and the one step that moves it on. */
export function describe(data: Workspace, item: Item): { state: string; next: string } {
  if (item.closedAt) return { state: 'Closed', next: 'Done' };
  const placement = data.plan.placements.find((p) => p.itemId === item.id);
  const dispatch = data.dispatches.find((d) => d.itemId === item.id);
  if (placement?.open && dispatch) {
    return dispatch.status === 'succeeded'
      ? { state: 'Awaiting review', next: 'Review evidence' }
      : { state: dispatch.label, next: 'Follow the job' };
  }
  if (placement?.scheduled) return { state: 'Approved', next: placement.wait ? 'Waits for the open job' : 'Review and send' };
  if (item.declined) return { state: 'Declined', next: 'Restore it' };
  if (placement?.reason.startsWith('Deferred')) return { state: 'Deferred', next: 'Waits for its date' };
  switch (placement?.constraint) {
    case 1: return { state: item.ready ? 'Not eligible' : 'Draft', next: 'Link a goal' };
    case 2: return { state: 'Blocked', next: placement.reason.replace('2. Waiting for ', 'Finish ') };
    case 3: return item.ready ? { state: 'Not approved', next: 'Approve it' } : { state: 'Draft', next: 'Complete it' };
    case 8: return { state: 'Approved', next: 'Waits for capacity' };
    default: return { state: item.approved ? 'Approved' : 'Blocked', next: placement?.reason ?? 'Open it' };
  }
}
