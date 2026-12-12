# ilov3u colour theme v3 (for logo v5)

**In this repo (setup 2j):**
- `scripts/make-palette-css.mjs` writes `src/styles/palette.css` from `palette.json`: each token as `--base-<name>` and as the live `--<name>` the app paints with. `src/main.jsx` loads it right after `tokens.css`.
- **The mood tint is 10% in the app, not 14%.** The app's eight feelings are deep colours (the source app's tints), and at 14% each one fails `toggle-on` on `bg` (2.86:1 for happy). At 10% all eight pass, lowest 3.03:1; the most each can take is 10–11%. `scripts/test-theme.mjs` runs `contrast.mjs` with each feeling at the app's amount.
- The app is light only (it has no dark mode), so it uses the light values. The legal pages and the widgets follow the phone's appearance, so they carry both.
- The older names (`--theme-*`, `--page`, `--ink` and the rest) point at the tokens. The card tints are tokens only for now; screens start using them in 2k.
- **Where the old lilac stays:** game art, character and sticker art, the paint colours people draw with, each signal's own colour, the bubble designs and the night-sky chat background people pick, the feelings, and the alternate app icons. `scripts/test-theme.mjs` lists them, and fails on any other lilac in the app, the site or the iPhone code.

## What changed in v3

The owner said the screens blended: every card was nearly the same pink. v3 keeps every v2 base value unchanged (so anything built on v2 still holds) and adds:

- **Card tints:** six pastel card colours (rose, peach, butter, mint, sky, lavender) with the same softness as the pink, each with its own ink and line-art colour. Each kind of content always gets the same tint. The app chrome (backgrounds, tab bar, buttons, bubbles) stays the v2 pink. See "Card tints (v3)" below.
- **The profile groups its small numbers:** streak, notes, letters and games sit in one "our little numbers" card. Only days together and distance stay as illustrated hero cards.
- **An animated streak flame:** one component, used in the chat header and on the profile.
- **"Our song":** a full-width mint row with a record, the title and artist, a progress line and a play button.
- **Decoration:** crochet frames, satin bows, washi tape, stitched edges and lace, on photos and hero elements only. See `CUTE-AND-CLEAN.md`.
- `contrast.mjs` checks every tint pair, with and without the mood tint.

## What changed in v2, and why

The app still wears the deep lilac of the private app it was cloned from. Theme v1 lightened it to a whitish lilac, but the owner said it still looked too much like the old app, and the red shouted against all that lilac. Logo v5 moves to white and pink with only a hint of lilac, and this theme follows it.

**Light mode (the main look):**
- The screen is whitish pink (`#fdf3f8`), and the top of every screen is the v5 splash pink (`#fbeaf5`).
- Cards and partner bubbles are white. My bubbles are pink-white.
- Text is a warm wine-plum (`#4e1b38`), not grape.
- **Buttons** (filled: main buttons, send, FAB) are a soft pink (`#f4bedf`) with plum ink. Links and the active tab use a plum-rose (`primary-ink` `#943569`).
- **Lilac is only a whisper:** the switches, the focus ring, the logo outline and the pink-lilac chip tint.
- **The red is the rosier v5 red, used small and seldom:** hearts and the one unread dot. Badges are a soft rose chip with red numbers, not a solid red pill. Errors use a brick red (`danger`), so they never look like love.

**Dark mode** is a rosy plum night (`#201019`) rather than grape:
- Text is pinkish white.
- Buttons are the same soft pink, with dark ink.
- The red gets the same restraint.

**From v1 to v2:**
- Every value moved from the lilac family to pink and plum. The token names and structure are the same.
- `accent-red-fill` is now a soft rose chip, and `text-on-red` is red rather than white.
- `danger` moved to brick.
- `border-strong` is a plum-mauve rather than a lilac.
- The splash and `theme-color` are `#fbeaf5`.

