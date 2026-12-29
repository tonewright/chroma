# Contributing to Chroma

Start with the [engineering guide](CLAUDE.md) and [decision index](DECISIONS.md).
Please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Build locally

Use Node.js 22.18 or later, Git and npm on Windows or Linux.
Run commands from the repository root. The lockfile pins Scena to a Git commit.
A source installation builds the package with TypeScript. No sibling repository is required.

```sh
npm ci
npx playwright-core install --with-deps chromium-headless-shell
npm run build
```

The host must resolve `@tonewright/scena` at runtime. Use the same module instance for
the application and for Chroma, including when a bundler supplies it from source.
The package is consumed from Git. Publishing to a package registry is disabled.

## Check a change

```sh
npm test
npm run browser
npm run bench:check
npm pack --dry-run
```

The first command compiles the library, the example and the browser fixture, then
checks material selection, project boundaries and documentation. The second runs
an offline WebGL scene using Playwright's pinned Chromium and SwiftShader. Repeated
draws must match byte for byte within a run. For a strict hardware check, install
the full browser with `npx playwright-core install chromium` and run
`npm run browser -- --gpu` (X11 on Linux). Both modes report the browser and renderer
in a single JSON record. Compare results within each backend.

The [layered character benchmark](bench/README.md) checks playback on SwiftShader
with `npm run bench:check`. Run `npm run bench` with full Chromium for GPU timings.

Use `npm run example` to draw the material samples. Inspect the result and explain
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
