/** A smooth line through all points. It never turns back and slows down where they lie close together. */
export function line(x: number[], y: number[]) {
  const last = x.length - 1,
    slope = x.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - x[i])),
    lean = x.map((_, i) => {
      if (!i || i === last || slope[i - 1] * slope[i] <= 0) return 0;
      const a = x[i] - x[i - 1],
        b = x[i + 1] - x[i];
      return (3 * (a + b)) / ((2 * b + a) / slope[i - 1] + (b + 2 * a) / slope[i]);
    });
  return (v: number) => {
    let i = 0;
    while (i < last - 1 && v > x[i + 1]) i++;
    const gap = x[i + 1] - x[i],
      k = Math.max(0, Math.min(1, (v - x[i]) / gap)),
      q = 1 - k;
    return (
      y[i] * (1 + 2 * k) * q * q +
      lean[i] * gap * k * q * q +
      y[i + 1] * k * k * (3 - 2 * k) -
      lean[i + 1] * gap * k * k * q
    );
  };
}
