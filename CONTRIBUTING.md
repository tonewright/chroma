# Contributing to Chroma

Read the [design guide](docs/DESIGN.md) for material and renderer responsibilities.
Please follow the [code of conduct](https://github.com/tonewright/.github/blob/main/CODE_OF_CONDUCT.md).

For a rendering issue, give the revision, operating system, browser or webview and GPU. Recreate the
problem with a small procedural scene. Name the room and material roles and describe the expected
appearance.

## Build locally

Use Node.js 22.18 or later, Git and npm on Windows or Linux. Run these commands from
the repository root. The lockfile pins the Scena 0.1.0 archive and its checksum.

```sh
npm ci
npx playwright-core install --with-deps chromium-headless-shell
npm run build
```

For application setup, follow the [installation guide](README.md#get-started).
The application and Chroma must resolve the same Scena module.

## Check a change

```sh
npm test
npm run browser
npm run bench:check
npm run example
```

| Command | What it checks |
| --- | --- |
| `npm test` | Selection, imports and links. Installs the packed libraries in an empty project, checks for a shared Scena instance and compiles the README examples. |
| `npm run browser` | WebGL 2 rendering in Chromium with SwiftShader. |
| `npm run bench:check` | Replay stability on a [generated character](bench/README.md). |
| `npm run example` | Writes `daylight.png`, `indoor.png` and `neutral.png` to `local/` for visual review. |

For hardware tests, install full Chromium with `npx playwright-core install chromium`.
Run `npm run browser -- --gpu` and `npm run bench`. Linux requires X11. Record the
renderer and browser. When upgrading Playwright, test both hardware and software on
Windows and Linux. A release review also needs a native viewer on each platform.

## Send a change

Use a topic branch and a present-tense Conventional Commit subject of at most 72 characters.
Describe the problem, reproduction and checks. Update the examples and [changelog](CHANGELOG.md)
for changes to the public API or rendering.

- For new materials, document channels, colour spaces and missing-input behaviour.
- For rendering changes, [compare builds](docs/ACCURACY.md#comparing-builds) on the same scene.
  Include an unaffected material, the device, timings and any extra passes or texture reads.
- Use generated fixtures. Keep game assets, private captures, machine paths and credentials
  out of submissions. Document illustration sources and permissions in [Notices](NOTICES.md).
  See [Security](SECURITY.md) for private reports.

Pull requests to `main` and `release/*` require one approval, resolved conversations and passing
Windows and Ubuntu checks. New commits dismiss stale approvals.
Contributions use the repository’s [licence](LICENSE).
