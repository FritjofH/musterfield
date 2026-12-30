/**
 * Maths that gives the same result in every browser. They round `Math.pow`, `**` and `Math.hypot` differently, and two
 * players in one maze would drift apart. `tests/exact.test.ts` keeps those out of the rules.
 */

const LN2 = 0.6931471805599453;

/** x as m · 2^k, with m near 1. */
function split(x: number): [m: number, k: number] {
  let k = 0;
  for (; x > 1.5; x /= 2) k++;
  for (; x < 0.75; x *= 2) k--;
  return [x, k];
}

function ln(x: number): number {
  const [m, k] = split(x), y = (m - 1) / (m + 1);
  let sum = 0;
  for (let i = 1, term = y; i < 40; i += 2, term *= y * y) sum += term / i;
  return 2 * sum + k * LN2;
}

function exp(v: number): number {
  const k = Math.floor(v / LN2 + 0.5), rest = v - k * LN2, step = k > 0 ? 2 : 0.5;
  let sum = 1;
  for (let i = 1, term = rest; i < 24; i++, term *= rest / i) sum += term;
  for (let i = Math.abs(k); i > 0; i--) sum *= step;
  return sum;
}

/** `base` to the power of `exponent`, for a base above zero. */
export const power = (base: number, exponent: number) => (exponent === 0 ? 1 : exp(exponent * ln(base)));

export const hypot = (x: number, y: number) => Math.sqrt(x * x + y * y);
