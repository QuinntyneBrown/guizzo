export class SendPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open(itemId) {
    return this.app.open("/send/" + itemId);
  }
  request() {
    return this.page.getByRole("region", { name: "Exactly what leaves this computer" });
  }
  holds() {
    return this.page.getByRole("region", { name: "What it holds" });
  }
  body() {
    return this.page.getByLabel("Request body");
  }
  sent() {
    return this.page.getByRole("region", { name: "Sent to Tutti" });
  }
  cancel() {
    return this.app.click("Cancel");
  }
  confirm() {
    return this.app.click("Send to Tutti");
  }
}
