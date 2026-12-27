/** Page object for the Issues Viewer. */
export class IssuesViewerPage {
  constructor(page) {
    this.page = page;
    this.banner = page.getByRole('banner');
    this.rail = page.getByRole('complementary', { name: 'Issues' });
    this.document = page.getByRole('main');
    this.rows = this.rail.getByRole('listitem').getByRole('button');
    this.backButton = page.getByRole('button', { name: /Back to issue/ });
    this.progress = page.getByRole('progressbar', { name: 'Slice completion' });
  }

  async open(url) {
    await this.page.goto(url);
  }

  row(title) {
    return this.rows.filter({ hasText: title });
  }

  async select(title) {
    await this.row(title).click();
  }

  async filter(name) {
    await this.rail.getByRole('button', { name, exact: true }).click();
  }

  async hideEpics() {
    await this.rail.getByRole('checkbox', { name: 'Hide epics' }).check();
  }

  async follow(linkName) {
    await this.document.getByRole('link', { name: linkName }).click();
  }

  heading(name) {
    return this.document.getByRole('heading', { level: 1, name });
  }

  checkbox(name) {
    return this.document.getByRole('checkbox', { name, exact: true });
  }

  stat(label) {
    return this.rail.locator('.stats__row').filter({ hasText: label }).locator('.stats__value');
  }
}
