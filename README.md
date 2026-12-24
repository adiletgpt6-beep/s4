# S4 · Wedding invitation

Next.js App Router, React and TypeScript. Replies, visits and personal links go to the shared client admin (site ID `s4`, src/config/invitation-site.ts). In a copy, replace the ID with the one from the owner cabinet; never write the six-digit client code here.

Use Node 22 and npm ci. Run npm run dev for local preview. For production run npm run build followed by npm start.

## Local media

Films, pictures, sounds and letters are included. Each kind has a script that makes all its sizes; run it only after changing the original.

| What | Original | Script |
|---|---|---|
| Opening film and love story, their first pictures, light sounds | the envelope clip and the story film | `scripts/media.sh` |
| Painted scenes | `public/*.webp` | `scripts/images.py` |
| Letters of the six languages | `@fontsource` | `scripts/fonts.py` |

The opening (`public/film/open-1.mp4` to `open-4.mp4`) and the love story (`story-1.mp4` to `story-3.mp4`) are separate files, so nobody waits for the story before the envelope opens.

The music is public/song.m4a, cut to a 32.735 s loop plus one repeated second (see src/components/Music.tsx). public/opening.m4a is the envelope clip's own sound (its quiet shimmer raised and stretched to begin with the first frame, with a short tail). It starts together with the film and the song rises as the envelope opens (HANDOVER in Music.tsx).

## Preview

- /?lang=ru&guest=Анна
- Films, pictures and effects are chosen automatically. For checks a link can force them, see "Automatic quality". The opening plays on tap, then scrolling controls the love story.
- ky (default), ru, kk, uz, tr, en

For a client copy follow docs/COPY_TEMPLATE.md. Sample names, dates, venue, map and palette live in src/config.ts, localized copy and addresses in src/text.ts. Keep `schedule`, `scenes` and the event labels aligned. After editing run npm run typecheck, build and npm test (one part alone: `npm test -- files`, `guests`, `film`, `flight`, `slow` or `owner`).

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

The phone and the network are judged separately, without asking the guest: `src/lib/early.ts` in the first moment, `src/lib/device.ts` afterwards. Check any mix with `?phone=1&net=3` (1 weak, 2 medium, 3 strong).

- **Network** (how fast the first files have arrived): size of the films, pictures and sounds, how many files travel at once, and what comes first.
- **Phone** (what the browser reports and a short sum): sharpness, sparks, petals, 3D rings and the 3D valley. A phone that keeps drawing late while the guest scrolls gets less to draw from then on.
- The films follow the weaker of the two.

## What comes first

On a slow network everything shares one thin line, so the order decides how long a guest waits.

1. The page carries its styles and `early.ts` inside. It calls for the picture of the envelope and the letters of the names, then brings the opening film into memory. A tap on the seal works from the first second, even before the program is there.
2. The program of the cover (`Invitation.tsx`). `scripts/order.mjs` takes it out of the browser's hands at the end of the build (on Vercel through `scripts/adapter.mjs`), otherwise it would compete with the envelope. On a slow network it is called for after the film and its sound. If the script does not recognise the page, it leaves it as Next has printed it and says so in the build log.
3. Everything behind the seal (`Inside.tsx`), in the order in which the guest meets it: the list is in `src/lib/supplies.ts`. It is laid out behind the running film, so the page opens without a stumble.

`frame.ts` is the one beat for all scenes: first everybody measures, then everybody draws. A new scene should use `follow` instead of its own requestAnimationFrame, and `pieces` for long preparations.

## The owner's link

`/master-fqtmn2` shows the same invitation with a small "Качество" tab: a choice of phone and network, what has been detected, megabytes and frames per second (`src/components/Choice.tsx`). Nothing leads to it, visits there are not counted, and the ordinary page does not contain a single line of it. The address is the name of the folder in `src/app`; rename the folder to change it.
