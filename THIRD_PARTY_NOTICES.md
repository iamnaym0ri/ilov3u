# Third-party notices

ilov3u's own code, art and copy are the project's. These parts come from others, under the
licences below. npm dependencies carry their own licence files in `node_modules`. Every build
writes `licences.txt` into `dist/` and `dist-app/` (`scripts/build-licences.mjs`): this file, every
npm package in the web bundle and every Swift package in the iPhone app, each with its licence
text, the OFL, and where the MPL-2.0 source is. Credits ("art & credits") links to it. The production
ones (package-lock.json) are permissive (MIT, ISC, Apache-2.0, BSD, CC0, Unlicense, 0BSD), the OFL
fonts below, or MPL-2.0 used unmodified (`web-push` on the server, and the
`@capgo/capacitor-native-biometric` and `@capgo/capacitor-updater` plugins). None forbids
commercial use.

## Fonts (SIL Open Font License 1.1)

| Font | Where | Copyright |
|---|---|---|
| Allura | `public/fonts/allura-400.woff2` | Copyright 2010 The Allura Project Authors (https://github.com/googlefonts/allura) |
| Parisienne | `@fontsource/parisienne` (unmodified); the opening wordmark's outlines (`src/shared/opening/wordmark.js`) are drawn from it | Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Parisienne" |
| Gaegu | `@fontsource/gaegu` | Copyright 2018 The Gaegu Project Authors |
| DotGothic16 | `@fontsource/dotgothic16` | Copyright 2020 The DotGothic16 Project Authors (https://github.com/fontworks-fonts/DotGothic16/) |
| Jacquard 24 | `@fontsource/jacquard-24` | Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jacquard) |
| M PLUS Rounded 1c | `@fontsource/m-plus-rounded-1c` | Copyright 2016 The Rounded M+ Project Authors. |

The iPhone app's extensions bundle TTF copies of Allura, Gaegu and Parisienne, and of Cormorant,
each with its OFL text beside it. Parisienne has a Reserved Font Name, so every copy of it is the
unmodified upstream release, byte for byte, with the upstream `OFL.txt` beside it, also byte for
byte. Both come from the google/fonts repository at commit
`816c0221c70e4ceee577414378031924a2c802e9`
(`https://raw.githubusercontent.com/google/fonts/816c0221c70e4ceee577414378031924a2c802e9/ofl/parisienne/Parisienne-Regular.ttf`,
SHA-256 `bc9ee17f022e20bc700797e5f557d14bfa43af0c98d9e6c9c5c1ca4ec7aacd57`; `OFL.txt` beside it,
SHA-256 `1dd84b611f4bed7f9ff9089e76a96337b187e6f283a4ab33bcb987f844f2c4db`). They're fetched by
`scripts/make-ios-fonts.mjs` and checked by `scripts/test-fonts.mjs`. No modified or renamed
Parisienne ships. The Allura and Cormorant copies are renamed in the font's name table. Gaegu has no Reserved Font Name; some copies
are renamed anyway, to keep the extensions' fonts apart.

| Font file | Family name inside | From | Where |
|---|---|---|---|
| `FormalLetter-Allura-Regular.ttf` | FormalLetter Allura | Allura | `ios/App/NotificationContent/FormalLetter/Fonts/` |
| `FormalLetter-Cormorant-{Medium,MediumItalic,SemiBoldItalic}.ttf` | FormalLetter Cormorant | Cormorant, Copyright 2015 The Cormorant Project Authors (github.com/CatharsisFonts/Cormorant) | `ios/App/NotificationContent/FormalLetter/Fonts/` |
| `Gaegu-{Regular,Bold}.ttf`, `Parisienne-Regular.ttf` | Gaegu, Parisienne (unmodified upstream file) | Gaegu, Parisienne | `ios/App/NotificationContent/Letter/Fonts/` |
| `JarGaegu-Regular.ttf` | Gaegu | Gaegu | `ios/App/NotificationContent/Jar/` |
| `ConWidget-Gaegu-Bold.ttf` | ConWidget Gaegu | Gaegu | `ios/App/Widgets/Con/Fonts/` |
| `NotesWidget-Hand-{Regular,Bold}.ttf`, `NotesWidget-Parisienne-Regular.ttf` | NotesWidget Hand, Parisienne (unmodified upstream file) | Gaegu, Parisienne | `ios/App/Widgets/Notes/Fonts/` |
| `SignalsWidget-Gaegu-Bold.ttf`, `SignalsWidget-Parisienne-Regular.ttf` | Gaegu, Parisienne (unmodified upstream file, the same as the letter's) | Gaegu, Parisienne | `ios/App/Widgets/Signals/Fonts/` |

Each is licensed under the SIL Open Font License, Version 1.1 (the same text for all of them,
also in `public/fonts/OFL.txt`):

```
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

## Stickers: Fluent Emoji (MIT)

`public/stickers/fluent/*` are from Microsoft's Fluent Emoji (https://github.com/microsoft/fluentui-emoji).

```
MIT License

Copyright (c) Microsoft Corporation.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## GIFs: KLIPY

GIF search and GIFs in chat come from the KLIPY API with the app's own key, in KLIPY's direct mode
(the phone searches KLIPY and loads GIFs from KLIPY's media host), shown with the "Search KLIPY"
search box and "Powered by KLIPY" attribution KLIPY's API terms ask for. No ads are shown. No GIFs are
stored in this repository: the development fixture's GIFs are drawn by
scripts/fixtures/make-klipy-fixture.mjs.

## Code adapted from others

Each file keeps its notice at the top; full licence texts as noted.

| What | Source | Licence | Where |
|---|---|---|---|
| Crane flight's flight model | floppybird by Nebez Briefkani | Apache-2.0 (full text in `floppybird-LICENSE.txt` beside it) | `src/world/play/games/dexterity/crane-flight/logic.js` |
| Picture stitch's line solver | nonogram-solver by Thomas Rosenau | Apache-2.0 | `src/world/play/games/brain/picture-stitch/lineSolver.js` |
| Charm drop's falling-block rules | javascript-tetris by Jake Gordon and contributors | MIT | `src/world/play/games/pastime/charm-drop/engine.js` |
| Charm ladder's sliding rules | 2048 by Gabriele Cirulli | MIT | `src/world/play/games/pastime/charm-merge/engine.js` |
| Mochi tower's stacking rules | tower_game by iamkun, © 2018 BMQB, Inc | MIT | `src/world/play/games/dexterity/mochi-tower/logic.js` |
| Herb patch's board rules | match-three-js by Playtester's Kitchen | MIT | `src/world/play/games/pastime/herb-match/engine.js` |
| Game sounds | ZzFX by Frank Force | MIT | `src/world/play/games/dexterity/_kit/zzfx.js` |
| Oklab conversion | Björn Ottosson | public domain | `src/world/play/games/brain/shy-shade/colour.js` |

## Libraries the app ships

Used as published (npm), with their licence files in `node_modules`.

| Library | Author | Licence | Used for |
|---|---|---|---|
| PhotoSwipe 5 | Dmytro Semenov | MIT | the photo viewer (chat, memories) |
| perfect-freehand | Steve Ruiz | MIT | pen strokes in doodles and the sketchbook |
| @capgo/capacitor-native-biometric | Capgo (Martin Donadieu) | MPL-2.0, unmodified; source at https://github.com/Cap-go/capacitor-native-biometric | Face ID unlock in the iPhone app |
| @capgo/capacitor-updater | Capgo (Martin Donadieu) | MPL-2.0, unmodified; source at https://github.com/Cap-go/capacitor-updater | the signed web-bundle updates in the iPhone app (manual mode, no Capgo cloud) |
| Capacitor and its plugins (`@capacitor/*`, `@capawesome/*`, `capacitor-widget-bridge`) | Ionic, Capawesome, contributors | MIT | the iPhone app's shell (ios/) |
| react-parallax-tilt | Marko Kosir | MIT | the tilt on the shrine's profile card (`src/shrine/`, phase 5) |
| simple-icons | Simple Icons contributors | CC0-1.0 (the package); each logo stays its owner's trademark | the TikTok, Instagram and Discord logos on the shrine (`src/shrine/`, phase 5) |

The simple-icons logos are trademarks of TikTok, Meta (Instagram) and Discord. Simple Icons' disclaimer
asks users to get the right permissions and follow each brand's guidelines (Discord and Instagram
publish theirs). ilov3u meets that by using a logo only as a link to the user's own profile on that
service (or, for Discord, a button that copies the user's own username), never as decoration or
to suggest endorsement. The song card names the music service in words instead, because it links
to a song, not to a profile. `scripts/test-shrine.mjs` holds the code to that.

## The Rust core (`core/`, shipped as `Ilov3uCore.framework`)

Crates from crates.io, unmodified, pinned by `core/Cargo.lock` and checked by `cargo deny check`
(`core/deny.toml`). `licences.txt` lists every crate the framework ships with its licence files
(from `core/licences.json`, written by `core/scripts/rust-licences.mjs`).

| Library | Author | Licence | Used for |
|---|---|---|---|
| OpenMLS 0.9.2 (`openmls`, `openmls_rust_crypto`, `openmls_basic_credential`, `openmls_traits`, `openmls_memory_storage` 0.6.0) | OpenMLS Authors | MIT | MLS 1.0 (RFC 9420): the space's group, suite 0x0001 |
| RustCrypto (`aes-gcm`, `hkdf`, `hmac`, `sha2`, `zeroize` and the crates under them) | RustCrypto Developers | MIT OR Apache-2.0 | AES-256-GCM, HKDF-SHA256 and SHA-256/512 for items, media, backups, the vault and the codes; OpenMLS's primitives |
| dalek-cryptography (`ed25519-dalek`, `curve25519-dalek`, `x25519-dalek`, `subtle`) | Isis Lovecruft, Henry de Valence, Tony Arcieri, Michael Rosenberg and contributors | BSD-3-Clause | Ed25519 account keys and device certificates; X25519 in MLS; constant-time comparisons |
| uniffi 0.33.0 (`uniffi`, `uniffi_core`, `uniffi_pipeline`) | Mozilla | MPL-2.0, unmodified; source at https://github.com/mozilla/uniffi-rs | the Swift bindings (`ios/Core/Sources/Ilov3uKit/Ilov3uKit.swift` is generated by it) |
| hpke-rs 0.7.0 (`hpke-rs`, `hpke-rs-crypto`, `hpke-rs-rust-crypto`) | Franziskus Kiefer (Cryspen) | MPL-2.0, unmodified; source at https://github.com/cryspen/hpke-rs | HPKE (RFC 9180) inside OpenMLS |
| libcrux (`libcrux-sha3` and its helpers), hax-lib | Cryspen, hax Authors | Apache-2.0 | used by OpenMLS's provider |
| SQLite 3, compiled into the framework by `libsqlite3-sys` 0.40.0 (`bundled`) | D. Richard Hipp and the SQLite developers | public domain (no licence) | the on-device store (`ilov3u-store`) |
| rusqlite 0.43.0 and `libsqlite3-sys` 0.40.0 | The rusqlite developers | MIT | Rust access to SQLite |
| `hashlink` 0.12.2, `fallible-iterator` and `fallible-streaming-iterator` (Steven Fackler), `foldhash` (Orson Peters), `smallvec` (The Servo Project Developers) | as listed | MIT OR Apache-2.0; foldhash Zlib | used by rusqlite |

Used only to build and test, not shipped: the MLS interoperability test vectors (the IETF MLS
working group's mlswg/mls-implementations, fetched at test time from the commit pinned in
`core/vectors/mls-interop.json` and never committed; no licence file upstream), uniffi's bindings
generator (`core/crates/uniffi-bindgen`,
MPL-2.0, with `target-lexicon`, Apache-2.0 WITH LLVM-exception), rustup and cargo-deny.

## The iPhone app's sounds, haptics and images

The notification and widget sounds (`ios/App/App/Sounds/*.caf`), the Signals haptic pattern
(`*.ahap`), the placeholder app icons, the splash and the notification card images are made by
this repository's own scripts (`npm run ios:assets`: `scripts/make-ios-assets.mjs`,
`ios/scripts/make-sounds.py`, `ios/scripts/make-ahap.py`), from code, with no samples or outside
art. The project is made with the Capacitor iOS template (MIT). The `xcodeproj` Ruby gem (MIT)
runs `ios/scripts/targets.rb` at development time; it is not shipped.

## Word lists

| List | Licence | Where |
|---|---|---|
| ENABLE2K | public domain | `shared/duo/_words/enable.js`, `lexicon.js`, `src/world/play/games/brain/secret-word/dictionary.js` |
| SCOWL / ESDB, © Kevin Atkinson | permissive (full notice in the file) | `shared/duo/_words/common.js` |
| List of Dirty, Naughty, Obscene, and Otherwise Bad Words (LDNOOBW), English | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); filtered to single words of 3–12 letters, plus additions, rot13-encoded | `shared/duo/_words/blocked.js` |
