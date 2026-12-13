# ilov3u colour theme v5 (for logo v5)

## What changed in v5

One addition, no changed values: a `feelings` block in `palette.json`, with the 16 feeling colours the Us designer defined (`design/us-profile/SPEC.md`, section 3). By the owner's rule, **feelings are the one place emotional colour lives**. The theme now has three colour families, each with one reason:
- **`materials`:** what a real thing is (a cream letter, a ruby heart);
- **`looks`:** a colour a person chose for their own chat bubbles;
- **`feelings`:** how a person is today.

Everything else stays neutral, with the one pink accent for highlight and selection. `contrast.mjs` now checks every feeling, in both modes, and tests each feeling's glow as the mood tint at 14%. All pass. See [Feelings (v5)](#feelings-v5).


## What changed in v4

The owner asked for crisp, professional and clean, still extremely cute, with colour diversity that is subtler, still clear, and makes sense: "a letter might have a cream color so that makes sense, a heart is deeper red so that makes sense, all text boxes have the same color except highlight". v4 does two things.

**1. Object colours replace the v3 category tints.** Colour now comes from what a thing is in real life, and only when the element draws a real thing:
- a letter is cream paper with a ruby wax seal;
- a drawn heart is ruby, deeper than the UI red;
- a sticky note is butter paper, and a ticket is kraft card;
- the streak flame is gold, and the jar is glass with butter notes inside.

Every generic container is neutral: cards, rows, inputs, settings groups, stat cards, chips and chat bubbles. Highlight and selection use the one pink accent. In `palette.json`, the `tints` block is replaced by two blocks:
- `materials`: 10 materials, each with a fill, an ink and a line. The four paper materials also have an edge.
- `looks`: the chat colours a person picks in the chat-look sheet.

See "Materials (v4)" below.

**How I chose the treatment.** I put three treatments side by side, in light and dark, on four elements: a stat card, a letter, the song row and a note.
- **A: a soft material wash over the whole card** (v3, refined). Still cloudy, and it colours containers for no reason.
- **B: white cards with a small solid material plate behind the object.** Crisp, but the plates read as app icons, and a coloured square isn't a real thing either.
- **C (chosen): objects carry the colour.** Cards are white, and the drawn object is in its material. A card that *is* the object (a letter, a sticky note, a ticket, a polaroid) is made of that material, with paper corners and a 1px edge in its own tone.
  - Why: every colour has a reason, and the page stays crisp.
  - The objects themselves are what make it cute.

**2. The base is de-clouded.**
- **The page is flat.** `bg` is `#fcf4f8` (a touch whiter and less saturated), under a short `header-bg` fade of 150px.
  - There are no more radial blush glows.
  - `bg-gradient-bottom` now equals `bg`.
- **Cards are crisp.**
  - `surface` is pure white.
  - The `border` hairline is `#e7d6df`: 1.39:1 on white, up from 1.12.
  - The shadow is tight and plum-tinted (`shadow` `#4a173817`): two small layers instead of one 24px blur.
- **Text has three clear inks:** `text` `#481531` (deeper), `text-muted` `#674154` and `text-faint` `#765969`. On white they measure 14.7, 8.5 and 6.2:1.
- **The tab bar** is white, with a `border` line on top.
- **Two new state tokens:** `fill-disabled` and `text-disabled`.
- **Dark mode is crisp, not muddy.**
  - Cards sit one clear step up: `surface` `#2e1c26`, `surface-raised` `#3a2531`.
  - Hairlines are visible: `border` `#5a3e4d`, 1.70:1 on cards.
  - Wells are a lighter fill, not a black pit: `surface-sunken` `#37252e`, was `#14090f`.
  - `border-strong` is a touch brighter: `#ac8398`.
  - The paper materials are a rosewood family that sits in the plum night: mauve-grey paper, rosy-parchment cream, muted-honey butter and cocoa kraft. They are no longer olive or khaki.

**Unchanged:**
- Every token name.
- `primary`, `primary-ink`, `primary-soft`, the reds, the toggles and the status colours.
- `header-bg` and the splash.

## Earlier versions

- **v3** added the card tints (now replaced) and kept its other changes:
  - the "our little numbers" card;
  - the animated streak flame;
  - the full-width "our song" row;
  - the decoration kit.
- **v2** moved the app from the cloned app's deep lilac to logo v5's white and pink with a hint of lilac:
  - wine-plum text;
  - soft pink buttons with plum ink;
  - the rosier red, used small and seldom;
  - a rosy plum dark mode;
  - lilac only as a whisper.

| File | What it is |
|---|---|
| `palette.json` | The tokens (`light`, `dark`), the pairs that get checked, the mood-tint rules, the `materials` (object colours) with the object-to-material map, the chat `looks`, and the v5 `feelings` |
| `contrast.mjs` | `node contrast.mjs` prints every ratio, including material and look pairs, and exits 1 if anything fails. `--feeling #hex` adds a feeling colour to the mood test |
| `preview.html` / `preview.png` | Home, chat and us/settings in light and dark, built only from the tokens. Beside them: the logo, the swatches, the materials, the states panel, the mood tints and the splash |
| `profile-mock.html` / `.png` | The profile ("us"), the partner's profile, the chat and the chat-look sheet, in light and dark |
| `cute-mock.html` / `.png` | The shrine, notes and letters, an empty state, and the material, ornament and line-art kit, in light and dark |
| `CUTE-AND-CLEAN.md` | How the app shows information: principles, object colours, the crispness rules, decoration |

- The pages load the logo files from `../logo/` (v5).
- **The mocks' layout is illustrative:** the tabs (shrine, notes, chat, play, us), the screens, the avatars and the stand-in photos. The builder's layout briefs decide the real layout. Only the colours here are binding.

## Tokens

