export class NextPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  open() {
    return this.app.open("/");
  }
  main() {
    return this.page.getByRole("main");
  }
  title(name) {
    return this.page.getByRole("heading", { name, exact: true });
  }
}
