export class SettingsPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open() {
    return this.app.open("/settings");
  }
  connection() {
    return this.page.getByRole("region", { name: "Tutti connection" });
  }
  async setToken(value) {
    await this.connection().getByRole("button", { name: /^(Add|Replace) token$/ }).click();
    await this.app.input("New client token").fill(value);
    await this.app.click("Save token");
  }
  async removeToken() {
    await this.app.click("Remove token");
    await this.page.getByRole("dialog").getByRole("button", { name: "Remove token" }).click();
  }
  async connect(address, authority) {
    await this.app.input("Address").fill(address);
    await this.app.input("Certificate authority file").fill(authority);
    await this.app.click("Test connection");
  }
}
