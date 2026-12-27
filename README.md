# Guizzo

A little flash of forward motion. Guizzo helps an individual builder answer
“What should I build next, which long-term goal will it move, and which AI
subscription can do it before reset?”

## Status

Project foundation and a local Issues Viewer. There is no application code or
interface design yet.

## Test

Requires Node.js 22 or later. Install the test dependencies once.

```sh
npm ci
npx playwright install chromium
npm test
```

## Issues

```sh
npm run issues
```

Then open <http://127.0.0.1:4321>. See [Issues](docs/issues/README.md).

## Documentation

- [Project brief](docs/project-brief.md)
- [Integration contracts](docs/integration-contracts.md)
- [Designs and the Magic Patterns project](docs/designs.md)
- [Product epic and milestones](docs/issues/001-guizzo.md)
- [Issues](docs/issues/README.md)
- [Definition of done](docs/definition-of-done.md)
- [Project guidance](AGENTS.md)

## License

[MIT](LICENSE). The included skills come from
[Tutti](https://github.com/QuinntyneBrown/tutti/tree/e83b92fd05e8845a076bf3abd3ac275365aa8529).
