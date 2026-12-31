const messages = {
  INVALID_REGION_DECODE: "Check region channels, scale, byte mask and shift.",
  INVALID_REGION_SKIN: "Supply ordered skin limits and a minimum weight in [0, 1].",
  INVALID_REGION_SPECULAR: "Supply up to five finite, nonnegative highlight strengths.",
  INVALID_AXES: "Supply finite, nonzero head axes.",
  SKEWED_AXES: "Supply perpendicular head axes.",
  INVALID_CENTRE: "Supply a finite face centre.",
  INVALID_NOSE: "Supply two finite cosines for the nose line.",
  INVALID_SPILL_CENTRE: "Supply three finite spill coordinates.",
  INVALID_SPILL_RADIUS: "Spill radius must be finite and positive.",
  INVALID_SPILL_COLOUR: "Supply three finite, nonnegative spill channels.",
  INVALID_SCATTERING: "Supply three finite, nonnegative channels per scattering colour.",
  INVALID_SKIN_WEIGHT: "Skin weights must be in [0, 1].",
  INCOMPATIBLE_HAIR: "Supply hairScattering only for hair.",
  INVALID_HAIR_SCATTERING: "Supply three hair scattering channels in [0, 1].",
  INVALID_FRINGE: "Front hair requires a Hair draw and posed head axes.",
  INCOMPATIBLE_PART: "Skin, fabric and spill inputs require a classic body.",
  INVALID_SLOTS: "Supply up to five finite, nonnegative entries per slot table and a skin slot in [0, 4].",
  INVALID_MATCAP: "Supply up to five matcaps with a sheet in [0, 4] and finite, nonnegative numbers.",
  MISSING_MASK: "Supply a light map for the skin mask.",
  MISSING_FABRIC_MASK: "Supply a fabric mask texture.",
  INVALID_FABRIC_MASK: "Fabric density and edge must be in [0, 1].",
} as const;

/** A rejected material input. Catch it at the host boundary, before drawing. */
export class ChromaError extends RangeError {
  override readonly name = "ChromaError";
  /** Stable category for recovery without parsing the message. */
  readonly code: keyof typeof messages;

  constructor(code: keyof typeof messages) {
    super(messages[code]);
    this.code = code;
  }

  /** One log record without input data or a stack. */
  toJSON() {
    return { level: "error", source: "chroma", code: this.code, message: messages[this.code] } as const;
  }
}
