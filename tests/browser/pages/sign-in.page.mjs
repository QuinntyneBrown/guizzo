export class SignInPage {
  constructor(app) {
    this.app = app;
    this.page = app.page;
  }
  async signIn(passphrase) {
    await this.app.input("Passphrase").fill(passphrase);
    await this.app.click("Sign in");
  }
  main() {
    return this.page.getByRole("main");
  }
}