| File | What it is |
|---|---|
| `palette.json` | The tokens (`light`, `dark`), the pairs that get checked, the mood-tint rules, and (v3) the card `tints` with their assignment |
| `contrast.mjs` | `node contrast.mjs`: prints every ratio, tint pairs included, and exits 1 if anything fails. `--feeling #hex` adds a feeling colour to the mood test |
| `preview.html` / `preview.png` | Home, chat and settings in light and dark, built only from the tokens, next to the logo, with the swatches, the card tints, the mood tints and the splash |
| `profile-mock.html` / `.png` | The profile ("us"), the partner's profile, the chat and the chat-look sheet, in light and dark |
| `cute-mock.html` / `.png` | The shrine, notes and letters, an empty state, and the tint and ornament kit (light) |
| `CUTE-AND-CLEAN.md` | How the app shows information: principles, rules, colour diversity, decoration |

`preview.html` shows the logo files from `../logo/` (v5).

The mocks' layout is illustrative: the tabs (shrine, notes, chat, play, us), the screens, the avatars and the stand-in photos. The builder's layout briefs decide the real layout. Only the colours here are binding.

## Tokens

| Token | Light | Dark | Use it for | Never use it for |
|---|---|---|---|---|
| `bg` | `#fdf3f8` | `#201019` | Screen background (the middle of the screen gradient) | Text |
| `header-bg` | `#fbeaf5` | `#2b1622` | The top of the screen: behind the status bar and header. The gradient's top stop. The wordmark sits here | `text-faint`, `primary-ink` link text, a bare red heart |
| `bg-gradient-bottom` | `#f8ebf8` | `#160a11` | The gradient's bottom stop (the lilac whisper) | Flat fills |
| `bg-blush` | `#ffe7ee` | `#35161e` | The soft rose corner glows (radial gradients only) | Flat fills, chips |
| `surface` | `#fffdfe` | `#2e1b25` | Cards, grouped lists | The page background |
| `surface-raised` | `#ffffff` | `#3a2330` | Sheets, popovers, icon buttons, reaction chips | Big areas |
| `surface-sunken` | `#f7e8f0` | `#14090f` | Wells, search fields, neutral chips, the "today" label in chat | Cards |
| `border` | `#f1dae6` | `#513645` | Hairline card and bubble edges (decorative) | The only visible edge of a control |
| `divider` | `#f5e7ee` | `#3d2934` | List separators, the tab bar's top line | Borders that matter |
| `border-strong` | `#996a84` | `#a1788e` | Input outlines, ghost-button edges, any control edge people must see | Decoration |
| `focus-ring` | `#8c64b7` | `#c6a7eb` | Keyboard focus: a 2px lilac ring outside a 2px `bg` gap | Resting borders |
| `brand-outline` | `#b08ade` | `#b08ade` | The v5 `<` outline lilac: avatar rings, decorative outlines | Text, or a border that must be seen |
| `text` | `#4e1b38` | `#fcedf5` | Body text, titles, the main icons | |
| `text-muted` | `#6d4359` | `#dfc1d0` | Secondary text, section labels, timestamps inside bubbles | |
| `text-faint` | `#755567` | `#c4a3b4` | Placeholders, small meta, inactive tabs | Anything on `header-bg`, `primary-soft` or `bubble-mine` |
| `text-on-primary` | `#42162e` | `#2d0f25` | Text and icons on `primary` and `primary-pressed` | Any other background |
| `text-on-red` | `#b11f4b` | `#ffc6d1` | Numbers in the badge chip (`accent-red-fill`) | |
| `primary` | `#f4bedf` | `#f4bedf` | Fills: main buttons, the send button, the FAB | Text, links, icons on their own, large backgrounds |
| `primary-pressed` | `#f0acd4` | `#e7a7cd` | The pressed state of `primary` | |
| `primary-ink` | `#943569` | `#f4bedf` | Text-only primary: links, the active tab, selected text, ghost-button labels, the back chevron, small meaningful dots | Fills behind text |
| `primary-soft` | `#f3dcf4` | `#4c2a45` | Chips, selected rows, the pill behind the active tab icon (pink with a lilac hint) | Text colour |
| `on-primary-soft` | `#6d3562` | `#fae4f2` | Text on `primary-soft` | |
| `accent-red` | `#e3385f` | `#f6587a` | Hearts, love icons, the unread dot. Small shapes only | Big areas, plain buttons, text, decoration |
| `accent-red-fill` | `#ffe1e6` | `#5a1d2c` | The badge: a soft rose chip | Solid red pills |
| `rose` | `#f2a7c6` | `#f2a7c6` | Decorative highlights, illustrations, stickers (the v5 swirl pink) | Text, or icons that carry meaning |
| `rose-soft` | `#ffe7ef` | `#401f2d` | Love-note cards, the heart button's circle | |
| `bubble-mine` | `#fce3ee` | `#522c42` | My chat bubbles (pink-white) | A bare red heart on it: use a reaction chip |
| `bubble-mine-text` | `#4e1b38` | `#fff2f8` | Text in my bubbles | |
| `bubble-theirs` | `#ffffff` | `#3a2330` | Partner bubbles, with a `border` hairline | |
| `bubble-theirs-text` | `#4e1b38` | `#fcedf5` | Text in partner bubbles | |
| `input-bg` | `#ffffff` | `#14090f` | Text fields, the chat composer field | |
| `tab-bar-bg` | `#fffbfd` | `#26141e` | The tab bar and the chat composer bar | |
| `tab-active` | `#943569` | `#f4bedf` | The active tab's icon and label (same value as `primary-ink`). Behind the icon only, a `primary-soft` pill (30px tall, fully rounded) | The pill behind the label |
| `tab-inactive` | `#755567` | `#c4a3b4` | Inactive tabs | |
| `toggle-on` | `#9c72b6` | `#a67bc0` | The track of a switch that is on (a dusty orchid-lilac) | |
| `toggle-off` | `#f9e7f0` | `#4d3241` | The track of a switch that is off (3:1 or more against `toggle-on`) | |
| `toggle-knob` | `#ffffff` | `#ffffff` | The knob | |
| `success` / `success-soft` | `#036f4f` / `#daf6e9` | `#69d6aa` / `#0d2e22` | "Encryption on", saved, done | Decoration |
| `warning` / `warning-soft` | `#8d5406` / `#fdecd1` | `#f5bc69` / `#3b260c` | "Recovery key not saved yet" and similar | Decoration |
| `danger` / `danger-soft` | `#af3628` / `#ffebe6` | `#f89177` / `#441f16` | Errors, unpair, delete. Brick, not the rosy love red | Love, hearts |
| `overlay` | `#2e0f2266` | `#0a040899` | Scrim behind sheets and dialogs | |
| `shadow` | `#7a356024` | `#0a040880` | Every box-shadow (a plum-rose shadow) | Glows |

