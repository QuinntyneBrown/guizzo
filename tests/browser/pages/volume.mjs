// The data volume of assumption A-07: 20 goals, 1,000 work items, 16 windows and 10,000 history records.
import { DatabaseSync } from "node:sqlite";

export async function fill(app) {
  const goals = [];
  for (let i = 0; i < 20; i++) goals.push(await app.addGoal({ title: "Goal " + (i + 1), priority: (i % 5) + 1 }));
  const windows = [];
  for (const provider of ["claude", "codex", "agy", "copilot"])
    for (const label of ["short", "daily", "weekly", "monthly"])
      windows.push(await app.addWindow({ provider, label, remaining: 1000, allowance: 2000 }));
  const template = await app.addItem({ title: "Item 0", goalId: goals[0] });
  await app.api("POST", "/ideas", { title: "Idea 0" });
  await app.stop();

  const db = new DatabaseSync(app.db);
  const copy = (table, row, changes) => {
    const next = { ...row, ...changes };
    const names = Object.keys(next);
    db.prepare(`insert into ${table} (${names.map((n) => `"${n}"`)}) values (${names.map(() => "?")})`).run(
      ...names.map((n) => next[n]),
    );
  };
  db.exec("begin");
  const item = db.prepare("select * from WorkItems where Id = ?").get(template);
  const idea = db.prepare("select * from WorkItems where Title = 'Idea 0'").get();
  for (let i = 1; i < 999; i++) {
    const inbox = i >= 850;
    copy("WorkItems", inbox ? idea : item, {
      Id: "w-volume-" + i,
      Title: (inbox ? "Idea " : "Item ") + i,
      Position: i + 1,
      ...(inbox ? {} : { GoalId: goals[i % 20], Approved: i % 3 === 0 ? 0 : 1 }),
    });
  }
  const { Id, ...entry } = db.prepare("select * from History limit 1").get();
  for (let i = 0; i < 10_000; i++) copy("History", entry, { ItemId: i % 4 === 0 ? template : "w-volume-" + (i % 849 + 1) });
  db.exec("commit");
  db.close();
  await app.start();
  return { goals, windows, item: template };
}
