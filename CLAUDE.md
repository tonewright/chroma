# Working on Chroma

Read [Contributing](CONTRIBUTING.md) and the [design guide](docs/DESIGN.md) before editing.
Check the working tree and preserve unrelated changes.

- Keep asset decoding and UI in the host, material rules in the profile and reusable GPU passes in Scena.
  Use only Scena’s public API. Keep builds independent of sibling checkouts.
- Select materials from part and texture data. Keep character names, filenames and host IDs out of the rules.
- Keep imports acyclic and modules focused, with at most 500 lines of code. Export public names from `src/index.ts`.
  Document units, defaults and errors. Explain non-obvious constants.
- Treat frames and bindings as immutable. Build lighting tables once and avoid synchronous GPU queries.
- Work in linear light. Preserve explicit zeros and distinguish missing inputs from estimates.
  Throw `ChromaError` for invalid inputs and leave logging to the caller.
- Test selection and rendered output with generated fixtures. Review the diff and report untested platforms.
  Review substantial changes for architecture, performance and documentation.
- Keep private assets and captures out of Git. Host animations as versioned release assets.
  Publish releases or change visibility only with maintainer approval. Omit attribution trailers.
