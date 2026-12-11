// Captions for partner A's photos on the home stage. Placeholder wording until the copy pass.
const everyday = [
  "looking lovely today",
  "a favourite photo, for good reason",
  "that smile, though",
  "one of the good ones",
  "frame-worthy",
  "a little moment, kept",
];

export const PHOTO_CAPTIONS = everyday
  .map((text) => ({ text }))
  .map((item, index) => ({ id: `caption-${String(index + 1).padStart(3, "0")}`, ...item }));
