export class PlanPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open() {
    return this.app.open("/plan");
  }
  column(name) {
    return this.page.getByRole("region", { name, exact: true });
  }
  rows(column) {
    return this.column(column).getByRole("listitem");
  }
  async milestones() {
    await this.app.click("Manage milestones");
    return this.page.getByRole("dialog");
  }
}
