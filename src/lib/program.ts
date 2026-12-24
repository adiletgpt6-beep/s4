/**
 * The points of the programme and their pictures. The road through the valley has five stops,
 * in this order; the same five have an icon. A copy may have fewer points or more of them:
 * several share a stop, a stop without a point is only a beautiful view.
 */
import { wedding, type Place } from "../config";

const ROAD: Place[] = ["guests", "arch", "table", "stage", "cake"];

/** The number of the picture for every point of the programme. */
export const pictures = wedding.schedule.map((_, i) => ROAD.indexOf(wedding.scenes[i] ?? ROAD[Math.min(i, 4)]));

/** The points told at each stop. The day never runs backwards along the road. */
export const stops: number[][] = ROAD.map(() => []);
pictures.reduce((last, picture, i) => {
  const stop = Math.max(last, picture);
  stops[stop].push(i);
  return stop;
}, 0);
