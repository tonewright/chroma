# Design decisions

| Subject | Decision |
| --- | --- |
| [Ownership](docs/DESIGN.md#boundaries) | Keep character rules in Chroma. Consume Scena through the host's public renderer instance. |
| [Material selection](docs/DESIGN.md#material-selection) | Use explicit part metadata when available. Gate a fit by its tangent and map evidence. |
| [Lighting](docs/DESIGN.md#lighting) | Bind rooms once per shading. Keep optional scene lighting separate from the ordered inspection rooms. |
| [Classic skin](docs/ACCURACY.md#classic-skin) | Use the mesh normal for the broad transition and estimate scattering separately for each colour channel. |
| [Face shadows](docs/ACCURACY.md#face-shadows) | A linear angle map and posed axes control self-shadow. Select the secondary gradient explicitly because channel layouts vary. Keep cast shadows separate. Use rounded lighting for eyes and missing inputs. |
| [Eyes and hair](docs/ACCURACY.md#eyes-and-hair) | Select iris detail by an explicit sheet. Keep painted hair accents independent of tangent-based highlights. |
| [Screen effects](docs/ACCURACY.md#screen-effects) | Use Scena's depth queries and filtered outlines. Keep palettes, ranges and albedo tints in the profile. |
| [Verification](docs/ACCURACY.md#comparing-builds) | Separate synthetic rendering checks, cross-platform comparisons and matched game validation. |
