// Films, pictures and sounds stay on the guest's phone for a day; a changed file may keep its name.
const media = "public, max-age=86400, stale-while-revalidate=86400";
export default {
  devIndicators: false,
  headers: async () => [
    {
      source: "/:file((?:lean/|valley/)?[\\w-]+\\.(?:webp|avif|mp4|m4a|bin))",
      headers: [{ key: "Cache-Control", value: media }],
    },
  ],
};
