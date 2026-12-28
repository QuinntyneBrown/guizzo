export class JobsPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open(dispatchId) {
    return this.app.open(dispatchId ? "/jobs?id=" + dispatchId : "/jobs");
  }
  main() {
    return this.page.getByRole("main");
  }
  resolve() {
    return this.page.getByRole("button", { name: "Resolve" });
  }
}
