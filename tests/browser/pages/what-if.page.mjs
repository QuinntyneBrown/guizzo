/** Shows every item with the reason it is or isn't scheduled, current and simulated. */
export class WhatIfPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open() {
    return this.app.open("/what-if");
  }
  current() {
    return this.page.getByRole("region", { name: "Current plan" });
  }
  simulated() {
    return this.page.getByRole("region", { name: "Simulated plan" });
  }
  row(title, region = this.current()) {
    return region.getByRole("listitem").filter({ hasText: title });
  }
}
