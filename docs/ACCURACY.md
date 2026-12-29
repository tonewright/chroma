# Rendering accuracy

## M2c.2a · Classic skin

The first target is Changli's Foundation 01 F5 Cadenza fit. The classic path uses
authored normals and tangents, a tangent-space RG normal, an sRGB base and a linear
light map. On this fit the mask's red channel is near white, its blue is zero and
the auxiliary normal channels are constant. Keep the actual red value. Do not select
a recipe by character name, vertex count or a particular pair of constant bytes.

The preview filters the light boundary using screen-space derivatives. It applies
a warm response on the shadow side. Its width and lighting are artistic estimates.
The three rooms provide repeatable comparisons. None represents a measured game scene.

With a known classic draw, `wornBy` accepts a `response` containing two linear RGB
scattering colours, a minimum skin fraction and either a mask or a fixed fraction.
A missing response uses the preview defaults. An explicit zero remains zero.
The host must match the draw before supplying these values. Cached variants can disagree.

## Proving a match

1. Match the effective body draw to the exact fit, skin variant, shape, pose, game build
   and shader permutation. Record texture views, levels, colour spaces and sampler states.
2. Pair the draw with its camera, lighting, shadow inputs, material constants, render
   targets, exposure and finishing passes. Keep a same-frame reference and a body mask.
3. Reproduce the frame in both hosts. Compare the silhouette first, then linear colour
   inside the mask, the shadow boundary and highlights, then the final display image.
   Report errors and mismatched regions separately on Windows and Linux.
4. Qualify only the matched build and view. A synthetic draw or agreement between the
   editors cannot establish game parity. The first matched game frame is still outstanding.