| Token | Light | Dark | Use it for | Never use it for |
|---|---|---|---|---|
| `bg` | `#fcf4f8` | `#201019` | The page. Flat; only the top 150px fades in from `header-bg` | Text |
| `header-bg` | `#fbeaf5` | `#2b1622` | The top of the screen, behind the status bar and the header: the fade's top stop. The wordmark sits here. Also the splash | `text-faint`, `primary-ink` link text, a bare red heart |
| `bg-gradient-bottom` | `#fcf4f8` | `#201019` | v4: the same as `bg`, because the page is flat. Kept so nothing breaks | A lilac wash |
| `bg-blush` | `#ffe7ee` | `#35161e` | v4: no longer in the page recipe. Kept so nothing breaks | Glows, flat fills, chips |
| `surface` | `#ffffff` | `#2e1c26` | Every neutral container: cards, grouped lists, stat cards, the song row | The page background |
| `surface-raised` | `#ffffff` | `#3a2531` | Sheets, popovers, icon buttons, reaction chips | Big areas |
| `surface-sunken` | `#f7eef2` | `#37252e` | Neutral chips, number pills, progress tracks, the "today" chip in chat, and the pressed state of a white card or row. In dark mode it is a lighter well (v4) | Cards |
| `border` | `#e7d6df` | `#5a3e4d` | The 1px edge of every card, bubble, group and icon button, and the tab bar's top line | The only visible edge of a control (use `border-strong`) |
| `divider` | `#f0e7ec` | `#412d38` | 1px lines between rows inside one card, inset 16px from the left | Card edges |
| `border-strong` | `#996a84` | `#ac8398` | The 1px outline of inputs and ghost buttons: any control edge people must see | Decoration |
| `focus-ring` | `#8c64b7` | `#c6a7eb` | Keyboard focus: a 2px lilac ring outside a 2px `bg` gap | Resting borders |
| `brand-outline` | `#b08ade` | `#b08ade` | The v5 `<` outline lilac: avatar rings | Text, or a border that must be seen |
| `text` | `#481531` | `#fcedf5` | Titles, body text, big numbers |  |
| `text-muted` | `#674154` | `#dfc1d0` | Secondary text, section labels, subtitles, chrome icons at rest |  |
| `text-faint` | `#765969` | `#c4a3b4` | Meta: timestamps, captions, placeholders, inactive tabs | Anything on `header-bg`, `primary-soft` or `bubble-mine` |
| `text-on-primary` | `#42162e` | `#2d0f25` | Text and icons on `primary` and `primary-pressed` | Any other background |
| `text-on-red` | `#b11f4b` | `#ffc6d1` | Numbers in the badge chip (`accent-red-fill`) |  |
| `primary` | `#f4bedf` | `#f4bedf` | Fills: main buttons, the send button, the FAB | Text, links, icons on their own, large backgrounds |
| `primary-pressed` | `#f0acd4` | `#e7a7cd` | The pressed state of `primary` |  |
| `primary-ink` | `#943569` | `#f4bedf` | Text-only primary: links, the active tab, selected marks, ghost-button labels, the back chevron, progress fills, battery dots | Fills behind text |
| `primary-soft` | `#f3dcf4` | `#4c2a45` | Selection and highlight: selected rows, chips and options, and the pill behind the active tab icon | Text colour |
| `on-primary-soft` | `#6d3562` | `#fae4f2` | Text on `primary-soft` |  |
| `accent-red` | `#e3385f` | `#f6587a` | Hearts as UI: the reaction heart, "send a <3", the unread dot. Small shapes only | Big areas, buttons, text, decoration, drawn hearts (those are `mat-ruby`) |
| `accent-red-fill` | `#ffe1e6` | `#5a1d2c` | The count badge: a soft rose chip | Solid red pills |
| `rose` | `#f2a7c6` | `#f2a7c6` | Decorative pink in chrome illustrations (the v5 swirl pink) | Text, or icons that carry meaning |
| `rose-soft` | `#ffe7ef` | `#401f2d` | A love-note highlight, if one is ever needed | Content cards (they are neutral or a material) |
| `bubble-mine` | `#fce3ee` | `#522c42` | My chat bubbles. The default chat look (blush) | A bare red heart on it: use a reaction chip |
| `bubble-mine-text` | `#481531` | `#fff2f8` | Text in my bubbles |  |
| `bubble-theirs` | `#ffffff` | `#3a2531` | Partner bubbles, with a `border` hairline |  |
| `bubble-theirs-text` | `#481531` | `#fcedf5` | Text in partner bubbles |  |
| `input-bg` | `#ffffff` | `#14090f` | Text fields and the chat composer field |  |
| `tab-bar-bg` | `#ffffff` | `#26141e` | The tab bar and the chat composer bar, with a `border` line on top |  |
| `tab-active` | `#943569` | `#f4bedf` | The active tab's icon and label (same value as `primary-ink`), with a `primary-soft` pill (30px tall) behind the icon | The pill behind the label |
| `tab-inactive` | `#765969` | `#c4a3b4` | Inactive tabs (same value as `text-faint`) |  |
| `toggle-on` | `#9c72b6` | `#a67bc0` | The track of a switch that is on (a dusty orchid-lilac) |  |
| `toggle-off` | `#f9e7f0` | `#4d3241` | The track of a switch that is off (3:1 or more against `toggle-on`) |  |
| `toggle-knob` | `#ffffff` | `#ffffff` | The knob |  |
| `success` / `success-soft` | `#036f4f` / `#daf6e9` | `#69d6aa` / `#0d2e22` | "Encryption on", saved, done | Decoration |
| `warning` / `warning-soft` | `#8d5406` / `#fdecd1` | `#f5bc69` / `#3b260c` | "Recovery key not saved yet" and similar | Decoration |
| `danger` / `danger-soft` | `#af3628` / `#ffebe6` | `#f89177` / `#441f16` | Errors, unpair, delete. Brick, not the rosy love red | Love, hearts |
| `overlay` | `#2e0f2266` | `#0a040899` | The scrim behind sheets and dialogs |  |
| `shadow` | `#4a173817` | `#0a040873` | Every box-shadow, in the two recipes below | Glows, big blurs |
| `fill-disabled` | `#f3ebef` | `#2e242a` | v4: the fill of a disabled button or chip | Anything tappable |
| `text-disabled` | `#a48e99` | `#826e78` | v4: the label of a disabled control (WCAG exempts it; it still reads at 2.6:1 in light and 3.2:1 in dark) | Anything people need to read |

**Screen background.** Put it on one fixed, full-screen layer (`position: fixed; inset: 0; z-index: -1`), not on a scrolling element:

```css
background: linear-gradient(180deg, var(--header-bg) 0, var(--bg) 150px) var(--bg);
```

**Shadows.** Use only two. Both are tight, small and plum-tinted:

```css
--sh-rest: 0 1px 2px var(--shadow), 0 2px 6px -3px var(--shadow);   /* cards, groups, paper things, icon buttons */
--sh-lift: 0 1px 2px var(--shadow), 0 10px 22px -10px var(--shadow); /* sheets, the profile photo, a dragged item */
```

A pressed card drops its shadow and goes `surface-sunken`. In dark mode the edge does the work, and the shadow barely shows.

**States.**

| Element | Rest | Pressed | Selected | Disabled |
|---|---|---|---|---|
| Primary button | `primary` + `text-on-primary` | `primary-pressed` | | `fill-disabled` + `text-disabled` |
| Ghost button | `surface-raised`, a 1px `border-strong` inset edge, `primary-ink` label | `surface-sunken` | | `fill-disabled`, no edge |
| White card or row | `surface` + `border` + rest shadow | `surface-sunken`, no shadow | `primary-soft` + `on-primary-soft`, with a `primary-ink` check | `text-disabled` label |
| Chip | `surface-sunken` + `text-muted` | | `primary-soft` + `on-primary-soft` | `fill-disabled` + `text-disabled` |
| Picker option (chat look, frames) | `surface` + 1px `border` | | `primary-soft` + a 1.5px `primary-ink` edge | |
| Swatch, avatar | 1px `border` ring | | a 2px gap, then a 1.5px `primary-ink` ring | |
| Tab | `tab-inactive` | | `tab-active` + the `primary-soft` pill | |

**Focus** is the same everywhere: `box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--focus-ring)`. When pressed, a control also shrinks to 0.97.

**Line weights.**
- `divider`: 1px between rows inside a card.
- `border`: 1px around every container.
- `border-strong`: 1px around fields and ghost buttons. It was 1.5px in v2 and v3; 1px is crisper and still 4.4:1.
- Focus: 2px.
- Drawn objects: 1.5px material lines. Ornaments: 1.1 to 1.4px.

**Icon strokes.**
- Chrome glyphs are 1.8px at 24px, with round caps, in one ink each:
  - `text-muted` at rest (header buttons, list glyphs);
  - `tab-inactive` in the tab bar;
  - `primary-ink` when active or for a link-like action (the back chevron);
  - `accent-red`, filled, only for love actions.
- A drawn thing is never one ink: it is its material's fill plus its material's line.

