export class AssistPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open(itemId) {
    return this.app.open(itemId ? "/assist?item=" + itemId : "/assist");
  }
  main() {
    return this.page.getByRole("main");
  }
  choose(task) {
    return this.app.input("Task").selectOption(task);
  }
  context() {
    return this.page.getByRole("group", { name: "Context the model will see" });
  }
  draft() {
    return this.app.click("Draft on this device");
  }
  proposal() {
    return this.page.getByRole("region", { name: "Proposed changes" });
  }
  ask(expression) {
    return this.page.evaluate(expression);
  }
}
