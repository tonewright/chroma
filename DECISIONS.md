# Design decisions

| Subject | Decision |
| --- | --- |
| [Ownership](docs/DESIGN.md#boundaries) | Keep character rules in Chroma. Require the same Scena 0.1.0 instance as the host. |
| [Material selection](docs/DESIGN.md#material-selection) | Use explicit part metadata when available. Gate a fit by its tangent and map evidence. |
| [Region maps](docs/DESIGN.md#region-maps) | Validate selectors and table sizes when binding a mapped body. Preserve explicit zero strengths and leave absent tables disabled. |
| [Lighting](docs/DESIGN.md#lighting) | Bind rooms once per shading. Keep optional scene lighting separate from the ordered inspection rooms. |
| [Classic skin](docs/ACCURACY.md#classic-skin) | Use the mesh normal for the broad transition and estimate scattering separately for each colour channel. |
| [Face shadows](docs/ACCURACY.md#face-shadows) | A linear angle map and posed axes control self-shadow. Select the secondary gradient explicitly because channel layouts vary. Keep cast shadows separate. Use rounded lighting for eyes and missing inputs. |
| [Eyes and hair](docs/ACCURACY.md#eyes-and-hair) | Select iris detail by an explicit sheet. Keep painted hair accents independent of tangent-based highlights. |
| [Screen effects](docs/ACCURACY.md#screen-effects) | Use Scena's depth queries and filtered outlines. Keep palettes, ranges and albedo tints in the profile. |
| [Browser pin](CONTRIBUTING.md#check-a-change) | Playwright 1.61.1 runs Chromium 149 on both backends. Chromium 151, 153, 156, 159 and 161 failed to create a WebGL 2 hardware context on the Ubuntu WSL2 test system. Retest both paths before upgrading. |
| [Verification](docs/ACCURACY.md#comparing-builds) | Separate synthetic rendering checks, cross-platform comparisons and matched game validation. |