**Badges.**
- The count badge is `accent-red-fill` with `text-on-red`, with a 2px ring in the colour behind it.
- The unread dot is 8px of `accent-red`, with a 2px ring of `tab-bar-bg`.

**CSS variables from the JSON.** Run this in `brand/theme`, then rename the variables to the app's own names, by role:

```sh
node -e 'const p=require("./palette.json");for(const m of ["light","dark"])console.log((m==="light"?":root":":root.dark")+" {\n"+Object.entries({...p[m],...p.materials[m],...p.looks[m],...p.feelings[m]}).map(([k,v])=>"  --"+k+": "+v+";").join("\n")+"\n}")'
```

Set `color-scheme: light dark` on `:root` so native controls and scrollbars follow.

## Materials (v4)

A material is the colour of a real thing. Each one has three tokens, and the four paper materials (paper, cream, butter, kraft), which a whole card can be made of, have a fourth:
- `mat-X`: the fill;
- `mat-X-ink`: text or marks on the fill, 4.5:1 or more;
- `mat-X-line`: outlines and line art, 3:1 or more on the page and on white, including with the mood tint;
- `mat-X-edge` (paper materials only): the 1px hairline around a card made of that material.

| Material | Light: fill / ink / line / edge | Dark: fill / ink / line / edge |
|---|---|---|
| paper | `#fffcf8` / `#4c283a` / `#805d6d` / `#e3dbd5` | `#453c45` / `#f4ebf1` / `#c4b1bf` / `#6f5f6d` |
| cream | `#fdf3e1` / `#533924` / `#9c7852` / `#e9d6bc` | `#4d3637` / `#fee5db` / `#dcaea6` / `#855f5d` |
| butter | `#fcf2c6` / `#564211` / `#9f7932` / `#e7d59d` | `#5a3c22` / `#ffeccf` / `#eab67d` / `#976d48` |
| kraft | `#f6e4d3` / `#573b28` / `#987154` / `#e0c7b2` | `#462f28` / `#fae3d5` / `#d0a795` / `#7a574b` |
| ruby | `#be2e4d` / `#fffbf9` / `#8f1c36` | `#c94256` / `#fffbf9` / `#f3909a` |
| gold | `#f7ca75` / `#673c14` / `#c56211` | `#e9b860` / `#4f2b08` / `#ea8839` |
| glass | `#ebf6f8` / `#30464d` / `#69868d` | `#243235` / `#daecf0` / `#90aeb6` |
| vinyl | `#291e25` / `#f8f1f5` / `#61535c` | `#120c10` / `#f3ecf0` / `#8f828a` |
| satin | `#f5c2d4` / `#662b45` / `#b36383` | `#7e475c` / `#fff1f6` / `#e9a3bd` |
| yarn | `#fadfe9` / `#64374c` / `#a96c87` | `#5d3c4a` / `#fdedf3` / `#d29cb3` |

**Which thing gets which material** (the same everywhere):

| Thing | Material |
|---|---|
| letter, envelope, a letter card, sealed and scheduled letters | cream |
| wax seal (with a mat-ruby-ink motif) | ruby |
| heart drawn as a thing: the days-together heart, heart stickers, push-pin and map-pin heads | ruby |
| sticky note, jar note, pinned note, the notes inside the jar | butter |
| polaroid and photo border, a paper list, a map card, the paper plane, a toy controller | paper |
| ticket: a scheduled note, the next-hug countdown, a date plan | kraft |
| jar (glass body; the lid cloth is satin gingham; the notes inside are butter) | glass |
| record for a song (vinyl body, satin label) | vinyl |
| streak flame (outer flame mat-gold-line, core mat-gold), gold foil: the plus sparkle, an anniversary star | gold |
| ribbon, bow, washi tape, gingham cloth, pressed-flower petals | satin |
| crochet frame | yarn |

**Rules:**
- **A colour only for a real thing.** A text box is never coloured. If you can't name the object, it is neutral (`surface`, `border`, `text`). Highlight and selection use `primary-soft` and `primary-ink`.
- **A card that is the object is made of it.** It takes the material's fill, a 1px edge in `mat-X-edge`, `mat-X-ink` for its text, and paper corners:
  - sticky note: 3px, with a 14px curled corner;
  - polaroid: 3px;
  - list: 4px;
  - envelope and ticket: 10px (the ticket with 6px notches).

  Containers keep 18 to 20px corners.
- **A card that holds an object stays white.** Only the drawing is coloured: the days-together card is white with a ruby heart, and the song row is white with a vinyl record.
- **Fewer, meaningful colours.** A screen with no objects is neutral and pink-chromed, and that's right. Most screens show 2 to 4 materials.
- **Materials never take the mood tint.** A letter stays cream whatever the feeling.
- **Hearts:**
  - A heart drawn as a thing is ruby (deeper than `accent-red`), with a soft highlight like the logo's glossy 3.
  - Hearts that act as UI stay `accent-red` at icon size: the reaction, "send a <3", the unread dot.
- **Gold is for the flame and foil only.** The flame is `mat-gold-line` outside with a `mat-gold` core. Never use gold for text.
- **Dark mode:**
  - The paper materials move into a rosewood family, in the same night as the plum surfaces:
    - paper is a soft mauve-grey (`#453c45`);
    - cream is a warm rosy parchment (`#4d3637`);
    - butter is a muted honey (`#5a3c22`);
    - kraft is a cocoa (`#462f28`).
  - Each is warmer and a little lighter than `surface-raised`, and they differ from each other in hue (mauve, rose, amber, red-brown).
  - Their identity also comes from the edge, the warm ink and the shape (curl, notches, flap and seal).
  - Ruby, gold, glass, vinyl, satin and yarn keep their colour.

```css
.letter { background: var(--mat-cream); color: var(--mat-cream-ink); border: 1px solid var(--mat-cream-edge); border-radius: 10px; }
.days   { background: var(--surface); border: 1px solid var(--border); }  /* the heart inside: fill var(--mat-ruby) */
```

**Chat looks.** These are the colours a person picks for their own bubbles in the chat-look sheet. It is the one place free colour lives, because the person chose it. `look-X` fills the sender's bubbles, and `look-X-ink` is the text on it. `blush` is the default and equals `bubble-mine`.

| Look | Light: fill / ink | Dark: fill / ink |
|---|---|---|
| blush | `#fce3ee` / `#481531` | `#522c42` / `#fff2f8` |
| lilac | `#f0e8ff` / `#5f4a7e` | `#392b44` / `#d8cae5` |
| apricot | `#ffeadc` / `#7b4925` | `#452923` / `#eac8c0` |
| sky | `#e1f0ff` / `#2d5883` | `#2a3146` / `#c7d0ec` |
| mint | `#dff6e6` / `#27623f` | `#23372e` / `#bbdbcb` |

## Feelings (v5)

**What the block is for.** A feeling is a person's declaration of how they are today, on the Us tab. It is the one place emotional colour lives. Use a feeling's colours only where that feeling is declared:
- the "today" tag under a photo;
- the selected tile in the feelings picker;
- the tag in a feeling note (notification).

Nothing else takes a feeling's colour: not cards, not chat, not the tab bar. The day's mood reaches the rest of the app only through the 14% mood tint.

**The three families, side by side:**

| Family | Why it has colour | Example |
|---|---|---|
| `materials` (`mat-*`) | the colour of a real object | a cream letter, a ruby heart |
| `looks` (`look-*`) | a colour the person chose | mint chat bubbles |
| `feelings` (`feel-*`) | how the person is today | "sad" is a soft blue tag |

