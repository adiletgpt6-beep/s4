/** Reads public/valley/world.bin, made by scripts/valley/export.py. */
type Plane = [kind: "u8" | "u16" | "index", at: number, n: number, k: number];
export type Shape = { lo: number[]; size: number[]; p: Plane; i: Plane };
export type Copies = { n: number; top: number; p: Plane; q: Plane; s: Plane; a: Plane; b: Plane };
export type Book = {
  sets: Record<string, Shape & { a: Plane; b: Plane; pivot?: number[]; copies: Record<string, Copies> }>;
  models: Record<string, Shape & { a: Plane }>;
  trees: Record<string, Shape & { w: Plane; a: Plane; b: Plane; at: number[][] }>;
  plants: Record<
    string,
    Shape & {
      w: Plane;
      a: Plane;
      b: Plane;
      at: Plane;
      from: number[];
      span: number[];
      sa: Plane;
      sb: Plane;
      far?: Shape & { w: Plane; a: Plane; b: Plane };
    }
  >;
  live: Record<string, Shape & { n: Plane; c: Plane; m: Plane; w?: Plane }>;
  ground: Shape & { d: Plane };
  board: number[];
  height: { x: number[]; y: number[]; lo: number; size: number; z: Plane };
  uv: { edge: number; spread: number; ky: number[]; kv: number[] };
  glows: number[][];
  road: { x: number[]; y: number[]; z: number[]; turn: number[] };
  places: Record<string, { at: number[]; turn: number }>;
  views: number[][];
  wheels: number[][];
  digits: Record<string, { w: number; loops: number[][] }>;
};
export type Pack = { book: Book; read(plane: Plane): Uint8Array | Uint16Array | Uint32Array };

export async function unpack(url: string, signal: AbortSignal): Promise<Pack> {
  const answer = await fetch(url, { signal });
  if (!answer.ok) throw new Error("valley: " + answer.status);
  let data = await answer.arrayBuffer();
  const start = new Uint8Array(data, 0, 2);
  if (start[0] === 0x1f && start[1] === 0x8b)
    data = await new Response(
      new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
  const length = new DataView(data).getUint32(0, true),
    book = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length))) as Book,
    bytes = new Uint8Array(data, 4 + length);
  return {
    book,
    // Numbers are kept as differences, byte by byte: that packs much better.
    read([kind, at, n, k]) {
      const all = n * k;
      if (kind === "u8") {
        const out = new Uint8Array(all);
        for (let c = 0, from = at; c < k; c++)
          for (let i = 0, v = 0; i < n; i++) out[i * k + c] = v = (v + bytes[from++]) & 255;
        return out;
      }
      if (kind === "u16") {
        const out = new Uint16Array(all);
        for (let c = 0, from = at; c < k; c++)
          for (let i = 0, v = 0; i < n; i++, from++)
            out[i * k + c] = v = (v + bytes[from] + (bytes[from + all] << 8)) & 65535;
        return out;
      }
      const out = new Uint32Array(n);
      for (let i = 0, v = 0; i < n; i++) {
        const z =
          bytes[at + i] |
          (bytes[at + n + i] << 8) |
          (bytes[at + 2 * n + i] << 16) |
          (bytes[at + 3 * n + i] << 24);
        out[i] = v += (z >>> 1) ^ -(z & 1);
      }
      return out;
    },
  };
}
