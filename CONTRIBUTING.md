# Contributing to Chroma

Start with the [engineering guide](CLAUDE.md) and [decision index](DECISIONS.md).
Please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Build locally

Use Node.js 22.18 or later, Git, npm and Chrome with WebGL 2 on Windows or Linux.
Run commands from the repository root. The lockfile pins Scena to a Git commit.
A source installation builds the package with TypeScript. No sibling repository is required.

```sh
npm ci
npm run build
```

The host must resolve `@tonewright/scena` at runtime. Use the same module instance for
the application and for Chroma, including when a bundler supplies it from source.
The package is consumed from Git. Publishing to a package registry is disabled.

## Check a change

```sh
npm test
npm run browser
npm pack --dry-run
```

The first command compiles the library, the example and the browser fixture, then
checks material selection, project boundaries and documentation. The second runs
an offline WebGL scene in Chrome with SwiftShader. It checks the response of the
pixels rather than requiring identical GPU arithmetic across drivers.

Use `npm run example` to redraw the README illustration. Inspect the result and explain
any intentional image change. A release review also needs a native viewer on each
platform. Report the webview and graphics backend used. See [Comparing builds](docs/ACCURACY.md#comparing-builds).

## Send a change

Describe the problem, the smallest reproduction and how to verify the result.
Use procedural fixtures and include the source for any illustration. Leave game
assets, extracted code, private captures, local file paths and credentials out of
commits, reports and screenshots. Review the [security policy](SECURITY.md) before
reporting a sensitive problem.

For a new material, document what it reads, its colour spaces and the fallback
when an input is absent. Include a neighbouring material that must remain unchanged.
For a rendering change, report the cost in passes and texture reads along with
any timings and the device used. Contributions use the repository's [licence](LICENSE).
