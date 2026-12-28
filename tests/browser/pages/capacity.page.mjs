export class CapacityPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open() {
    return this.app.open("/capacity");
  }
  provider(name) {
    return this.page.getByRole("region", { name, exact: true });
  }
  window(account, label) {
    return this.page.getByRole("group", { name: `${account} ${label}`, exact: true });
  }
  dialog() {
    return this.page.getByRole("dialog");
  }
  history(account, label) {
    return this.app.click(`History for ${account} ${label}`);
  }
  async add(values) {
    await this.app.click("Add window");
    for (const [name, value] of Object.entries(values)) await this.app.input(name).fill(value);
    await this.app.click("Save window");
  }
}
