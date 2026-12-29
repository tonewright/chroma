# Contributing to Chroma

Start with the [engineering guide](CLAUDE.md) and [decision index](DECISIONS.md).
Please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Build locally

Use Node.js 22.18 or later, Git and npm on Windows or Linux.
Run commands from the repository root. The lockfile pins the Scena 0.1.0 release archive and its checksum.
A source installation builds the package with TypeScript. No sibling repository is required.

```sh
npm ci
npx playwright-core install --with-deps chromium-headless-shell
npm run build
```

The host must resolve `@tonewright/scena` at runtime. Use the same module instance for
the application and for Chroma, including when a bundler supplies it from source.
The [installation guide](README.md#get-started) installs both packages from GitHub tags. Registry publishing is disabled.

## Check a change

```sh
npm test
npm run browser
npm run bench:check
npm run example
```

The tests check material selection, module boundaries and local links. They also install the
packed library and Scena in an empty project, verify that both resolve one renderer and compile
the README examples against the installed declarations.

`npm run browser` checks WebGL 2 with Chromium and SwiftShader. To test hardware, install
the full browser with `npx playwright-core install chromium` and run `npm run browser -- --gpu`
(X11 on Linux). Both modes report the browser and renderer in one JSON record.
Compare results within each backend. When changing Playwright, repeat the hardware and
software checks on both platforms. A successful software run alone can hide a browser
that cannot create the hardware context.

The [layered character benchmark](bench/README.md) checks playback on SwiftShader
with `npm run bench:check`. Run `npm run bench` with full Chromium for GPU timings.

Inspect `local/rooms.png`, `local/daylight.png` and `local/indoor.png` from the example. Explain
any intentional image change. A release review also needs a native viewer on each
platform. Report the webview and graphics backend used. See [Comparing builds](docs/ACCURACY.md#comparing-builds).

## Send a change

Describe the problem, the smallest reproduction and how to verify the result.
Use procedural fixtures. Include source for new illustrations. The approved README hand renders
are documented in [Notices](NOTICES.md). Leave game
assets, extracted code, private captures, local file paths and credentials out of
commits, reports and screenshots. Review the [security policy](SECURITY.md) before
reporting a sensitive problem.

Changes to `main` and `release/*` require a pull request with one approval, resolved
conversations and passing Windows and Ubuntu checks. New commits dismiss stale approvals.
Use a feature branch to push revisions during review.

For a new material, document what it reads, its colour spaces and the fallback
when an input is absent. Include a neighbouring material that must remain unchanged.
For a rendering change, report the cost in passes and texture reads along with
any timings and the device used. Contributions use the repository's [licence](LICENSE).
