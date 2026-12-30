/** Finite in JavaScript and still finite as the GPU's 32-bit float. */
export const finite = (v: number): boolean => Number.isFinite(v) && Number.isFinite(Math.fround(v));

/** A finite number of zero or more. */
export const amount = (v: number): boolean => finite(v) && v >= 0;

/** Linear RGB with no negative channel. */
export const isColour = (v: ArrayLike<number>): boolean => v?.length === 3 && Array.from(v).every(amount);
