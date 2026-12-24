import { fileURLToPath } from "node:url";

// Films, pictures and sounds stay on the guest's phone for a day; a changed file may keep its name.
// For a month after that they are shown at once and looked up again behind the scenes.
const media = "public, max-age=86400, stale-while-revalidate=2592000",
  // The names of the letters carry a number (scripts/fonts.py): they never change.
  letters = "public, max-age=31536000, immutable";
export default {
  devIndicators: false,
  // Vercel brings its own adapter to the build; ours goes first and then calls it.
  ...(process.env.NEXT_ADAPTER_PATH && {
    adapterPath: fileURLToPath(new URL("scripts/adapter.mjs", import.meta.url)),
  }),
  headers: async () => [
    {
      source: "/:file((?:lean/|film/|valley/)?[\\w-]+\\.(?:webp|avif|mp4|m4a|opus|bin))",
      headers: [{ key: "Cache-Control", value: media }],
    },
    { source: "/fonts/:file", headers: [{ key: "Cache-Control", value: letters }] },
  ],
};
