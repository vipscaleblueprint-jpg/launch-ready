/*
 * Phone layouts are drawn on a 390-wide screen: `m(n)` is n pixels there, and
 * grows (to at most 1.55×) on wider portrait screens. `--m` is set by the
 * `.mobile-root` class (mobile.css) on every phone section. Where it matters,
 * it also shrinks on short screens so a fixed-height layout still fits.
 */
export const m = (n) => `calc(${n} * var(--m))`
// Scroll travel (in `--m` units) that MobilePlate holds before unsticking.
// Split over its 4 steps, so it must be long enough that a normal flick can't
// jump past one (440 left ~110 per step, which fast scrolls skipped).
export const MOBILE_PLATE_PIN = m(1000)
