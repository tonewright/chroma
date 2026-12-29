# Changelog

## Unreleased

- Classic skin uses a mask-weighted shadow ramp, warm transition, reflected fill
  and two highlight widths. The mesh normal stabilises the light boundary while
  the normal map retains fine highlights.
- The fit selector rejects invalid constant channel bytes.
- The package entry point and the Gallery, Studio and Neutral room names are unchanged.
- Character materials use directional edge light, short contact shadows and local outline
  colours. `WUWA.outline` supplies the profile's width, taper and inner stroke mode.
- The example renders skin and cloth samples in Gallery. Scena must provide both screen queries.