**Screen background.** Put it on one fixed full-screen layer (`position: fixed; inset: 0; z-index: -1`), not on a scrolling element, so it doesn't repaint on scroll:

```css
background:
  radial-gradient(90% 32% at 100% 0%, var(--bg-blush), transparent 70%),
  radial-gradient(80% 30% at 0% 100%, var(--bg-blush), transparent 70%),
  linear-gradient(180deg, var(--header-bg) 0px, var(--bg) 260px, var(--bg-gradient-bottom) 100%);
```

**Shadow:** `box-shadow: 0 1px 2px var(--shadow), 0 10px 24px -16px var(--shadow);`

**CSS variables from the JSON.** Run this in `brand/theme`, then rename the variables to the app's own names, by role:

```sh
node -e 'const p=require("./palette.json");for(const m of ["light","dark"])console.log((m==="light"?":root":":root.dark")+" {\n"+Object.entries(p[m]).map(([k,v])=>"  --"+k+": "+v+";").join("\n")+"\n}")'
```

Set `color-scheme: light dark` on `:root` so native controls and scrollbars follow.

## Card tints (v3)

Six pastel card colours that sit next to the whitish pink without clashing. They share one OKLCH lightness and chroma (light fills L 0.95, dark fills L 0.315) and only the hue moves. In dark mode they are deep and muted, leaning toward the plum night: plum-peach, deep honey, deep sage, slate periwinkle.

Each tint has three tokens: `tint-X` (the card fill), `tint-X-ink` (numbers and text on it, 6:1 or more in light and 7.5:1 or more in dark, including with the mood tint) and `tint-X-line` (line art on it, 3.4:1 or more).

