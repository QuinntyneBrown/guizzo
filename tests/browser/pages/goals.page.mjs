export class GoalsPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open() {
    return this.app.open("/goals");
  }
  card(title) {
    return this.page.getByRole("region", { name: title, exact: true });
  }
  async show(title) {
    await this.open();
    await this.page.getByRole("link", { name: "Open goal " + title, exact: true }).click();
  }
  fact(name) {
    return this.page.locator(".facts div").filter({ has: this.page.getByText(name, { exact: true }) }).locator("dd");
  }
  checkIns() {
    return this.page.getByRole("region", { name: "Check-ins" });
  }
  dialog() {
    return this.page.getByRole("dialog");
  }
  async create(changes = {}) {
    await this.page.getByRole("button", { name: "New goal", exact: true }).click();
    await this.fill({
      Title: "Grow readership",
      "Outcome metric": "Readers",
      Unit: "people",
      Baseline: "10",
      Target: "30",
      "Target date": "2030-03-04",
      ...changes,
    });
    await this.app.click("Save goal");
  }
  async fill(values) {
    for (const [name, value] of Object.entries(values)) await this.app.input(name).fill(value);
  }
  async record(metric, value) {
    await this.app.click("Record check-in");
    await this.app.input(metric).fill(value);
    await this.app.click("Save check-in");
  }
}
