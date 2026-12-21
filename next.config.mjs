import { existsSync } from "node:fs";
const media = [
  "seal.webp",
  "rose.webp",
  "heart.webp",
  "light.mp4",
  "medium.mp4",
  "high.mp4",
];
export default {
  devIndicators: false,
  env: {
    NEXT_PUBLIC_FILM: media.every((file) => existsSync("public/" + file))
      ? "yes"
      : "no",
  },
};