| Tint | Light: fill / ink / line | Dark: fill / ink / line |
|---|---|---|
| rose | `#ffe6ef` / `#7c425a` / `#ad6482` | `#452633` / `#e6c5d1` / `#b67e93` |
| peach | `#ffeadc` / `#7b4925` / `#ab6d40` | `#452923` / `#eac8c0` / `#bb8175` |
| butter | `#fef2cf` / `#695614` / `#947d2f` | `#3d2f1e` / `#e3ceb6` / `#af8a5e` |
| mint | `#dff6e6` / `#27623f` / `#438b60` | `#23372e` / `#bbdbcb` / `#629f85` |
| sky | `#e1f0ff` / `#2d5883` / `#4a7fb5` | `#2a3146` / `#c7d0ec` / `#7e8fbf` |
| lavender | `#f0e8ff` / `#5f4a7e` / `#886eaf` | `#392b44` / `#d8cae5` / `#9f85b4` |

**Which content gets which tint** (the same everywhere in the app):

| Tint | Content |
|---|---|
| rose | love: days together, anniversaries, dates, send a <3, photos of us |
| peach | streak, mood and feelings, today |
| butter | notes, the jar, reminders, pinned notes |
| mint | music, games and play, watch lists |
| sky | distance, travel, next hug, trips and plans |
| lavender | letters, scheduled and sealed things, memories |

**Rules:**
- The app chrome stays the v2 pink: backgrounds, the tab bar, buttons, chat bubbles, inputs, sheets. Tints are for content cards only.
- Neighbouring cards never share a tint. A run of the same kind of thing (a row of note cards, a row of tickets) counts as one set and may share its tint, or alternate it with white paper.
- Show at most 3 or 4 tints on one screen.
- A card takes the tint of its lead content, and everything inside it uses that tint's ink and line. Example: "our little numbers" leads with the streak, so it is peach.
- The red stays hearts only.
- Diversity, not radical: never a saturated tint, a gradient between tints, or a tint on chrome.

```css
.card-sky { background: var(--tint-sky); color: var(--tint-sky-ink); }
.card-sky svg { stroke: var(--tint-sky-line); }
```

## Old deep-lilac role → new token

I don't have the app's code. Find the real names in the theme file (the chat-look CSS-variable contract) and by searching for the old lilac hex values. Map by role, not by name. If v1 was already applied, swap the values: the names haven't changed.

| Old (the deep-lilac app) | New |
|---|---|
| Deep lilac or purple page background | `bg`, painted as the screen gradient above |
| Deep lilac header or nav bar | `header-bg`, fading into `bg` (no hard bar). Header icons go on white `surface-raised` round buttons |
| White text on the purple | `text` (wine-plum). The background is light now, so text flips to dark |
| Purple primary buttons, send button, FAB (white text) | `primary` fill (now soft pink) with `text-on-primary` (plum ink); `primary-pressed` when pressed |
| Outlined or ghost buttons | `surface-raised` fill, `border-strong` edge, `primary-ink` label |
| Lilac text accents and links | `primary-ink` on `bg` and surfaces; `on-primary-soft` on chips |
| Light lilac pills, chips, selected states | `primary-soft` with `on-primary-soft` |
| White cards | `surface`, with `border` and the shadow |
| Modals and sheets | `surface-raised` over `overlay` |
| Grey or lavender secondary text | `text-muted`; the quietest meta in `text-faint` |
| Purple focus outline | `focus-ring` |
| Pink or red hearts and likes | `accent-red`, at icon size |
| Red count badges | `accent-red-fill` chip with `text-on-red` numbers |
| Error red | `danger` (brick) |
| Purple bubbles (mine) and white bubbles (theirs) | `bubble-mine` (pink-white) and `bubble-theirs` (white) with their text tokens |
| Purple tab bar or active tab | `tab-bar-bg`, `tab-active` with a `primary-soft` pill behind the icon, `tab-inactive` |
| Purple switches | `toggle-on`, `toggle-off`, `toggle-knob` |

The 8 chat themes: this palette is the default theme. Other themes keep their own colours, but run each through `contrast.mjs` (copy palette.json, change the values) before shipping.

## Rules

1. **The red is for love and unread only, and it stays small.**
   - Use it for hearts at icon size, one unread dot (8px), and the numbers in the badge chip.
   - No solid red pills, no red buttons, no red text, and no red decoration.
   - Errors use the brick `danger`.
   - Never tint the red.
