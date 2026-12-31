// What every envelope of notes & letters is built from (round 12). Each paper has an envelope of its own (notes.jsx, letters.jsx): a few
// drawn parts in one box, 200 x 150, and the way it opens (an act in noteActs.js or letterActs.js). The app and the notification's
// card show the same parts and play the same acts (play.js here, ScenePlayer.swift there).
//
// The body lies at 6..194 by 32..146; what stands up over it (an open flap, an ear) may reach up to -40, and 8 to either side.
// From the back to the front: back 1, lining 2, the paper 3 (in front of everything once it's out), pocket 4, flap 5, closer 6.

export const BOX = "0 0 200 150";
export const BODY = "M14 32H186a8 8 0 0 1 8 8V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8Z";
export const POCKET = "M6 43C6 37 9 36 13 39L90 95C96 100 104 100 110 95L187 39C191 36 194 37 194 43V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z";
export const FLAP = "M13 32H187C194 32 195 37 190 41L110 99C104 104 96 104 90 99L10 41C5 37 6 32 13 32Z";
/** Where a flap turns, unless an envelope says otherwise. */
export const HINGE = [100, 34];
/** A drawing of the closed flap, standing open: turned over on its hinge. */
export const turnedUp = (hinge = HINGE) => `translate(0 ${hinge[1] * 2}) scale(1 -1)`;
export const Z = { back: 1, lining: 2, pocket: 4, flap: 5, closer: 6 };
export const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
/** The room the paper has inside: x, y, width, height. An envelope with less (or a paper of another cut) says so itself (`room`). */
export const ROOM = [21, 42, 158, 98];
