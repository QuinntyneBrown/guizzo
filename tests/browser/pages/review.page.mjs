export class ReviewPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open() {
    return this.app.open("/review");
  }
  region(name) {
    return this.page.getByRole("region", { name });
  }
  async commit(...titles) {
    await this.app.click("Commit next week");
    const dialog = this.page.getByRole("dialog");
    for (const title of titles) await dialog.getByLabel(title).check();
    await this.app.click("Save commitments");
  }
}
