// The daily check-in: a colour mood (the CSS only knows the colour key), how the app refers to
// the person while that mood is on, a feeling and an energy level. Placeholder wording until the
// product copy pass; keys are stable because saved check-ins keep them.

const SHE = { subject: "she", object: "her", possessive: "her" };
const THEY = { subject: "they", object: "them", possessive: "their" };
const HE = { subject: "he", object: "him", possessive: "his" };

const DEFAULT_ADDRESS = { label: "they/them", primary: THEY, alternate: null };

export const MOODS = [
  { key: "rose", label: "Rose", face: "(˘‿˘)", hint: "warm and bright", address: DEFAULT_ADDRESS },
  { key: "iris", label: "Iris", face: "(~‿~)", hint: "a bit of everything", address: DEFAULT_ADDRESS },
  { key: "night", label: "Night", face: "(¬‿¬)", hint: "cool and quiet", address: DEFAULT_ADDRESS },
  { key: "cloud", label: "Cloud", face: "(^_^)", hint: "no theme today", address: DEFAULT_ADDRESS },
];

export const moodByKey = Object.fromEntries(MOODS.map((m) => [m.key, m]));

// The forms of address the person can choose per mood in settings.
export const ADDRESS_OPTIONS = {
  "she/her": { label: "she/her", primary: SHE, alternate: null },
  "she/they": { label: "she/they", primary: SHE, alternate: THEY },
  "they/them": { label: "they/them", primary: THEY, alternate: null },
  "he/him": { label: "he/him", primary: HE, alternate: null },
  "he/they": { label: "he/they", primary: HE, alternate: THEY },
  "any/all": { label: "any/all", primary: THEY, alternate: SHE },
};

export const FEELINGS = [
  { key: "happy", label: "Happy", emoji: "😊", hint: "a good day", response: "Noted: a good day." },
  { key: "content", label: "Content", emoji: "😌", hint: "calm and comfy", response: "Noted: calm and comfy." },
  { key: "excited", label: "Excited", emoji: "🤩", hint: "lots of energy", response: "Noted: lots of energy." },
  { key: "sad", label: "Sad", emoji: "🥺", hint: "a gentle day", response: "Noted: a gentle day." },
  { key: "angry", label: "Angry", emoji: "😤", hint: "need some space", response: "Noted: some space." },
  { key: "anxious", label: "Anxious", emoji: "😰", hint: "a lot on my mind", response: "Noted: one thing at a time." },
  { key: "overwhelmed", label: "Overwhelmed", emoji: "😵‍💫", hint: "everything is loud", response: "Noted: quieter for now." },
  { key: "playful", label: "Playful", emoji: "😏", hint: "up for fun", response: "Noted: up for fun." },
];
export const feelingByKey = Object.fromEntries(FEELINGS.map((feeling) => [feeling.key, feeling]));

export const ENERGY_LEVELS = [
  { label: "Low battery", face: "(-_-)", comment: "Short messages only today." },
  { label: "Quiet", face: "(－ω－)", comment: "Happy to read, slow to reply." },
  { label: "Could chat", face: "(•‿•)", comment: "Up for a little chat." },
  { label: "Feeling good", face: "(^▽^)", comment: "Up for talking and plans." },
  { label: "Very chatty", face: "\\(^o^)/", comment: "Ready for a long talk." },
];
export const ENERGY_LABELS = ENERGY_LEVELS.map((level) => level.label);