**Tokens.** Each feeling has six. The values come from one hue and one chroma factor per feeling (OKLCH), so the 16 read as one soft family.

| Token | Used for | Check |
|---|---|---|
| `feel-X` | the fill of the tag and the selected tile | |
| `feel-X-ink` | text on the fill, and the mini battery | 4.5:1 on `feel-X` |
| `feel-X-ring` | the selected tile's 1.5pt ring, after a 2pt `surface-raised` gap (in dark it equals the glow) | 3:1 on `surface-raised`, `surface` and `bg`, tinted too |
| `feel-X-face` | the face disc | |
| `feel-X-line` | the face's features; symbol outlines in light | 3:1 on `feel-X-face` |
| `feel-X-glow` | the aura, blush, symbol fills, symbol outlines in dark, the selected tile's coloured shadow; and the `--feeling` value for the mood tint | safe as the mood tint at 14% |

Face, line and glow are the same in both modes.

| Feeling | Light: fill / ink / ring | Dark: fill / ink / ring | Both: face / line / glow |
|---|---|---|---|
| happy | `#ffeced` / `#7b3742` / `#8f414e` | `#492e31` / `#f9d5d8` / `#f28b99` | `#ffccd0` / `#70303b` / `#f28b99` |
| loved | `#ffebf3` / `#7a3356` / `#8e3d64` | `#492d39` / `#f9d4e3` / `#f087b7` | `#ffc9df` / `#6f2d4d` / `#f087b7` |
| excited | `#fcf0d4` / `#724300` / `#854f00` | `#423514` / `#eedeb9` / `#d6a700` | `#f3d897` / `#673c00` / `#d6a700` |
| silly | `#ffede4` / `#813700` / `#964100` | `#4c2e1f` / `#fdd7c4` / `#fc8c4d` | `#ffcfb7` / `#753100` / `#fc8c4d` |
| cosy | `#fceee3` / `#6a4727` / `#7b5430` | `#413428` / `#eedccd` / `#d6a274` | `#f3d4bb` / `#604022` / `#d6a274` |
| peaceful | `#e9f5eb` / `#37593e` / `#42684a` | `#2e3a30` / `#d5e5d7` / `#8bbc94` | `#c8e3cc` / `#315038` / `#8bbc94` |
| sleepy | `#f1efff` / `#51467b` / `#5f538e` | `#373348` / `#e0dcf6` / `#afa1ef` | `#dbd4ff` / `#493f6f` / `#afa1ef` |
| busy | `#e1f6f9` / `#115a63` / `#176974` | `#253b3e` / `#cbe5ea` / `#61becc` | `#b6e4ec` / `#0b515a` / `#61becc` |
| meh | `#f4f0ec` / `#5a4d44` / `#6a5a51` | `#3a3631` / `#e3dfd9` / `#b9ac99` | `#e1d9cf` / `#51453d` / `#b9ac99` |
| missing you | `#faecfa` / `#664067` / `#774c78` | `#403140` / `#ecd9ec` / `#d097d1` | `#efcfef` / `#5c395d` / `#d097d1` |
| lonely | `#edf1fa` / `#445066` / `#505e77` | `#323740` / `#dae0eb` / `#9cafd0` | `#d1dbee` / `#3d485c` / `#9cafd0` |
| sad | `#e6f3ff` / `#195480` / `#206295` | `#25394a` / `#cbe3f9` / `#66b5f8` | `#bddfff` / `#144b75` / `#66b5f8` |
| stressed | `#e1f7ef` / `#085e4b` / `#0e6e58` | `#243c35` / `#cae7dd` / `#5dc4a6` | `#b5e8d6` / `#035543` / `#5dc4a6` |
| anxious | `#eef0ff` / `#484b78` / `#55588b` | `#333547` / `#dbdef5` / `#a2a7eb` | `#d3d8fe` / `#40436d` / `#a2a7eb` |
| grumpy | `#ffece8` / `#724135` / `#844c3f` | `#45312c` / `#f3d9d3` / `#e39887` | `#fbcfc5` / `#67392f` / `#e39887` |
| sick | `#ecf5e2` / `#425821` / `#4e6728` | `#313a26` / `#d9e5cb` / `#99bc6c` | `#cfe3b8` / `#3b501c` / `#99bc6c` |

- **Keys are code-safe.** `missing_you` is shown as "missing you". `labels` holds the words, and `groups` holds the three groups (bright, neutral, needs care), in grid order. Every token is `feel-<key>`, so it's `--feel-missing_you`. The Us mock's prototype CSS calls it `--feel-missing`; use the palette's name.
- **Feeling colours never take the mood tint,** like materials and looks.
- **The glow is the mood colour.** When a person sets a feeling, `--feeling` becomes that feeling's `feel-X-glow`. All 16 glows pass at 14% (see [The daily-feeling tint](#the-daily-feeling-tint)).
- **Feelings may breathe.** This is the one exception to "nothing loops", in `CUTE-AND-CLEAN.md`, Motion.
- **Contrast** (from `contrast.mjs`): the lowest feeling ink on fill is 6.91:1 (stressed, light). The lowest line on face is 6.49:1 (stressed). The lowest ring is 5.73:1 (stressed on `bg`, light).

## Old deep-lilac role → new token

I don't have the app's code. Find the real names in the theme file (the chat-look CSS-variable contract) and by searching for the old lilac hex values. Map by role, not by name. If v1, v2 or v3 is already applied, swap the values: the base names haven't changed.

| Old (the deep-lilac app) | New |
|---|---|
| Deep lilac or purple page background | `bg`, painted with the screen background recipe above |
| Deep lilac header or nav bar | `header-bg`, fading into `bg` over 150px (no hard bar). Header icons go on white `surface-raised` round buttons with a `border` edge |
| White text on the purple | `text` (wine-plum). The background is light now, so text flips to dark |
| Purple primary buttons, send button, FAB (white text) | `primary` fill (now soft pink) with `text-on-primary` (plum ink); `primary-pressed` when pressed |
| Outlined or ghost buttons | `surface-raised` fill, a 1px `border-strong` edge, `primary-ink` label |
| Lilac text accents and links | `primary-ink` on `bg` and surfaces; `on-primary-soft` on chips |
| Light lilac pills, chips, selected states | `primary-soft` with `on-primary-soft` |
| White cards, coloured content cards | `surface` with `border` and the rest shadow. Colour only on drawn objects (materials) |
| Modals and sheets | `surface-raised` over `overlay`, with the lift shadow |
| Grey or lavender secondary text | `text-muted`; the quietest meta in `text-faint` |
| Purple focus outline | `focus-ring` |
| Pink or red hearts and likes | `accent-red` at icon size; a heart drawn as a thing is `mat-ruby` |
| Red count badges | an `accent-red-fill` chip with `text-on-red` numbers |
| Error red | `danger` (brick) |
| Purple bubbles (mine) and white bubbles (theirs) | `bubble-mine` (or the chosen `look-X`) and `bubble-theirs` with their text tokens |
| Purple tab bar or active tab | `tab-bar-bg`; `tab-active` with a `primary-soft` pill behind the icon; `tab-inactive` |
| Purple switches | `toggle-on`, `toggle-off`, `toggle-knob` |

