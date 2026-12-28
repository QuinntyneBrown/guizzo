export class QueuePage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open() {
    return this.app.open("/queue");
  }
  queue() {
    return this.page.getByRole("region", { name: "Rolling queue" });
  }
  workflows() {
    return this.page.getByRole("region", { name: "Saved workflows" });
  }
  dialog() {
    return this.page.getByRole("dialog");
  }
  turnOn() {
    return this.queue().getByRole("button", { name: "Turn on queue" }).click();
  }
  review(title) {
    return this.app.click("Review and start " + title);
  }
}
