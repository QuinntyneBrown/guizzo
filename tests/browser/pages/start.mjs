// A fixed clock, one goal, a confirmed Codex window and a way to add approved work.
export const START = "2027-01-01T00:00:00Z";

export async function start(app, window = {}) {
  await app.at(START);
  await app.api("PUT", "/settings/planning", {
    providers: ["claude", "codex", "agy", "copilot"], concurrency: 5, maxTimeSeconds: 7200, maxCost: 0, freshHours: 8760,
  });
  const goalId = await app.addGoal();
  const windowId = await app.addWindow({ remaining: 100, ...window });
  const add = (title = "Parser", changes = {}) => app.addItem({ title, goalId, estimate: 5, ...changes });
  const send = async (title, changes) => {
    const itemId = await add(title, changes);
    return { itemId, ...(await app.dispatch(itemId)) };
  };
  return { goalId, windowId, add, send };
}