The 8 chat themes: this palette is the default theme. Other themes keep their own colours, but run each through `contrast.mjs` (copy palette.json, change the values) before shipping.

## Rules

1. **The red is for love and unread only, and it stays small.**
   - Use it for hearts at icon size, one unread dot (8px) and the numbers in the badge chip.
   - No solid red pills, no red buttons, no red text and no red decoration.
   - Drawn hearts and wax seals use `mat-ruby`. Errors use the brick `danger`.
2. **Text on pink and lilac fills is always plum ink.**
   - On `primary` and `primary-pressed`, use `text-on-primary`.
   - On `primary-soft` and `bubble-mine`, use `text`, `text-muted` or `on-primary-soft`.
   - Never put white text on a pink or a lilac. Nothing goes on `rose`, `brand-outline` or `toggle-on`.
3. **Lilac is a whisper.** It appears only in `toggle-on`, `focus-ring`, `brand-outline` and the lilac in `primary-soft`. Don't add lilac fills, lilac text or purple headers.
4. **The top zone** is the first ~150px, where `header-bg` fades into `bg`.
   - Use `text`, `text-muted` and white icon buttons there.
   - No `text-faint`, no `primary-ink` link text and no bare red. The badge sits on the white bell button.
5. **A heart on my bubble** goes on a white reaction chip (`surface-raised`), as in the preview.
6. **One accent.**
   - `primary` (fills) and `primary-ink` (text) are the same pink family in two strengths, and the only action and selection colour.
   - **Fill or text?** A shape with a label inside takes `primary`. A word or icon standing on its own takes `primary-ink`.
7. **Crisp, never cloudy.**
   - No glows, no haze, no neon and no gradient text.
   - The only gradients are the short header fade and the logo itself.
   - Every container has a 1px edge. Shadows are only the two recipes.
8. **Dark mode:**
   - No pure black, and no pure white for text (`#fcedf5`).
   - `primary` and `primary-ink` are both the soft pink `#f4bedf`, with dark ink on fills.
   - Nested things get lighter, not darker.

**The wordmark and the mark (v5):**
- **Header:** use `wordmark.svg` (white letters, lilac outline) at `height="36"`, on `header-bg`. In dark mode it is the same file, and the white reads clearly on plum.
- **On a pure white sheet:** use `wordmark-ink.svg` instead.
- **Never** put either wordmark on `primary` or `rose`, where the white letters lose their edge.
- **The mark** (`mark.svg`, `mark-1024.png`) works on `header-bg`, `bg` and dark `bg`.
- Don't recolour the logo. Its red `3` (`#f6587a` → `#e3385f`) is the same red as `accent-red`.

## iOS and web

**Status bar.**
- Light mode needs dark status-bar text, and dark mode needs light text.
- If the app follows the phone's appearance, use the StatusBar plugin's `Style.Default`. If it has its own theme switch, set the style explicitly.
- Capacitor's names are inverted (`Style.Light` means dark text), so check the enum docs.
- Let the web view draw under the status bar (overlay), so `header-bg` shows behind it. If the app uses a solid status-bar colour instead, set it to `header-bg` (`#fbeaf5` / `#2b1622`).

**Safe areas.**
- **Top:** the fade starts at the very top of the viewport. Pad the header content with `env(safe-area-inset-top)`, not the background.
- **Bottom:** `tab-bar-bg` and the chat composer extend under the home indicator, with `padding-bottom: env(safe-area-inset-bottom)`.
- **Overscroll:** set `html { background: var(--bg) }`, and set the Capacitor `ios.backgroundColor` to `#fcf4f8`, so a rubber-band overscroll never flashes white.

**Splash.**
- The v5 mark, centred on `#fbeaf5`.
- In light mode the app opens on the same `#fbeaf5` at the top, so the handoff has no seam.
- In dark mode the splash is still pink. Fade the first screen in over ~200 ms so the switch to plum doesn't flash.