2. **Text on pink and lilac fills is always plum ink.**
   - On `primary` and `primary-pressed`: `text-on-primary`.
   - On `primary-soft` and `bubble-mine`: `text`, `text-muted` or `on-primary-soft`.
   - Never white text on a pink or lilac. Nothing goes on `rose`, `brand-outline` or `toggle-on`.
3. **Lilac is a whisper.** Only `toggle-on`, `focus-ring`, `brand-outline`, and the lilac in `primary-soft` and `bg-gradient-bottom`. Don't add lilac fills, lilac text or purple headers.
4. **The top zone** is the first ~260px, where `header-bg` fades into `bg`.
   - Use `text`, `text-muted` and white icon buttons there.
   - No `text-faint`, no `primary-ink` link text, no bare red. The badge sits on the white bell button.
5. **A heart on my bubble** goes on a white reaction chip (`surface-raised`), as in the preview.
6. **One accent.**
   - `primary` (fills) and `primary-ink` (text) are the same pink family in two strengths, and the only action colour.
   - **Fill or text?** A shape with a label inside takes `primary`. A word or icon standing on its own takes `primary-ink`.
7. **No glows, no neon, no gradient text.** Shadows use `--shadow`. The only gradients are the screen background and the logo itself.
8. **Dark mode:**
   - No pure black, and no pure white for text (`#fcedf5`).
   - `primary` and `primary-ink` are both the soft pink `#f4bedf`, with dark ink on fills.

**The wordmark and the mark (v5):**
- **Header:** use `wordmark.svg` (white letters, lilac outline) at `height="36"`, on `header-bg`. In dark mode it is the same file, and the white reads clearly on plum.
- **On a pure white sheet:** use `wordmark-ink.svg` instead.
- **Never** put either wordmark on `primary` or `rose`, where the white letters lose their edge.
- **The mark** (`mark.svg`, `mark-1024.png`) works on `header-bg`, `bg` and dark `bg`.
- Don't recolour the logo. Its red `3` (`#f6587a` → `#e3385f`) is the same red as `accent-red`.

## iOS and web

**Status bar.** Light mode needs dark status-bar text and dark mode needs light text. If the app follows the phone's appearance, use the StatusBar plugin's `Style.Default`. If it has its own theme switch, set the style explicitly. Capacitor's names are inverted (`Style.Light` means dark text), so check the enum docs. Let the web view draw under the status bar (overlay), so `header-bg` shows behind it. If the app uses a solid status-bar colour instead, set it to `header-bg` (`#fbeaf5` / `#2b1622`).

**Safe areas.**
- **Top:** the gradient starts at the very top of the viewport. Pad the header content with `env(safe-area-inset-top)`, not the background.
- **Bottom:** `tab-bar-bg` and the chat composer extend under the home indicator, with `padding-bottom: env(safe-area-inset-bottom)`.
- **Overscroll:** set `html { background: var(--bg) }`, and the Capacitor `ios.backgroundColor` to `#fdf3f8`, so a rubber-band overscroll never flashes white.

**Splash.** The v5 mark centred on `#fbeaf5`. In light mode the app opens on the same `#fbeaf5` at the top, so the handoff has no seam. In dark mode the splash is still pink. Fade the first screen in over ~200 ms so the switch to plum doesn't flash.

