// Every two-player game's rules, by id. The server can't glob folders,
// so the list is written out; each game owns its own file and never needs to touch this one.
import fourInARow from "./four-in-a-row.js";
import letterGarden from "./letter-garden.js";
import paperBoats from "./paper-boats.js";
import oneInCommon from "./one-in-common.js";
import doodlePost from "./doodle-post.js";
import foldedMonsters from "./folded-monsters.js";
import somewhereBetween from "./somewhere-between.js";
import whisperGrid from "./whisper-grid.js";
import hush from "./hush.js";
import meetInTheMiddle from "./meet-in-the-middle.js";

export const DUO_RULES = Object.fromEntries([fourInARow, letterGarden, paperBoats, oneInCommon, doodlePost, foldedMonsters, somewhereBetween, whisperGrid, hush, meetInTheMiddle].map((rules) => [rules.id, rules]));
export const duoRules = (id) => (Object.hasOwn(DUO_RULES, id) && !DUO_RULES[id].stub ? DUO_RULES[id] : null);
