# S4 · Wedding invitation

Next.js App Router, React and TypeScript. Replies, visits and personal links go to the shared client admin (site ID `s4`, src/config/invitation-site.ts). In a copy, replace the ID with the one from the owner cabinet; never write the six-digit client code here.

Use Node 22 and npm ci. Run npm run dev for local preview. For production run npm run build followed by npm start.

## Local media

The film and stills are included. A paper envelope is used if assets are missing. To regenerate the film, use FFmpeg with libx264 and WebP before starting or building.

    bash scripts/media.sh path/to/envelope.mp4 path/to/rose.mp4

Use the original portrait clips (3.73 s and 9.94 s). Start with an empty public directory. The script generates three silent adaptive renditions and three stills. The music is public/song.m4a, cut to a 32.735 s loop plus one repeated second (see src/components/Music.tsx). public/opening.m4a is the envelope clip's own sound (its quiet shimmer raised and stretched to begin with the first frame, with a short tail). It starts together with the film and the song rises as the envelope opens (HANDOVER in Music.tsx).

## Preview

- /?lang=ru&guest=Анна
- The film and effects are chosen for the device automatically; for checks a link can force them with /?quality=light, medium or high. The first 4.55 seconds play on tap, then scrolling controls the film until the final frame.
- ky (default), ru, kk, uz, tr, en

For a client copy follow docs/COPY_TEMPLATE.md. Sample names, dates, venue, map and palette live in src/config.ts, localized copy and addresses in src/text.ts. Keep `schedule`, `scenes` and the event labels aligned. After editing run npm run typecheck, build and npm test (one part alone: `npm test -- files`, `guests`, `film` or `flight`).

## Love story

src/components/Tale.tsx runs the section, taleTime.ts is its clock (sparks, words and film), taleLight.ts draws the rose, book, lake and heart with WebGL points. Texts and years are in src/tale.ts; the drawings follow this sample story, so change them together. Without WebGL or with reduced motion the chapters stay as plain cards over the film.

## The valley

After the letter the page becomes one flight through a living 3D valley: the flower wreath with the countdown, the golden date over the road, the five places of the programme, the gate and the house with the name of the restaurant, the silk in the colours of the dress code, the moon over the form. The answer of the guest flies to the moon with a dove, then the sky fills with fireworks.

- `src/valley/plan.ts` is the timetable: which screen of scrolling belongs to which place. The camera (`voyage.ts`), the words (`src/components/Voyage.tsx`) and the film (`director.ts`) follow it.
- `world.ts` unpacks the valley and draws land, plants and buildings; `wonders.ts` everything that carries the data of the couple (date, names, restaurant, silk) and the balloons, lanterns and doves; `ride.ts` the car; `dome.ts` sky, stars and moon; `sparks.ts` dust, petals and fireworks.
- The hand of the guest: a finger leaves golden dust and moves the silk, a tap on the night sky launches a firework, tilting the phone moves the camera.
- Medium and strong phones get the valley on a medium or fast network (about 1.6 MB, loaded after the opening). It takes its place only while the guest cannot see it. Everybody else, and everybody who asked for less motion, keeps the painted scenes; so does a phone that turns out to be too slow. Check with `?valley=on` or `?valley=off`.
- `public/valley` is built by Blender 5 as a Python module, without any outside models: `scripts/valley` holds the whole valley as code. `bake.py evening` and `bake.py night` compute the light (about 25 minutes each on four cores), `export.py` packs the result; count `EDITION` in `voyage.ts` on after that. Data of the couple is not in these files, so a copy never has to build them again.

## Watch as a film

The button on the first screen plays the whole invitation by itself, about two and a half minutes. `src/components/director.ts` moves only the scroll, so every scene plays exactly as under a finger. `ROUTE` is the director's cut: scene, moment on the scene's own clock, bars of music to get there. Texts get as long as they need in every language (20 letters a second), a missing scene (the rings on a weak phone) is left out.

The song is the clock: `BAR` and `FIRST` in Music.tsx are its strong beats, measured from the file. After replacing song.m4a measure them again, otherwise the film still runs, only not on the beat. Without sound it keeps the same pace.

Any touch, wheel or key stops the film, buttons on the cards work as usual. It goes on from the place where the guest has left the page. After the end the last page offers to confirm attendance and to watch again. Guests who asked their phone for less motion get no button. `title.ts` writes the names in gold dust, `Movie.tsx` holds the buttons, `src/app/movie.css` the look.

Keep `.sheet` free of `container-type`, `transform` and `filter`: in older browsers they would carry the fixed header, sky and film away with the page (use `var(--cw)`, one percent of the sheet's width).

## Catalogue buttons

"Templates" and "Order" (src/components/Demo.tsx) appear only on the original template: site ID `s4` and the address in TEMPLATE_SOURCE. A copy with its own ID and domain never shows them, nothing has to be removed.

## Automatic quality

`src/lib/device.ts` judges the phone (what the browser reports, a short speed test, late frames while scrolling) and the network (how fast the first files arrived) separately. The film follows the weaker of the two, effects follow the phone only, pictures and song have a light version in `public/lean`. Check any mix with `?phone=1&net=3` (1 weak, 2 medium, 3 strong). After changing a picture run `python3 scripts/images.py`.
