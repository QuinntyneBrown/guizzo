export class WorkPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open(id) {
    return this.app.open("/work/" + id);
  }
  evidence() {
    return this.page.getByRole("region", { name: "Evidence" });
  }
  accept(check) {
    return this.evidence().getByLabel(check, { exact: true }).check();
  }
  close() {
    return this.app.click("Accept and close");
  }
}
