# Companions, now the couple's pet

`CompanionHost.jsx` mounts the pet once for the whole app shell (app only). Of the companions' engine three files are still in use:
`engine/ticker.js` (one frame loop, stops when nothing moves), `engine/levels.js` (where the ground is: the tab bar, the writing row)
and `engine/cover.js` (is something lying over the page). The pet itself is `../pet/`:

- `../../lib/pet.js`: what's saved and what it means (how hungry, gone or home, reminders). Pure, `scripts/test-pet.mjs`.
- `../pet/body/`: the animal. `rig.js` is the skeleton: springs, planted feet, two-bone legs. `poses.js` and `moves.js` are data (where
  every bone is, how long it takes), `gaits.js` the order of the feet, `breeds.js` one entry a breed, `draw.js` draws it on a canvas
  100 units wide with the ground at 86.
- `../pet/live/`: what it does. A behaviour is a generator that yields milliseconds, or a function to wait for:
  `function* (l) { yield* l.walk(120); yield* l.pose("sit"); yield 800; }`. `life.js` runs one at a time, `idle.js` chooses, `care.js` and
  `play.js` answer fingers, `leaving.js` and `reunion.js` are the two scenes. No page needed: `scripts/test-pet-life.mjs` and
  `scripts/test-pet-film.mjs` live every breed through hours of it.
- Where it stays: `../pet/live/page.js` finds every word, button and face on the screen and the edges of the cards, `places.js` lays the
  animal's outline over them (`body/reach.js`, measured from the drawing). Walking past words is fine, resting on them isn't: the ground
  first, then a card's edge, else it looks in from the side. `scripts/test-pet-places.mjs`. An idle says in `needs` what it takes up.
- `../pet/PetLayer.jsx` is between them and the fingers; `PetCard`, `CareSheet`, `GoneSheet`, `AdoptSheet`, `HelloSheet`, `Reunion` the rest.

Rules the tests hold: a planted paw doesn't slide, no paw sinks into the ground, nothing jumps between two frames, never the same idle
twice running, an answer to a finger in the next frame.

**A new breed:** an entry in `BREEDS` (`body/breeds.js`: `make(DOG, { colors, ears, tail, head, face, coat, … })`), its words in
`BREED_NAMES` (`lib/pet.js`), its row in `body/reach.js` (without one it counts as the widest). Never rename or take away a breed or its key: it's saved, and somebody lives with it. An app that doesn't
know a breed shows its species' first one.