**Web.**
- `<meta name="theme-color" content="#fbeaf5">`, which matches `header-bg`.
- **Optional:** add a dark variant. Put `media="(prefers-color-scheme: light)"` on that tag, and add `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#2b1622">`.
- **Manifest:** `theme_color` `#fbeaf5`, `background_color` `#fef8fd` (the logo's centre white).
  - The app's `bg` is one step pinker (`#fcf4f8`), so white cards still show on it.
  - The two are 1.03:1 apart, so the change from launch to app is invisible.

## The daily-feeling tint

The app tints the theme with the day's feeling, using `color-mix(in oklch, …)`.

- **Tint at 14%:** `bg`, `header-bg`, `bg-gradient-bottom`, `bg-blush`, `surface-sunken`, `primary-soft`, `bubble-mine`, `tab-bar-bg` and `fill-disabled`.
- **Tint at 7% (half):** `surface`, `surface-raised`, `bubble-theirs` and `input-bg`. Cards stay nearly white.
- **Optional, at 7% or 14%:** `primary` and `primary-pressed`. They're light fills with dark ink, so buttons may follow the mood. `contrast.mjs` tests them untinted, at 7% and at 14%.
- **Never tint:**
  - any text token, including `text-disabled`;
  - `primary-ink`, `on-primary-soft`, both reds, `border-strong`, `focus-ring` and `brand-outline`;
  - the tab colours, `toggle-on`, `toggle-off` and the status colours;
  - every material (`mat-*`), every chat look (`look-*`) and every feeling colour (`feel-*`).

```css
:root { --mood: 14%; }
/* --feeling is the day's colour; when it is unset, the fallback mixes the base with itself, so there is no tint */
--bg: color-mix(in oklch, var(--base-bg), var(--feeling, var(--base-bg)) var(--mood));
--surface: color-mix(in oklch, var(--base-surface), var(--feeling, var(--base-surface)) calc(var(--mood) / 2));
```

Tested at three sample feelings (from `contrast.mjs`):

| Feeling | Light, at 14% | Dark, at 14% | Max safe % (light / dark) |
|---|---|---|---|
| warm `#f59a4a` | pass, lowest pair 3.21 (`toggle-on` on `bg`, needs 3) | pass, 4.96 (`text-faint` on `surface-sunken`, needs 4.5) | 24 / 19 |
| cool `#5b9cf0` | pass, 3.13 | pass, 5.20 | 18 / 22 |
| green `#4cbf80` | pass, 3.17 | pass, 5.10 | 20 / 21 |

- **Keep it at 14% in both modes.** If the old app used more, lower it.
- **All 16 feelings are tested automatically.** `contrast.mjs` uses each feeling's `feel-X-glow` as the tint. All pass at 14%:
  - **Light:** the lowest is 3.19 (`toggle-on` on `bg`, happy, excited and silly). The max safe % is 22 to 24.
  - **Dark:** the lowest is 4.96 (`text-faint` on `surface-sunken`, meh). The max safe % is 19 to 20.
- **Check any other colour** with `node contrast.mjs --feeling #hex`. Its "max safe P" must be 14 or more. A strong purple (`#b45cf0`) passes, at 15% / 27%.
- **What the tint looks like:** oklch moves the hue around the colour wheel, so the tint is a mood hint, not a recolour.
- **Text keeps room:** the lowest tinted text pair is `text-faint` on `surface-sunken`: 4.80:1 in light (cool) and 4.96:1 in dark (warm).

## Contrast

Run `node brand/theme/contrast.mjs`. Body text needs 4.5:1. Icons, large text and borders that carry meaning need 3:1. Output today (exit 0):

```
ilov3u theme contrast check (palette.json)
text = body text, needs 4.5:1 | ui = icons, large text, borders that carry meaning, needs 3:1

pair                                        kind  light   dark   min  result
text on bg                                  text 13.62  16.15  4.5  pass
text on header-bg                           text 12.75  14.97  4.5  pass
text on bg-gradient-bottom                  text 13.62  16.15  4.5  pass
text on bg-blush                            text 12.55  14.45  4.5  pass
text on surface                             text 14.71  14.17  4.5  pass
text on surface-raised                      text 14.71  12.47  4.5  pass
text on surface-sunken                      text 12.94  12.66  4.5  pass
text on primary-soft                        text 11.46  10.77  4.5  pass
text on rose-soft                           text 12.56  12.79  4.5  pass
text on input-bg                            text 14.71  17.26  4.5  pass
text on tab-bar-bg                          text 14.71  15.46  4.5  pass
text-muted on bg                            text  7.90  11.03  4.5  pass
text-muted on header-bg                     text  7.39  10.22  4.5  pass
text-muted on bg-gradient-bottom            text  7.90  11.03  4.5  pass
text-muted on bg-blush                      text  7.28   9.87  4.5  pass
text-muted on surface                       text  8.53   9.67  4.5  pass
text-muted on surface-raised                text  8.53   8.51  4.5  pass
text-muted on surface-sunken                text  7.50   8.64  4.5  pass
text-muted on primary-soft                  text  6.65   7.35  4.5  pass
text-muted on rose-soft                     text  7.29   8.73  4.5  pass
text-muted on bubble-mine                   text  7.06   7.05  4.5  pass
text-muted on bubble-theirs                 text  8.53   8.51  4.5  pass
text-faint on bg                            text  5.71   8.04  4.5  pass
text-faint on bg-gradient-bottom            text  5.71   8.04  4.5  pass
text-faint on surface                       text  6.17   7.06  4.5  pass
text-faint on surface-raised                text  6.17   6.21  4.5  pass
text-faint on surface-sunken                text  5.43   6.30  4.5  pass
text-faint on input-bg                      text  6.17   8.59  4.5  pass
text-faint on tab-bar-bg                    text  6.17   7.70  4.5  pass
primary-ink on bg                           text  6.54  11.55  4.5  pass
primary-ink on bg-gradient-bottom           text  6.54  11.55  4.5  pass
primary-ink on surface                      text  7.06  10.13  4.5  pass
primary-ink on surface-raised               text  7.06   8.92  4.5  pass
primary-ink on surface-sunken               text  6.21   9.05  4.5  pass
text-on-primary on primary                  text  9.58  11.00  4.5  pass
text-on-primary on primary-pressed          text  8.34   8.96  4.5  pass
text-on-red on accent-red-fill              text  5.42   8.65  4.5  pass
on-primary-soft on primary-soft             text  7.00  10.12  4.5  pass
bubble-mine-text on bubble-mine             text 12.16  10.74  4.5  pass
bubble-theirs-text on bubble-theirs         text 14.71  12.47  4.5  pass
tab-active on tab-bar-bg                    text  7.06  11.05  4.5  pass
tab-inactive on tab-bar-bg                  text  6.17   7.70  4.5  pass
success on bg                               text  5.73  10.26  4.5  pass
success on surface                          text  6.19   9.01  4.5  pass
success on success-soft                     text  5.41   8.25  4.5  pass
warning on bg                               text  5.71  10.68  4.5  pass
warning on surface                          text  6.17   9.37  4.5  pass
warning on warning-soft                     text  5.32   8.36  4.5  pass
danger on bg                                text  5.75   8.10  4.5  pass
danger on surface                           text  6.21   7.10  4.5  pass
danger on danger-soft                       text  5.41   6.40  4.5  pass
mat-paper-ink on mat-paper                  text 12.28   9.07  4.5  pass
mat-cream-ink on mat-cream                  text  9.65   9.19  4.5  pass
mat-butter-ink on mat-butter                text  8.55   8.63  4.5  pass
mat-kraft-ink on mat-kraft                  text  8.23  10.02  4.5  pass
mat-ruby-ink on mat-ruby                    text  5.54   4.64  4.5  pass
mat-gold-ink on mat-gold                    text  6.12   6.83  4.5  pass
mat-glass-ink on mat-glass                  text  9.04  10.89  4.5  pass
mat-vinyl-ink on mat-vinyl                  text 14.46  16.64  4.5  pass
mat-satin-ink on mat-satin                  text  6.79   6.51  4.5  pass
mat-yarn-ink on mat-yarn                    text  7.66   8.41  4.5  pass
text on mat-paper                           text 14.39   9.35  4.5  pass
text on mat-cream                           text 13.37   9.78  4.5  pass
text on mat-butter                          text 13.07   8.83  4.5  pass
text on mat-kraft                           text 11.88  10.94  4.5  pass
look-blush-ink on look-blush                text 12.16  10.74  4.5  pass
look-lilac-ink on look-lilac                text  6.39   8.42  4.5  pass
look-apricot-ink on look-apricot            text  6.40   8.48  4.5  pass
look-sky-ink on look-sky                    text  6.39   8.40  4.5  pass
look-mint-ink on look-mint                  text  6.36   8.51  4.5  pass
feel-happy-ink on feel-happy                text  7.49   9.04  4.5  pass
feel-loved-ink on feel-loved                text  7.57   9.06  4.5  pass
feel-excited-ink on feel-excited            text  7.37   9.01  4.5  pass
feel-silly-ink on feel-silly                text  7.45   9.14  4.5  pass
feel-cosy-ink on feel-cosy                  text  7.27   9.02  4.5  pass
feel-peaceful-ink on feel-peaceful          text  7.04   9.08  4.5  pass
feel-sleepy-ink on feel-sleepy              text  7.38   9.10  4.5  pass
feel-busy-ink on feel-busy                  text  7.03   8.98  4.5  pass
feel-meh-ink on feel-meh                    text  7.18   9.03  4.5  pass
feel-missing_you-ink on feel-missing_you    text  7.39   9.07  4.5  pass
feel-lonely-ink on feel-lonely              text  7.18   9.02  4.5  pass
feel-sad-ink on feel-sad                    text  7.11   9.02  4.5  pass
feel-stressed-ink on feel-stressed          text  6.91   9.02  4.5  pass
feel-anxious-ink on feel-anxious            text  7.26   9.06  4.5  pass
feel-grumpy-ink on feel-grumpy              text  7.30   9.07  4.5  pass
feel-sick-ink on feel-sick                  text  7.07   9.08  4.5  pass
primary-ink on bg                           ui    6.54  11.55  3.0  pass
primary-ink on header-bg                    ui    6.12  10.70  3.0  pass
primary-ink on surface                      ui    7.06  10.13  3.0  pass
primary-ink on surface-sunken               ui    6.21   9.05  3.0  pass
primary-ink on primary-soft                 ui    5.50   7.70  3.0  pass
border-strong on bg                         ui    4.09   5.61  3.0  pass
border-strong on surface                    ui    4.42   4.93  3.0  pass
border-strong on surface-sunken             ui    3.89   4.40  3.0  pass
border-strong on input-bg                   ui    4.42   6.00  3.0  pass
focus-ring on bg                            ui    4.21   8.81  3.0  pass
focus-ring on header-bg                     ui    3.94   8.16  3.0  pass
focus-ring on surface                       ui    4.54   7.73  3.0  pass
focus-ring on surface-raised                ui    4.54   6.80  3.0  pass
focus-ring on surface-sunken                ui    4.00   6.91  3.0  pass
accent-red on bg                            ui    3.89   5.74  3.0  pass
accent-red on bg-gradient-bottom            ui    3.89   5.74  3.0  pass
accent-red on surface                       ui    4.20   5.03  3.0  pass
accent-red on surface-raised                ui    4.20   4.43  3.0  pass
accent-red on surface-sunken                ui    3.70   4.50  3.0  pass
accent-red on bubble-theirs                 ui    4.20   4.43  3.0  pass
accent-red on rose-soft                     ui    3.59   4.54  3.0  pass
toggle-on on bg                             ui    3.54   5.41  3.0  pass
toggle-on on surface                        ui    3.82   4.74  3.0  pass
toggle-on on toggle-off                     ui    3.22   3.36  3.0  pass
toggle-knob on toggle-on                    ui    3.82   3.38  3.0  pass
mat-paper-line on bg                        ui    5.25   9.04  3.0  pass
mat-paper-line on surface                   ui    5.67   7.93  3.0  pass
mat-paper-line on surface-raised            ui    5.67   6.98  3.0  pass
mat-cream-line on bg                        ui    3.72   9.26  3.0  pass
mat-cream-line on surface                   ui    4.02   8.13  3.0  pass
mat-cream-line on surface-raised            ui    4.02   7.15  3.0  pass
mat-butter-line on bg                       ui    3.70   9.99  3.0  pass
mat-butter-line on surface                  ui    4.00   8.77  3.0  pass
mat-butter-line on surface-raised           ui    4.00   7.71  3.0  pass
mat-kraft-line on bg                        ui    4.03   8.39  3.0  pass
mat-kraft-line on surface                   ui    4.35   7.36  3.0  pass
mat-kraft-line on surface-raised            ui    4.35   6.48  3.0  pass
mat-ruby-line on bg                         ui    8.14   8.06  3.0  pass
mat-ruby-line on surface                    ui    8.80   7.07  3.0  pass
mat-ruby-line on surface-raised             ui    8.80   6.22  3.0  pass
mat-gold-line on bg                         ui    3.79   7.03  3.0  pass
mat-gold-line on surface                    ui    4.09   6.17  3.0  pass
mat-gold-line on surface-raised             ui    4.09   5.43  3.0  pass
mat-glass-line on bg                        ui    3.60   7.76  3.0  pass
mat-glass-line on surface                   ui    3.89   6.80  3.0  pass
mat-glass-line on surface-raised            ui    3.89   5.99  3.0  pass
mat-vinyl-line on bg                        ui    6.70   4.98  3.0  pass
mat-vinyl-line on surface                   ui    7.24   4.37  3.0  pass
mat-vinyl-line on surface-raised            ui    7.24   3.85  3.0  pass
mat-satin-line on bg                        ui    3.86   9.08  3.0  pass
mat-satin-line on surface                   ui    4.18   7.97  3.0  pass
mat-satin-line on surface-raised            ui    4.18   7.01  3.0  pass
mat-yarn-line on bg                         ui    3.75   7.96  3.0  pass
mat-yarn-line on surface                    ui    4.05   6.98  3.0  pass
mat-yarn-line on surface-raised             ui    4.05   6.14  3.0  pass
mat-paper-line on mat-paper                 ui    5.54   5.23  3.0  pass
mat-cream-line on mat-cream                 ui    3.65   5.61  3.0  pass
mat-butter-line on mat-butter               ui    3.55   5.46  3.0  pass
mat-kraft-line on mat-kraft                 ui    3.51   5.68  3.0  pass
feel-happy-ring on surface-raised           ui    6.92   6.00  3.0  pass
feel-happy-ring on surface                  ui    6.92   6.81  3.0  pass
feel-happy-ring on bg                       ui    6.41   7.77  3.0  pass
feel-happy-line on feel-happy-face          ui    6.80   6.80  3.0  pass
feel-loved-ring on surface-raised           ui    7.00   5.95  3.0  pass
feel-loved-ring on surface                  ui    7.00   6.76  3.0  pass
feel-loved-ring on bg                       ui    6.47   7.70  3.0  pass
feel-loved-line on feel-loved-face          ui    6.80   6.80  3.0  pass
feel-excited-ring on surface-raised         ui    6.74   6.30  3.0  pass
feel-excited-ring on surface                ui    6.74   7.16  3.0  pass
feel-excited-ring on bg                     ui    6.24   8.17  3.0  pass
feel-excited-line on feel-excited-face      ui    6.78   6.78  3.0  pass
feel-silly-ring on surface-raised           ui    6.88   6.04  3.0  pass
feel-silly-ring on surface                  ui    6.88   6.87  3.0  pass
feel-silly-ring on bg                       ui    6.37   7.83  3.0  pass
feel-silly-line on feel-silly-face          ui    6.77   6.77  3.0  pass
feel-cosy-ring on surface-raised            ui    6.66   6.23  3.0  pass
feel-cosy-ring on surface                   ui    6.66   7.08  3.0  pass
feel-cosy-ring on bg                        ui    6.16   8.07  3.0  pass
feel-cosy-line on feel-cosy-face            ui    6.63   6.63  3.0  pass
feel-peaceful-ring on surface-raised        ui    6.34   6.53  3.0  pass
feel-peaceful-ring on surface               ui    6.34   7.42  3.0  pass
feel-peaceful-ring on bg                    ui    5.87   8.45  3.0  pass
feel-peaceful-line on feel-peaceful-face    ui    6.56   6.56  3.0  pass
feel-sleepy-ring on surface-raised          ui    6.74   6.16  3.0  pass
feel-sleepy-ring on surface                 ui    6.74   7.00  3.0  pass
feel-sleepy-ring on bg                      ui    6.24   7.97  3.0  pass
feel-sleepy-line on feel-sleepy-face        ui    6.69   6.69  3.0  pass
feel-busy-ring on surface-raised            ui    6.35   6.55  3.0  pass
feel-busy-ring on surface                   ui    6.35   7.44  3.0  pass
feel-busy-ring on bg                        ui    5.87   8.48  3.0  pass
feel-busy-line on feel-busy-face            ui    6.54   6.54  3.0  pass
feel-meh-ring on surface-raised             ui    6.57   6.33  3.0  pass
feel-meh-ring on surface                    ui    6.57   7.19  3.0  pass
feel-meh-ring on bg                         ui    6.08   8.20  3.0  pass
feel-meh-line on feel-meh-face              ui    6.62   6.62  3.0  pass
feel-missing_you-ring on surface-raised     ui    6.80   6.06  3.0  pass
feel-missing_you-ring on surface            ui    6.80   6.89  3.0  pass
feel-missing_you-ring on bg                 ui    6.29   7.85  3.0  pass
feel-missing_you-line on feel-missing_you-faceui    6.75   6.75  3.0  pass
feel-lonely-ring on surface-raised          ui    6.54   6.35  3.0  pass
feel-lonely-ring on surface                 ui    6.54   7.22  3.0  pass
feel-lonely-ring on bg                      ui    6.06   8.23  3.0  pass
feel-lonely-line on feel-lonely-face        ui    6.61   6.61  3.0  pass
feel-sad-ring on surface-raised             ui    6.48   6.40  3.0  pass
feel-sad-ring on surface                    ui    6.48   7.27  3.0  pass
feel-sad-ring on bg                         ui    5.99   8.29  3.0  pass
feel-sad-line on feel-sad-face              ui    6.61   6.61  3.0  pass
feel-stressed-ring on surface-raised        ui    6.19   6.66  3.0  pass
feel-stressed-ring on surface               ui    6.19   7.56  3.0  pass
feel-stressed-ring on bg                    ui    5.73   8.62  3.0  pass
feel-stressed-line on feel-stressed-face    ui    6.49   6.49  3.0  pass
feel-anxious-ring on surface-raised         ui    6.66   6.22  3.0  pass
feel-anxious-ring on surface                ui    6.66   7.07  3.0  pass
feel-anxious-ring on bg                     ui    6.16   8.06  3.0  pass
feel-anxious-line on feel-anxious-face      ui    6.70   6.70  3.0  pass
feel-grumpy-ring on surface-raised          ui    6.80   6.12  3.0  pass
feel-grumpy-ring on surface                 ui    6.80   6.95  3.0  pass
feel-grumpy-ring on bg                      ui    6.30   7.92  3.0  pass
feel-grumpy-line on feel-grumpy-face        ui    6.73   6.73  3.0  pass
feel-sick-ring on surface-raised            ui    6.37   6.56  3.0  pass
feel-sick-ring on surface                   ui    6.37   7.45  3.0  pass
feel-sick-ring on bg                        ui    5.90   8.49  3.0  pass
feel-sick-line on feel-sick-face            ui    6.52   6.52  3.0  pass

lowest in light: toggle-on on toggle-off 3.22:1 (min 3)

lowest in dark: mat-ruby-ink on mat-ruby 4.64:1 (min 4.5)

mood tint: color-mix(in oklch, base, feeling P%) on 9 tokens, P/2 on 4, primary and primary-pressed tested at 0, P/2 and P
feeling               mode   P   lowest tinted pair at P                  max safe P
warm #f59a4a          light  14  toggle-on on bg 3.21                          pass  24%
warm #f59a4a          dark   14  text-faint on surface-sunken 4.96             pass  19%
cool #5b9cf0          light  14  toggle-on on bg 3.13                          pass  18%
cool #5b9cf0          dark   14  text-faint on surface-sunken 5.20             pass  22%
green #4cbf80         light  14  toggle-on on bg 3.17                          pass  20%
green #4cbf80         dark   14  text-faint on surface-sunken 5.10             pass  21%
happy #f28b99         light  14  toggle-on on bg 3.19                          pass  22%
happy #f28b99         dark   14  text-faint on surface-sunken 5.00             pass  19%
loved #f087b7         light  14  toggle-on on bg 3.20                          pass  22%
loved #f087b7         dark   14  text-faint on surface-sunken 4.99             pass  20%
excited #d6a700       light  14  toggle-on on bg 3.19                          pass  22%
excited #d6a700       dark   14  text-faint on surface-sunken 5.00             pass  20%
silly #fc8c4d         light  14  toggle-on on bg 3.19                          pass  22%
silly #fc8c4d         dark   14  text-faint on surface-sunken 5.01             pass  20%
cosy #d6a274          light  14  toggle-on on bg 3.21                          pass  23%
cosy #d6a274          dark   14  text-faint on surface-sunken 4.99             pass  19%
peaceful #8bbc94      light  14  toggle-on on bg 3.21                          pass  24%
peaceful #8bbc94      dark   14  text-faint on surface-sunken 5.01             pass  19%
sleepy #afa1ef        light  14  toggle-on on bg 3.20                          pass  23%
sleepy #afa1ef        dark   14  text-faint on surface-sunken 4.99             pass  19%
busy #61becc          light  14  toggle-on on bg 3.22                          pass  24%
busy #61becc          dark   14  text-faint on surface-sunken 5.00             pass  19%
meh #b9ac99           light  14  toggle-on on bg 3.22                          pass  24%
meh #b9ac99           dark   14  text-faint on surface-sunken 4.96             pass  19%
missing_you #d097d1   light  14  toggle-on on bg 3.20                          pass  23%
missing_you #d097d1   dark   14  text-faint on surface-sunken 5.00             pass  19%
lonely #9cafd0        light  14  toggle-on on bg 3.21                          pass  23%
lonely #9cafd0        dark   14  text-faint on surface-sunken 4.98             pass  19%
sad #66b5f8           light  14  toggle-on on bg 3.20                          pass  23%
sad #66b5f8           dark   14  text-faint on surface-sunken 5.00             pass  20%
stressed #5dc4a6      light  14  toggle-on on bg 3.20                          pass  23%
stressed #5dc4a6      dark   14  text-faint on surface-sunken 5.01             pass  19%
anxious #a2a7eb       light  14  toggle-on on bg 3.21                          pass  23%
anxious #a2a7eb       dark   14  text-faint on surface-sunken 5.01             pass  19%
grumpy #e39887        light  14  toggle-on on bg 3.22                          pass  23%
grumpy #e39887        dark   14  text-faint on surface-sunken 5.00             pass  19%
sick #99bc6c          light  14  toggle-on on bg 3.21                          pass  23%
sick #99bc6c          dark   14  text-faint on surface-sunken 5.01             pass  19%

all checks pass
```

## What I had to bend

- **Switches are a dusty orchid-lilac (`#9c72b6`), deeper than the logo's `#b08ade` outline.**
  - A switch must stay 3:1 against both the card and its own off track.
  - `#b08ade` is only 2.8:1 against white, so it can't.
  - `#9c72b6` is the lightest lilac that holds: 3.22:1 against the off track (still the lowest pair in light mode) and 3.82:1 against cards.
- **The badge is a soft rose chip with red numbers (5.42:1), not white on solid red.** White on the v5 red (`#e3385f`) is only 4.20:1, and a solid red pill is the loudest thing on a pink screen.
- **Filled pink buttons are 1.46:1 against the page.** WCAG doesn't require more, because the plum label (9.6:1) is what identifies the button.
- **Light paper materials sit close to white:** paper 1.02:1, cream 1.10:1, butter 1.13:1 and kraft 1.24:1 against a white card.
  - They separate by hue, by their own `mat-X-edge` hairline and by the rest shadow.
  - Nothing depends on a fill edge to be understood, and every ink and line passes.
- **Dark ruby is the lowest dark pair:** white ink on ruby (`mat-ruby-ink` on `mat-ruby`) is 4.64:1. Ruby only carries numerals and small marks (the 412 in the heart, the seal's heart), so this is enough. A brighter ruby would stop looking deep.
- **The light gold line (`#c56211`) is more orange than gold.** It has to hold 3:1 on the page even under the mood tint. The flame's gold core (`#f7ca75`) carries the gold.
- **Dark paper materials are a rosewood family, not cream and yellow.**
  - At the light-mode hues they went olive and khaki against the plum, and near-neutral greys still looked muddy.
  - So they sit at hues between plum and amber (oklch h 328 to 62, chroma .02 to .06), the same night as the surfaces.
  - Butter is the one to watch: a yellower or lighter honey turns khaki again, so it stays amber (h 60).
- **Dark `surface-sunken` is lighter than `surface`.** It is a well in name only. The v3 near-black (`#14090f`) read as a hole inside cards. Inputs keep that near-black through `input-bg`.
- **`bg-gradient-bottom` and `bg-blush` are kept but unused.** The flat page doesn't need them, and removing them would break anything already wired to them.
