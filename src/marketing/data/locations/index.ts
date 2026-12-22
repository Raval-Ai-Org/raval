import { ASIA } from "./asia";
import { CANADA } from "./canada";
import { EUROPE } from "./europe";
import { GULF } from "./gulf";
import { OCEANIA } from "./oceania";
import { UK_IRELAND } from "./uk-ireland";
import { US_EAST } from "./us-east";
import { US_WEST } from "./us-west";

export type { Place, Rule } from "./types";

/** In the order the hub shows them. */
export const PLACE_GROUPS = [
  { id: "united-states", name: "United States", places: [...US_EAST, ...US_WEST] },
  { id: "canada", name: "Canada", places: CANADA },
  { id: "uk-ireland", name: "United Kingdom and Ireland", places: UK_IRELAND },
  { id: "oceania", name: "Australia and New Zealand", places: OCEANIA },
  { id: "europe", name: "Europe", places: EUROPE },
  { id: "gulf", name: "The Gulf", places: GULF },
  { id: "asia", name: "Asia", places: ASIA },
];

export const PLACES = PLACE_GROUPS.flatMap((g) => g.places);
