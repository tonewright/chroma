# Working on Chroma

Read [Contributing](CONTRIBUTING.md) and [Rendering accuracy](docs/ACCURACY.md).
Keep renderer ownership in Scena, decoding and file access in the native hosts, and
material decisions here. Avoid parallel implementations in consumers. Verify changes
on both platforms and identify any gaps in coverage. Use conventional commits,
descriptive branch prefixes such as feature/ and no attribution trailers.
