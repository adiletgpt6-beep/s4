/** One even blur along the rows. It is written lying on its side: the next one runs the other way. */
function smear(from: Float32Array, to: Float32Array, wide: number, high: number, r: number) {
  const part = 1 / (2 * r + 1);
  for (let y = 0; y < high; y++) {
    const row = y * wide,
      last = row + wide - 1;
    let sum = from[row] * (r + 1);
    for (let x = 1; x <= r; x++) sum += from[Math.min(last, row + x)];
    for (let x = 0; x < wide; x++) {
      to[x * high + y] = sum * part;
      sum += from[Math.min(last, row + x + r + 1)] - from[Math.max(row, row + x - r)];
    }
  }
}
const pause = () => new Promise((next) => setTimeout(next));

/**
 * The embossed flowers of the envelope as lines of golden light. They are found in the picture of
 * the cover itself, where it is brighter than around, so nothing has to be fetched for them.
 */
export async function embers(cover: HTMLImageElement, wide: number) {
  const high = Math.round((wide * cover.naturalHeight) / cover.naturalWidth),
    n = wide * high,
    canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  canvas.width = wide;
  canvas.height = high;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(cover, 0, 0, wide, high);
  const picture = ctx.getImageData(0, 0, wide, high),
    px = picture.data,
    spare = new Float32Array(n);
  // Two even blurs one after another look like a soft lens. The page may move on between them.
  const blur = async (cells: Float32Array, size: number) => {
    const reach = (size * wide) / 720,
      r = Math.max(1, Math.round((Math.sqrt(6 * reach * reach + 1) - 1) / 2)),
      out = new Float32Array(n);
    smear(cells, spare, wide, high, r);
    smear(spare, out, high, wide, r);
    await pause();
    smear(out, spare, wide, high, r);
    smear(spare, out, high, wide, r);
    await pause();
    return out;
  };
  const cells = new Float32Array(n);
  for (let i = 0; i < n; i++) cells[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
  const around = await blur(cells, 14),
    rough = await blur(
      cells.map((v, i) => (v - around[i]) ** 2),
      14,
    ),
    core = cells.map((v, i) => Math.max(0, Math.min(1, Math.max(0, v - around[i] - 4) / (Math.sqrt(rough[i]) + 7) - 0.14))),
    near = await blur(core, 9),
    far = await blur(core, 26);
  for (let i = 0; i < n; i++) {
    const heat = Math.max(0, Math.min(1, core[i] * 1.1 - 0.13));
    px[i * 4] = 255;
    px[i * 4 + 1] = 170 + 74 * heat;
    px[i * 4 + 2] = 60 + 145 * heat;
    px[i * 4 + 3] = 255 * Math.min(1, core[i] * 1.1 + near[i] * 0.8 + far[i] * 0.45);
  }
  ctx.putImageData(picture, 0, 0);
  return canvas;
}
