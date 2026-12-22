# S4 · Wedding invitation

Next.js App Router, React and TypeScript. Visual demo only. No backend, analytics or RSVP submission.

Use Node 22 and npm ci. Run npm run dev for local preview. For production run npm run build followed by npm start.

## Local media

The film and stills are included. A paper envelope is used if assets are missing. To regenerate the film, use FFmpeg with libx264 and WebP before starting or building.

    bash scripts/media.sh path/to/envelope.mp4 path/to/rose.mp4

Use the original portrait clips (3.73 s and 9.94 s). Start with an empty public directory. The script generates three silent adaptive renditions and three stills. The music is public/song.m4a, cut to a 32.735 s loop plus one repeated second (see src/components/Music.tsx).

## Preview

- /?lang=ru&guest=Анна
- The cover always offers Auto, Light, Medium and High. A link can override the saved preference with /?quality=light. The first 4.55 seconds play on tap, then scrolling controls the film until the final frame.
- ky (default), ru, kk, uz, tr, en

Sample names, time in Bishkek, venue, map and palette live in src/config.ts. Localized copy and addresses live in src/text.ts. Keep schedule and event labels aligned. Run npm run typecheck after editing.
