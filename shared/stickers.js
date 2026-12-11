// The chat sticker catalogue (public/stickers/fluent). Fluent Emoji Animated © Microsoft, MIT licence.
export const STICKER_PACKS = [
  {
    "id": "fluent",
    "label": "cute & animated",
    "credit": "Fluent Emoji Animated © Microsoft (MIT)",
    "stickers": [
      {
        "id": "sparkling-heart",
        "label": "sparkling heart",
        "url": "/stickers/fluent/sparkling-heart.webp"
      },
      {
        "id": "two-hearts",
        "label": "two hearts",
        "url": "/stickers/fluent/two-hearts.webp"
      },
      {
        "id": "revolving-hearts",
        "label": "revolving hearts",
        "url": "/stickers/fluent/revolving-hearts.webp"
      },
      {
        "id": "heart-with-ribbon",
        "label": "heart with ribbon",
        "url": "/stickers/fluent/heart-with-ribbon.webp"
      },
      {
        "id": "growing-heart",
        "label": "growing heart",
        "url": "/stickers/fluent/growing-heart.webp"
      },
      {
        "id": "beating-heart",
        "label": "beating heart",
        "url": "/stickers/fluent/beating-heart.webp"
      },
      {
        "id": "love-letter",
        "label": "love letter",
        "url": "/stickers/fluent/love-letter.webp"
      },
      {
        "id": "face-blowing-a-kiss",
        "label": "face blowing a kiss",
        "url": "/stickers/fluent/face-blowing-a-kiss.webp"
      },
      {
        "id": "smiling-face-with-hearts",
        "label": "smiling face with hearts",
        "url": "/stickers/fluent/smiling-face-with-hearts.webp"
      },
      {
        "id": "pleading-face",
        "label": "pleading face",
        "url": "/stickers/fluent/pleading-face.webp"
      },
      {
        "id": "hugging-face",
        "label": "hugging face",
        "url": "/stickers/fluent/hugging-face.webp"
      },
      {
        "id": "people-hugging",
        "label": "people hugging",
        "url": "/stickers/fluent/people-hugging.webp"
      },
      {
        "id": "loudly-crying-face",
        "label": "loudly crying face",
        "url": "/stickers/fluent/loudly-crying-face.webp"
      },
      {
        "id": "face-holding-back-tears",
        "label": "face holding back tears",
        "url": "/stickers/fluent/face-holding-back-tears.webp"
      },
      {
        "id": "rolling-on-the-floor-laughing",
        "label": "rolling on the floor laughing",
        "url": "/stickers/fluent/rolling-on-the-floor-laughing.webp"
      },
      {
        "id": "sleepy-face",
        "label": "sleepy face",
        "url": "/stickers/fluent/sleepy-face.webp"
      },
      {
        "id": "kissing-cat",
        "label": "kissing cat",
        "url": "/stickers/fluent/kissing-cat.webp"
      },
      {
        "id": "cat-face",
        "label": "cat face",
        "url": "/stickers/fluent/cat-face.webp"
      },
      {
        "id": "crying-cat",
        "label": "crying cat",
        "url": "/stickers/fluent/crying-cat.webp"
      },
      {
        "id": "teddy-bear",
        "label": "teddy bear",
        "url": "/stickers/fluent/teddy-bear.webp"
      },
      {
        "id": "butterfly",
        "label": "butterfly",
        "url": "/stickers/fluent/butterfly.webp"
      },
      {
        "id": "rainbow",
        "label": "rainbow",
        "url": "/stickers/fluent/rainbow.webp"
      },
      {
        "id": "glowing-star",
        "label": "glowing star",
        "url": "/stickers/fluent/glowing-star.webp"
      },
      {
        "id": "shooting-star",
        "label": "shooting star",
        "url": "/stickers/fluent/shooting-star.webp"
      },
      {
        "id": "full-moon-face",
        "label": "full moon face",
        "url": "/stickers/fluent/full-moon-face.webp"
      },
      {
        "id": "sun-with-face",
        "label": "sun with face",
        "url": "/stickers/fluent/sun-with-face.webp"
      },
      {
        "id": "unicorn",
        "label": "unicorn",
        "url": "/stickers/fluent/unicorn.webp"
      },
      {
        "id": "birthday-cake",
        "label": "birthday cake",
        "url": "/stickers/fluent/birthday-cake.webp"
      },
      {
        "id": "teacup-without-handle",
        "label": "teacup without handle",
        "url": "/stickers/fluent/teacup-without-handle.webp"
      },
      {
        "id": "ghost",
        "label": "ghost",
        "url": "/stickers/fluent/ghost.webp"
      }
    ]
  }
];

const BUILTIN = new Map(STICKER_PACKS.flatMap((pack) => pack.stickers.flatMap((s) => [[s.id, s.url], [s.url, s.url]])));

/**
 * A built-in sticker's bundled path (`/stickers/fluent/<id>.webp`) from its catalogue id or that
 * same path; null for anything else (phase 6d, QC6 F3). A chat item's `sticker.builtin` is checked
 * with this on both ends: an address from anywhere else would make the partner's phone load it
 * (its IP address, a read receipt), so it's never sent and, received, shows the empty box.
 */
export function builtinSticker(value) {
  return typeof value === "string" ? (BUILTIN.get(value) ?? null) : null;
}