**Web.**
- `<meta name="theme-color" content="#fbeaf5">`, which matches `header-bg`.
- **Optional:** add a dark variant. Put `media="(prefers-color-scheme: light)"` on that tag, and add `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#2b1622">`.
- **Manifest:** `theme_color` `#fbeaf5`, `background_color` `#fef8fd` (the logo's centre white).
  - The app's `bg` is one step pinker (`#fdf3f8`), so white cards still show on it.
  - The two are 1.04:1 apart, so the launch-to-app change is invisible.

## The daily-feeling tint

The app tints the theme with the day's feeling, using `color-mix(in oklch, …)`.

- **Tint at 14%:** `bg`, `header-bg`, `bg-gradient-bottom`, `bg-blush`, `surface-sunken`, `primary-soft`, `bubble-mine`, `tab-bar-bg`.
- **Tint at 7% (half):** `surface`, `surface-raised`, `bubble-theirs`, `input-bg`. Cards stay nearly white.
- **Optional, at 7% or 14%:** `primary` and `primary-pressed`. They're light fills with dark ink, so buttons may follow the mood. `contrast.mjs` tests them untinted, at 7% and at 14%.
- **Never tint:** any text token, `primary-ink`, `on-primary-soft`, both reds, `border-strong`, `focus-ring`, `brand-outline`, the tab colours, `toggle-on`, `toggle-off`, or the status colours.
- **Card tints (v3):** the `tint-X` fills take the half tint (7%), like `surface`. Their `-ink` and `-line` tokens never tint.

```css
:root { --mood: 14%; }
/* --feeling is the day's colour; when it is unset, the fallback mixes the base with itself, so there is no tint */
--bg: color-mix(in oklch, var(--base-bg), var(--feeling, var(--base-bg)) var(--mood));
--surface: color-mix(in oklch, var(--base-surface), var(--feeling, var(--base-surface)) calc(var(--mood) / 2));
```

Tested at three sample feelings (from `contrast.mjs`):

| Feeling | Light, at 14% | Dark, at 14% | Max safe % (light / dark) |
|---|---|---|---|
| warm `#f59a4a` | pass, lowest pair 3.20 (`toggle-on` on `bg`, needs 3) | pass, 3.61 (`tint-sky-line` on `tint-sky`, needs 3) | 24 / 26 |
| cool `#5b9cf0` | pass, 3.11 | pass, 3.64 (`tint-sky-line`) | 17 / 32 |
| green `#4cbf80` | pass, 3.16 | pass, 3.62 (`tint-lavender-line`) | 19 / 29 |

- **Keep it at 14% in both modes.** If the old app used more, lower it.
- **Check each real feeling colour:** `node contrast.mjs --feeling #hex`. Its "max safe P" must be 14 or more.
- **What the tint looks like:** oklch moves the hue around the colour wheel, so the tint is a mood hint, not a recolour.
- **Text keeps room:** the lowest tinted text pair in light mode is `text-faint` on `surface-sunken`, at 4.87:1 with the cool tint. Tint inks stay at 6.02:1 or more in light and 7.50:1 or more in dark.

## Contrast

Run `node brand/theme/contrast.mjs`. Body text needs 4.5:1. Icons, large text and borders that carry meaning need 3:1. Output today (exit 0):

```
pair                                        kind  light   dark   min  result
text on bg                                  text 12.58  16.15  4.5  pass
text on header-bg                           text 11.83  14.97  4.5  pass
text on bg-gradient-bottom                  text 11.85  17.11  4.5  pass
text on bg-blush                            text 11.65  14.45  4.5  pass
text on surface                             text 13.48  14.29  4.5  pass
text on surface-raised                      text 13.66  12.69  4.5  pass
text on surface-sunken                      text 11.55  17.26  4.5  pass
text on primary-soft                        text 10.63  10.77  4.5  pass
text on rose-soft                           text 11.66  12.79  4.5  pass
text on input-bg                            text 13.66  17.26  4.5  pass
text on tab-bar-bg                          text 13.31  15.46  4.5  pass
text-muted on bg                            text  7.45  11.03  4.5  pass
text-muted on header-bg                     text  7.00  10.22  4.5  pass
text-muted on bg-gradient-bottom            text  7.02  11.68  4.5  pass
text-muted on bg-blush                      text  6.90   9.87  4.5  pass
text-muted on surface                       text  7.98   9.75  4.5  pass
text-muted on surface-raised                text  8.09   8.66  4.5  pass
text-muted on surface-sunken                text  6.84  11.78  4.5  pass
text-muted on primary-soft                  text  6.30   7.35  4.5  pass
text-muted on rose-soft                     text  6.90   8.73  4.5  pass
text-muted on bubble-mine                   text  6.68   7.05  4.5  pass
text-muted on bubble-theirs                 text  8.09   8.66  4.5  pass
text-faint on bg                            text  5.95   8.04  4.5  pass
text-faint on bg-gradient-bottom            text  5.61   8.52  4.5  pass
text-faint on surface                       text  6.38   7.11  4.5  pass
text-faint on surface-raised                text  6.46   6.32  4.5  pass
text-faint on surface-sunken                text  5.46   8.59  4.5  pass
text-faint on input-bg                      text  6.46   8.59  4.5  pass
text-faint on tab-bar-bg                    text  6.30   7.70  4.5  pass
primary-ink on bg                           text  6.51  11.55  4.5  pass
primary-ink on bg-gradient-bottom           text  6.13  12.23  4.5  pass
primary-ink on surface                      text  6.98  10.22  4.5  pass
primary-ink on surface-raised               text  7.06   9.08  4.5  pass
primary-ink on surface-sunken               text  5.97  12.34  4.5  pass
text-on-primary on primary                  text  9.58  11.00  4.5  pass
text-on-primary on primary-pressed          text  8.34   8.96  4.5  pass
text-on-red on accent-red-fill              text  5.42   8.65  4.5  pass
on-primary-soft on primary-soft             text  7.00  10.12  4.5  pass
bubble-mine-text on bubble-mine             text 11.29  10.74  4.5  pass
bubble-theirs-text on bubble-theirs         text 13.66  12.69  4.5  pass
tab-active on tab-bar-bg                    text  6.89  11.05  4.5  pass
tab-inactive on tab-bar-bg                  text  6.30   7.70  4.5  pass
success on bg                               text  5.71  10.26  4.5  pass
success on surface                          text  6.12   9.08  4.5  pass
success on success-soft                     text  5.41   8.25  4.5  pass
warning on bg                               text  5.69  10.68  4.5  pass
warning on surface                          text  6.09   9.45  4.5  pass
warning on warning-soft                     text  5.32   8.36  4.5  pass
danger on bg                                text  5.72   8.10  4.5  pass
danger on surface                           text  6.13   7.16  4.5  pass
danger on danger-soft                       text  5.41   6.40  4.5  pass
tint-rose-ink on tint-rose                  text  6.40   8.41  4.5  pass
tint-rose-ink on surface-raised             text  7.54   9.07  4.5  pass
text on tint-rose                           text 11.59  11.77  4.5  pass
tint-peach-ink on tint-peach                text  6.40   8.48  4.5  pass
tint-peach-ink on surface-raised            text  7.44   9.24  4.5  pass
text on tint-peach                          text 11.74  11.65  4.5  pass
tint-butter-ink on tint-butter              text  6.40   8.48  4.5  pass
tint-butter-ink on surface-raised           text  7.14   9.41  4.5  pass
text on tint-butter                         text 12.24  11.44  4.5  pass
tint-mint-ink on tint-mint                  text  6.36   8.51  4.5  pass
tint-mint-ink on surface-raised             text  7.23   9.64  4.5  pass
text on tint-mint                           text 12.01  11.21  4.5  pass
tint-sky-ink on tint-sky                    text  6.39   8.40  4.5  pass
tint-sky-ink on surface-raised              text  7.41   9.34  4.5  pass
text on tint-sky                            text 11.78  11.42  4.5  pass
tint-lavender-ink on tint-lavender          text  6.39   8.42  4.5  pass
tint-lavender-ink on surface-raised         text  7.59   9.23  4.5  pass
text on tint-lavender                       text 11.50  11.59  4.5  pass
primary-ink on bg                           ui    6.51  11.55  3.0  pass
primary-ink on header-bg                    ui    6.12  10.70  3.0  pass
primary-ink on surface                      ui    6.98  10.22  3.0  pass
primary-ink on surface-sunken               ui    5.97  12.34  3.0  pass
primary-ink on primary-soft                 ui    5.50   7.70  3.0  pass
border-strong on bg                         ui    4.07   4.86  3.0  pass
border-strong on surface                    ui    4.37   4.30  3.0  pass
border-strong on surface-sunken             ui    3.74   5.20  3.0  pass
border-strong on input-bg                   ui    4.42   5.20  3.0  pass
focus-ring on bg                            ui    4.19   8.81  3.0  pass
focus-ring on header-bg                     ui    3.94   8.16  3.0  pass
focus-ring on surface                       ui    4.49   7.79  3.0  pass
focus-ring on surface-raised                ui    4.54   6.92  3.0  pass
focus-ring on surface-sunken                ui    3.84   9.42  3.0  pass
accent-red on bg                            ui    3.87   5.74  3.0  pass
accent-red on bg-gradient-bottom            ui    3.65   6.08  3.0  pass
accent-red on surface                       ui    4.15   5.07  3.0  pass
accent-red on surface-raised                ui    4.20   4.51  3.0  pass
accent-red on surface-sunken                ui    3.55   6.13  3.0  pass
accent-red on bubble-theirs                 ui    4.20   4.51  3.0  pass
accent-red on rose-soft                     ui    3.59   4.54  3.0  pass
toggle-on on bg                             ui    3.52   5.41  3.0  pass
toggle-on on surface                        ui    3.77   4.78  3.0  pass
toggle-on on toggle-off                     ui    3.22   3.36  3.0  pass
toggle-knob on toggle-on                    ui    3.82   3.38  3.0  pass
tint-rose-line on tint-rose                 ui    3.62   4.05  3.0  pass
tint-rose-line on surface-raised            ui    4.27   4.37  3.0  pass
tint-peach-line on tint-peach               ui    3.62   4.08  3.0  pass
tint-peach-line on surface-raised           ui    4.21   4.45  3.0  pass
tint-butter-line on tint-butter             ui    3.60   4.08  3.0  pass
tint-butter-line on surface-raised          ui    4.01   4.52  3.0  pass
tint-mint-line on tint-mint                 ui    3.62   4.11  3.0  pass
tint-mint-line on surface-raised            ui    4.12   4.66  3.0  pass
tint-sky-line on tint-sky                   ui    3.63   4.04  3.0  pass
tint-sky-line on surface-raised             ui    4.20   4.49  3.0  pass
tint-lavender-line on tint-lavender         ui    3.61   4.05  3.0  pass
tint-lavender-line on surface-raised        ui    4.29   4.43  3.0  pass

lowest in light: toggle-on on toggle-off 3.22:1 (min 3)

lowest in dark: toggle-on on toggle-off 3.36:1 (min 3)

mood tint: color-mix(in oklch, base, feeling P%) on 8 tokens, P/2 on 10, primary and primary-pressed tested at 0, P/2 and P
feeling               mode   P   lowest tinted pair at P                  max safe P
warm #f59a4a          light  14  toggle-on on bg 3.20                          pass  24%
warm #f59a4a          dark   14  tint-sky-line on tint-sky 3.61                pass  26%
cool #5b9cf0          light  14  toggle-on on bg 3.11                          pass  17%
cool #5b9cf0          dark   14  tint-sky-line on tint-sky 3.64                pass  32%
green #4cbf80         light  14  toggle-on on bg 3.16                          pass  19%
green #4cbf80         dark   14  tint-lavender-line on tint-lavender 3.62      pass  29%

all checks pass
```

## What I had to bend

- **Switches are a dusty orchid-lilac (`#9c72b6`), deeper than the logo's `#b08ade` outline.**
  - A switch must stay 3:1 against both the card and its own off track.
  - `#b08ade` is only 2.8:1 against white, so it can't.
  - `#9c72b6` is the lightest lilac that holds: 3.22:1 against the pink-white off track and 3.77:1 against cards.
- **The badge is a soft rose chip with red numbers (5.42:1), not white on solid red.** White on the v5 red (`#e3385f`) is only 4.20:1, and a solid red pill is the loudest thing on a pink screen.
- **The theme is pinker than the logo's centre white:** `bg` `#fdf3f8` against the manifest's `#fef8fd`. That way white cards still read as cards.
- **Filled pink buttons are about 1.6:1 against the page.** WCAG doesn't require more, because the plum label (9.6:1) is what identifies the button.
- **Light card tints barely differ from the page in lightness (1.03 to 1.09:1).** They separate by hue, plus the resting shadow, which is the point: diverse but soft. Nothing depends on a tint's edge to be understood, and every ink and line on a tint passes.
- **Dark tints shift hue toward plum** (peach to 32°, butter to 70°, sky to 270°). At the same hue as light mode they went brown, olive and navy, and fell out of the plum night.
