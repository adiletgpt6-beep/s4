/**
 * Vercel takes the finished pages over while `next build` is still running, before order.mjs could
 * get its turn. The only place in between is Next's deployment adapter: this one puts the pages in
 * order and passes everything on to the adapter that Vercel has brought along (next.config.mjs).
 */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { order } from "./order.mjs";

// Found and read in the same way as Next does it.
const { resolve } = createRequire(createRequire(import.meta.url).resolve("next")),
  brought = await import(pathToFileURL(resolve(process.env.NEXT_ADAPTER_PATH)).href),
  adapter = brought.default || brought;

export default Object.assign(Object.create(adapter), {
  async onBuildComplete(build) {
    for (const { pathname, fallback } of build.outputs.prerenders)
      if (fallback?.filePath?.endsWith(".html") && !pathname.startsWith("/_")) order(pathname, fallback.filePath);
    await adapter.onBuildComplete?.(build);
  },
});
