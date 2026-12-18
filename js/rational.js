/** Exact rational arithmetic for probability calculations. */
export function gcd(a, b) {
  a = a < 0n ? -a : a; b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}
export class Rational {
  constructor(numerator, denominator = 1n) {
    let n = BigInt(numerator), d = BigInt(denominator);
    if (d === 0n) throw new RangeError('Denominator cannot be zero');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
    Object.freeze(this);
  }
  add(other) { other = Rational.from(other); return new Rational(this.n * other.d + other.n * this.d, this.d * other.d); }
  sub(other) { other = Rational.from(other); return new Rational(this.n * other.d - other.n * this.d, this.d * other.d); }
  mul(other) { other = Rational.from(other); return new Rational(this.n * other.n, this.d * other.d); }
  div(other) { other = Rational.from(other); if (other.n === 0n) throw new RangeError('Division by zero'); return new Rational(this.n * other.d, this.d * other.n); }
  compare(other) { other = Rational.from(other); const x = this.n * other.d - other.n * this.d; return x < 0n ? -1 : x > 0n ? 1 : 0; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { return `${this.n}/${this.d}`; }
  static from(value) { return value instanceof Rational ? value : new Rational(value); }
}
export function sumRationals(values) { return values.reduce((a, b) => a.add(b), new Rational(0n)); }
