/**
 * Outward-rounded fixed-point log2 intervals using the atanh series:
 * ln(x) = 2 * (z + z^3/3 + z^5/5 + ...), z=(x-1)/(x+1).
 * Inputs are exact positive rationals. Returned endpoints are scaled integers.
 */
const ceilDiv = (a, b) => (a + b - 1n) / b;
const floorMul = (a, b, scale) => (a * b) / scale;
const ceilMul = (a, b, scale) => ceilDiv(a * b, scale);

function atanhLnInterval(num, den, scale) {
  if (num < 0n || den <= 0n || num >= den) throw new RangeError('atanh argument must be in [0,1)');
  if (num === 0n) return [0n, 0n];
  const zLo = (num * scale) / den;
  const zHi = ceilDiv(num * scale, den);
  const z2Lo = floorMul(zLo, zLo, scale);
  const z2Hi = ceilMul(zHi, zHi, scale);
  let powerLo = zLo, powerHi = zHi;
  let sumLo = 0n, sumHi = 0n, odd = 1n;
  for (let i = 0; i < 10000; i += 1) {
    sumLo += powerLo / odd;
    sumHi += ceilDiv(powerHi, odd);
    const nextOdd = odd + 2n;
    powerLo = floorMul(powerLo, z2Lo, scale);
    powerHi = ceilMul(powerHi, z2Hi, scale);
    odd = nextOdd;
    // Tail <= 2*z^odd / (odd * (1-z^2)); all values are fixed-point.
    const tail = ceilDiv(2n * powerHi * scale, odd * (scale - z2Hi));
    if (tail <= 1n) {
      return [2n * sumLo, 2n * (sumHi + tail)];
    }
  }
  throw new Error('Logarithm interval did not converge within iteration limit');
}

export function log2RationalInterval(numerator, denominator = 1n, precision = 192) {
  const n = BigInt(numerator), d = BigInt(denominator);
  if (n <= 0n || d <= 0n) throw new RangeError('Logarithm requires a positive rational');
  if (n === d) return Object.freeze({ lower: 0n, upper: 0n, scale: 1n << BigInt(precision) });
  const scale = 1n << BigInt(precision);
  let exponent = 0n, xNum, xDen, sign;
  if (n > d) {
    while (n >= (d << (exponent + 1n))) exponent += 1n;
    xNum = n; xDen = d << exponent; sign = 1;
  } else {
    while ((n << exponent) < d) exponent += 1n;
    xNum = n << exponent; xDen = d; sign = -1;
  }
  const zNum = xNum - xDen;
  const zDen = xNum + xDen;
  const lnX = atanhLnInterval(zNum, zDen, scale);
  const ln2 = atanhLnInterval(1n, 3n, scale);
  const logXLower = (lnX[0] * scale) / ln2[1];
  const logXUpper = ceilDiv(lnX[1] * scale, ln2[0]);
  if (sign === 1) return Object.freeze({ lower: exponent * scale + logXLower, upper: exponent * scale + logXUpper, scale });
  return Object.freeze({ lower: logXLower - exponent * scale, upper: logXUpper - exponent * scale, scale });
}

export function fixedIntervalToNumbers(interval) {
  return Object.freeze({ lower: Number(interval.lower) / Number(interval.scale), upper: Number(interval.upper) / Number(interval.scale) });
}
