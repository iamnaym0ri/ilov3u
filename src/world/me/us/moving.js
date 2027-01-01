// The parts of the drawings that move: every class their stylesheets give a motion or a pose (critters, castBeasts, castFolk and moods.css). Each lies on a
// sheet of its own where the drawing is laid out in sheets (shared/layers.jsx). A name that's missing here still moves, only not for nothing.
// scripts/test-layers.mjs holds this list against the stylesheets.
const list = (text) => new Set(text.trim().split(/\s+/));

export const MOVING = list(`
  cb-bat cb-bat--far cb-bat--near cb-bat__in cb-bat__in--far cb-breath cb-coal cb-crown cb-crown__in cb-ember cb-feather--1 cb-feather--2 cb-feather--3
  cb-flare cb-fox__a cb-fox__b cb-frost cb-fur--mantle cb-glim cb-hell cb-hell-heart cb-horn-light cb-lamp cb-lamp__in cb-lick cb-lock cb-lock--1
  cb-lock--2 cb-lock--3 cb-lock--5 cb-lock--t1 cb-lock--t2 cb-lock--t3 cb-mote cb-mote--2 cb-mote--3 cb-neck cb-orbit cb-orbit--1 cb-orbit--2
  cb-orbit--3 cb-orbit--near cb-plume cb-plume--2 cb-plume--3 cb-puff cb-puff-heart cb-shank cb-smoke cb-snow cb-star cb-tail cb-tip cb-tip__in cb-warm
  cb-whip cb-whip__end cb-whip__tip cb-wing cb-wing--far cb-wing--near cb-wing__in cf-bubbles cf-cloak cf-cloak-live cf-drops__all cf-fin cf-fin-live
  cf-fleck cf-foam cf-foam-live cf-glow cf-hair cf-hair-live cf-halo cf-halo-live cf-hem cf-hem-live cf-hind--far cf-hind--far-live cf-hind--near
  cf-hind--near-live cf-legs cf-lids cf-light cf-light-live cf-lock cf-lock--far cf-mid--far-live cf-mid--near-live cf-rays cf-ring__all cf-shimmer
  cf-skirt cf-skirt-live cf-small--far cf-small--far-live cf-small--near cf-small--near-live cf-sparks__all cf-star cf-stars__all cf-tip--far-live
  cf-tip--near-live cf-wave cf-wave-live cf-wing--far cf-wing--far-live cf-wing--near cf-wing--near-live cr2-paw cr__all cr__arm--far cr__arm--near
  cr__bit cr__bit--foam cr__bit--legs cr__bit--wave cr__bit--wing cr__bit--wing-far cr__breath cr__brow cr__ear cr__ear--b cr__eyes cr__flap cr__hat
  cr__drop cr__haunch cr__head cr__lap cr__leg cr__leg--bf cr__leg--bn cr__leg--ff cr__leg--fn cr__live--bow cr__live--bug cr__live--crest cr__live--foam
  cr__live--limb cr__live--limb-far cr__live--pearl-a cr__live--pearl-b cr__live--spout cr__live--straw cr__live--tea cr__live--thread cr__live--wave
  cr__live--wing cr__live--wing-far cr__nod cr__snout cr__sprig cr__swish cr__tail cr__tongue cr__torso cr__turn cr__wisp cr__z
`);

export const MOOD_MOVING = list(`
  m-a m-all m-b m-blanket m-brows m-cap m-cheeks m-clock m-drip m-eye m-eyes m-hand m-heart m-heat m-hi m-hug m-l m-lap m-lid m-light m-look m-mouth
  m-nose m-pom m-pool m-puff m-pupil m-r m-s1 m-s2 m-shade m-sprout m-star m-stick m-stream m-sweat m-tear m-tear--b m-tongue
`);
