// The plus paywall's and welcome's pictures (lists/83): the intro design's prototype scenes
// (ilov3u-intro-v1.zip, prototype/js/scenes.js) as a module, unchanged but for the logo's addresses,
// which are the real artwork in brand/logo. Every string here is our own drawing, never user text.
// Loaded only behind PLUS_ON (PlusHost.jsx).
import MARK_URL from "../../../brand/logo/svg/mark.svg?url";
import WORDMARK_URL from "../../../brand/logo/svg/wordmark.svg?url";
import WORDMARK_INK_URL from "../../../brand/logo/svg/wordmark-ink.svg?url";
/* ilov3u intro: illustrations (inline SVG line art + small HTML).
   Line style (CUTE-AND-CLEAN): 24-unit glyphs in primary-ink, round caps, non-scaling stroke.
   Colour (theme v4 + design/intro/COLOUR-NOTES.md): every container is neutral; colour comes only
   from real objects drawn in their material (mat-*): cream letter, ruby seal and hearts, butter notes,
   paper polaroid / plane / controller / stickers, glass jar, satin washi and ribbon, yarn crochet,
   vinyl record, gold flame. The only free colour is the chat look a person picks (look-*).
   No emoji, no bitmaps except the app's own favicon (assets/favicon.svg) as the notification icon.

   Shared elements: <div class="share" data-share="k"> marks the object that travels from
   page k to page k+1 (k = 0..4). The controller hides both ends while a clone flies between them.
     0  page 1 heart (in the notification)  ->  page 2 wax seal
     1  page 2 letter                       ->  page 3 letter bubble (same cream paper)
     2  page 3 chat photo (mochi)           ->  page 4 the shrine's framed portrait
     3  page 4 the portrait                 ->  page 5 mochi's round photo
     4  page 5 ruby heart (412 days)        ->  the logo's <3 on the plan
   Welcome to plus (6..12): the opening's <3 -> the first slide's big picture; then each slide's big picture morphs into
     the next one's in place (the slides pass under it); the last one tucks into the summary card's list.
   A share's look must not depend on its page (no page-scoped selectors), so the clone matches.
   Port: each SCENES.x() becomes an illustration component; class names match keyframes.css. */


  const HEART = 'M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.3 4.4 6.7-1.7 4.7-9.2 9.3-9.2 9.3z';
  const SEAL = 'M18 1.5a5.4 5.4 0 0 1 9.8 3.6 5.4 5.4 0 0 1 5.2 9 5.4 5.4 0 0 1-1.8 10.3 5.4 5.4 0 0 1-8 6.7 5.4 5.4 0 0 1-10.4 0 5.4 5.4 0 0 1-8-6.7A5.4 5.4 0 0 1 3 14.1a5.4 5.4 0 0 1 5.2-9A5.4 5.4 0 0 1 18 1.5z';

  const G = {
    heart: `<path d="${HEART}"/>`,
    think: `<g transform="translate(-.6 1.6) scale(.88)"><path d="${HEART}"/></g><path d="M19.6 2.2v3.6M17.8 4h3.6"/>`,
    hug: '<path d="M12 11.6s-2.9-1.8-3.5-3.6c-.5-1.3.4-2.6 1.7-2.6.8 0 1.4.4 1.8 1 .4-.6 1-1 1.8-1 1.3 0 2.2 1.3 1.7 2.6-.6 1.8-3.5 3.6-3.5 3.6z"/><path d="M3.8 10.2c-.9 5.2 3 9.6 8.2 9.6s9.1-4.4 8.2-9.6"/><path d="M3.8 10.2c1.6-.6 3.2.2 3.8 1.9M20.2 10.2c-1.6-.6-3.2.2-3.8 1.9"/>',
    kiss: '<path d="M3 11.6c2.1-2.9 4.4-4.3 6.2-3.5.9.4 1.8 1 2.8 1s1.9-.6 2.8-1c1.8-.8 4.1.6 6.2 3.5-2.3 3.9-5.3 6-9 6s-6.7-2.1-9-6z"/><path d="M3 11.6c3 .9 6 1.4 9 1.4s6-.5 9-1.4"/>',
    miss: `<g transform="translate(5 1.4) scale(.8)"><path d="${HEART}"/></g><path d="M1.6 9.6h2.6M1 13h3.2M1.8 16.4h2.4"/>`,
    moon: '<path d="M19.6 14.6A7.9 7.9 0 0 1 9.4 4.4a7.9 7.9 0 1 0 10.2 10.2z"/><path d="M17.2 3.4v3M15.7 4.9h3"/>',
    bowl: '<path d="M3.5 12.5h17c0 4.4-3.8 7.2-8.5 7.2s-8.5-2.8-8.5-7.2z"/><path d="M9.2 9.6c-1-1 .9-1.9 0-3M12.8 9.6c-1-1 .9-1.9 0-3"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    envelope: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7l7.5 5.5L19.5 7"/>',
    chat: '<path d="M12 4.5c4.7 0 8.5 3 8.5 6.8S16.7 18 12 18c-1 0-2-.1-2.9-.4L5 19.5l1.2-3.4C4.5 14.9 3.5 13.2 3.5 11.3 3.5 7.5 7.3 4.5 12 4.5z"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.6-1-2.7 0-1 .8-1.6 1.8-1.6h2.1c2.2 0 3.8-1.6 3.8-4C20.5 6.6 16.7 3.5 12 3.5z"/><circle cx="7.8" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="14.8" cy="7.6" r="1"/>',
    frame: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M7 15.5l3.2-3.6 2.4 2.4 1.8-1.8 2.6 3"/><circle cx="9.3" cy="8.4" r="1.4"/>',
    cloud: '<path d="M7.2 18.5a4.2 4.2 0 0 1-.6-8.4 5.6 5.6 0 0 1 10.9 1.2 3.6 3.6 0 0 1-.3 7.2z"/>',
    pin: '<path d="M9 3.5h6M10 3.5v5.2L7 12.5h10l-3-3.8V3.5M12 12.5v8"/>',
    flame: '<path d="M12 20.5c-3.6 0-6-2.4-6-5.6 0-3.4 2.6-5 3.4-8.4 1.9 1.1 3 2.8 3.1 4.6.9-.8 1.5-1.9 1.6-3.3 2.3 1.7 3.9 4.2 3.9 7.1 0 3.2-2.4 5.6-6 5.6z"/><path d="M12 20.5c-1.5 0-2.4-1-2.4-2.3 0-1.4 1.2-2.2 2.4-3.6 1.2 1.4 2.4 2.2 2.4 3.6 0 1.3-.9 2.3-2.4 2.3z"/>',
    game: '<path d="M7.5 7.5h9a4.5 4.5 0 0 1 4.3 3.2l1 3.6a2.6 2.6 0 0 1-4.4 2.4L15.7 15H8.3l-1.7 1.7a2.6 2.6 0 0 1-4.4-2.4l1-3.6a4.5 4.5 0 0 1 4.3-3.2z"/><path d="M8 10v3M6.5 11.5h3"/><path d="M15.8 10.4h.01M17.6 12.4h.01"/>',
    plane: '<path d="M21 3.5 3 10.8l7.2 2.6 2.6 7.2z"/><path d="M10.2 13.4 21 3.5"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    chevL: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    arrowR: '<path d="M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5"/>',
    reply: '<path d="M9.5 7.5 4.5 12l5 4.5"/><path d="M4.5 12h9a6 6 0 0 1 6 6v.5"/>',
    widget: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="3.5" y="13" width="17" height="7.5" rx="2"/>',
    spark: '<path d="M12 3c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7z"/>',
    eyeOnce: '<circle cx="12" cy="12" r="8.5"/><path d="M10.6 9.2l1.9-1.4v8.4"/>',
    jar: '<path d="M8.5 3.5h7M9.5 3.5v2.6C7 7.3 5.5 9.4 5.5 12.3v5.2a3 3 0 0 0 3 3h7a3 3 0 0 0 3-3v-5.2c0-2.9-1.5-5-4-6.2V3.5"/><path d="M12 17.2s-2.4-1.5-2.4-3c0-.8.6-1.4 1.3-1.4.5 0 .8.2 1.1.6.3-.4.6-.6 1.1-.6.7 0 1.3.6 1.3 1.4 0 1.5-2.4 3-2.4 3z"/>',
    music: '<path d="M9 18V6.5l10-2V16"/><circle cx="6.8" cy="18" r="2.3"/><circle cx="16.8" cy="16" r="2.3"/>',
    home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5"/><path d="M12 17.6s-2.9-1.8-2.9-3.7c0-1 .7-1.7 1.6-1.7.6 0 1 .3 1.3.8.3-.5.7-.8 1.3-.8.9 0 1.6.7 1.6 1.7 0 1.9-2.9 3.7-2.9 3.7z"/>',
    candle: '<path d="M9 10.5h6v9.6a1.4 1.4 0 0 1-1.4 1.4h-3.2A1.4 1.4 0 0 1 9 20.1z"/><path d="M12 10.5V8.8"/><path d="M12 2.6c1.7 1.8 2.3 3 2.3 4a2.3 2.3 0 0 1-4.6 0c0-1 .6-2.2 2.3-4z"/>',
    cup: '<path d="M4.5 9.5h12v4.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M16.5 11h1.2a2.3 2.3 0 0 1 0 4.6h-1.6"/><path d="M8.6 6.6c-.7-.8.7-1.5 0-2.4M12.4 6.6c-.7-.8.7-1.5 0-2.4"/>',
  };

  const ic = (name, cls = '') => `<svg class="ill ${cls}" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${G[name]}</svg>`;
  /* a heart drawn as a thing: ruby, with the soft highlight (like the logo's glossy 3) */
  const heart = (cls = '', style = '') => `<svg class="hrt ${cls}" ${style ? `style="${style}"` : ''} viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/><path class="gl" d="M8.9 7.2c-1.6-.4-3.1.6-3.4 2.3"/></svg>`;
  /* a wax seal: ruby wax, a pressed ring, a small mat-ruby-ink heart */
  const seal = (cls = '') => `<svg class="seal ${cls}" viewBox="-1 -1 38 37" aria-hidden="true"><path class="wax" d="${SEAL}"/><circle class="rim" cx="18" cy="17.2" r="9.6"/><path class="wh" transform="translate(12.4 11.9) scale(.48)" d="${HEART}"/></svg>`;
  const photo = (cls = '', id = 'lake') => `<div class="ph ${cls}"><svg viewBox="0 0 ${id === 'mochi' ? '150 180' : '190 150'}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#photo-${id}"/></svg></div>`;
  const share = (k, cls, inner, rot) => `<div class="share ${cls}" data-share="${k}"${rot ? ` data-rot="${rot}"` : ''}>${inner}</div>`;
  const avatar = (who, cls = '') => `<span class="avatar ${cls}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#av-${who}"/></svg></span>`;
  const small = (svg, px) => svg.replace('width="24" height="24"', `width="${px}" height="${px}"`);
  const lockScreen = (date) => `<div class="ls-lock">${small(ic('lock'), 12)}</div><div class="ls-date">${date}</div><div class="ls-time num">9:41</div>`;
  /* a paper scallop sticker (mat-paper, mat-paper-edge hairline, a stitched ring) */
  const scallop = (n, R, bump = 0.62) => {
    const pt = (i) => { const t = (i / n) * Math.PI * 2 - Math.PI / 2; return [50 + R * Math.cos(t), 50 + R * Math.sin(t)].map((v) => v.toFixed(2)).join(' '); };
    const r = (2 * R * Math.sin(Math.PI / n) * bump).toFixed(2);
    let d = `M${pt(0)}`;
    for (let i = 1; i <= n; i++) d += `A${r} ${r} 0 0 1 ${pt(i)}`;
    return d + 'Z';
  };
  const SCALLOP = scallop(15, 44);
  const sticker = (cls, inner) => `<div class="sticker ${cls}"><svg class="scallop" viewBox="0 0 100 100" aria-hidden="true"><path class="sp" d="${SCALLOP}"/><circle class="st" cx="50" cy="50" r="36.5"/></svg><div class="in">${inner}</div></div>`;
  /* the gold-foil sparkle (only once per screen) */
  const foil = (cls = '') => `<svg class="foil ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c.7 4.6 2.8 6.7 7.4 7.4-4.6.7-6.7 2.8-7.4 7.4-.7-4.6-2.8-6.7-7.4-7.4 4.6-.7 6.7-2.8 7.4-7.4z"/></svg>`;
  /* a push pin / map pin with a ruby head */
  const rubyPin = (cls = '') => `<svg class="rpin ${cls}" viewBox="0 0 16 22" aria-hidden="true"><path class="nd" d="M8 10.5v10"/><circle class="hd" cx="8" cy="6.5" r="5.5"/><circle class="gl2" cx="6.2" cy="4.8" r="1.4"/></svg>`;

  /* ---------- 1 · signals: widget tap -> the heart flies -> lands in their notification -> answer in place ---------- */
  function signals() {
    const apps = (row, logo) => `<div class="s1-apps ${row}">${[0, 1, 2, 3].map((n) => `<i${n === logo ? ' class="logo"' : ''}></i>`).join('')}</div>`;
    const minis = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => heart('mini', `--a:${a}deg`)).join('');
    return `
    <div class="mini-phone s1-home">
      <div class="mp-status num">9:41</div>
      ${apps('r1', -1)}
      ${apps('r2', 2)}
      <div class="s1-widget">
        <div class="w-top">${avatar('mochi')}<b>mochi</b><span class="w-hint"><em class="a">tap to send</em><em class="b">sent</em></span></div>
        <div class="w-btns">
          <span class="sig love">${heart()}</span>
          <span class="sig">${ic('hug')}</span>
          <span class="sig">${ic('moon')}</span>
          <span class="sig">${ic('bowl')}</span>
        </div>
      </div>
      ${apps('r3', -1)}
      <div class="s1-dock"><i></i><i></i><i></i><i></i></div>
      <span class="touch s1-tap"></span>
    </div>
    <div class="mini-phone s1-lock">
      ${lockScreen('saturday 12 december')}
      <div class="s1-dim"></div>
      <div class="s1-notif">
        <div class="n-head"><i class="app-ic"></i>ilov3u<span class="t">now</span></div>
        <div class="n-body"><span class="sig">${share(0, 's1-nh', heart())}</span><span>bun is thinking of you</span></div>
      </div>
      <div class="s1-actions">
        <div>send it back ${ic('think')}</div>
        <div>send a hug ${ic('hug')}</div>
      </div>
      <div class="s1-burst"><span class="ring"></span>${minis}<span class="big">${heart()}</span></div>
      <span class="touch s1-press"></span>
    </div>
    <div class="s1-fly"><div class="fy">${heart()}</div></div>
    <p class="cap s1-cap-a">your widget</p>
    <p class="cap s1-cap-b">mochi’s lock screen</p>`;
  }

  /* ---------- 2 · a sealed letter unfolds on the lock screen ---------- */
  function letter() {
    return `
      <div class="letter">
        <div class="lt-top"><p>you hum when<br>you cook.</p></div>
        <div class="lt-fold"><div class="face front"><p>please never stop.</p><span class="sig">mochi ${heart('xs')}</span></div><div class="face back"></div></div>
        ${share(0, 'lt-seal', seal())}
      </div>`;
  }
  function notes() {
    const jar = `
      <svg class="jar-art" viewBox="0 0 32 32" aria-hidden="true">
        <path class="gb" d="M12.4 7.6C9.4 9.1 7.6 11.8 7.6 15.4v7.3a4 4 0 0 0 4 4h8.8a4 4 0 0 0 4-4v-7.3c0-3.6-1.8-6.3-4.8-7.8z"/>
        <rect class="nt" x="10.6" y="18.2" width="6" height="4.8" rx="1" transform="rotate(-14 13.6 20.6)"/>
        <rect class="nt" x="15.6" y="20" width="6" height="4.8" rx="1" transform="rotate(10 18.6 22.4)"/>
        <rect class="nt" x="12.8" y="13.4" width="6" height="4.8" rx="1" transform="rotate(6 15.8 15.8)"/>
        <path class="gl" d="M12.4 7.6C9.4 9.1 7.6 11.8 7.6 15.4v7.3a4 4 0 0 0 4 4h8.8a4 4 0 0 0 4-4v-7.3c0-3.6-1.8-6.3-4.8-7.8"/>
        <path class="lid" d="M9.4 7.8C9.1 5 11.9 4.2 16 4.2S22.9 5 22.6 7.8Z"/><path class="lidg" d="M16 4C14.3 2.9 13.9 1.9 14.3 1.2 14.7.5 15.7.7 16 1.4 16.3.7 17.3.5 17.7 1.2 18.1 1.9 17.7 2.9 16 4Z"/>
      </svg>`;
    return `
    <div class="mini-phone s2-phone">
      ${lockScreen('saturday 12 december')}
      <div class="s2-card">
        <div class="s2-head"><i class="app-ic"></i>a letter from mochi<span>now</span></div>
        ${share(1, 's2-letter', letter())}
        <div class="s2-reply"><span>reply to mochi</span><i>${small(ic('arrowR'), 15)}</i></div>
      </div>
    </div>
    ${sticker('s2-jar', `${jar}<b>one a day</b>`)}`;
  }

  /* ---------- 3 · private chat: neutral, then the colour they pick ---------- */
  function chat() {
    const bars = [6, 11, 16, 9, 14, 18, 12, 7, 13, 17, 10, 6, 9, 14, 8].map((h, n) => `<i style="height:${h}px;--n:${n}"></i>`).join('');
    const dots = [0, 1, 2].map(() => heart('tiny')).join('');
    const lb = `<div class="lb">${seal('mini')}<span><b>a letter from mochi</b><small>opened · kept forever</small></span></div>`;
    const txt = 'i’m keeping this one forever';
    return `
    <div class="s3-chat">
      <div class="s3-head">${avatar('mochi')}<div><b>mochi</b><span class="on">online</span></div><span class="e2e">${ic('lock')}encrypted</span></div>
      <div class="s3-body">
        ${share(1, 's3-lb', lb)}
        <p class="bub mine b1"><span class="skin a"></span><span class="skin b"></span><span class="tx a">${txt}</span><span class="tx b">${txt}</span></p>
        <p class="bub theirs voice"><span class="play"><svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg></span><span class="wave">${bars}</span><small class="num">0:07</small></p>
        <div class="bub photo">${share(2, 's3-photo', photo('r10', 'mochi'))}</div>
        <div class="typing">${dots}</div>
      </div>
      <div class="s3-look">
        <span class="lbl">chat look</span>
        <div class="sw-row"><span class="sw blush"></span><span class="sw lilac"></span><span class="sw apricot"></span><span class="sw sky"></span><span class="sw mint"></span><span class="sw-ring"></span></div>
      </div>
    </div>`;
  }

  /* ---------- 4 · the shrine: a shrine to your person, made by you (and theirs to you) ---------- */
  const FLAME_O = 'M10 1.6c3.4 3.6 4.8 6.2 4.8 8.6a4.8 4.8 0 0 1-9.6 0c0-2.4 1.4-5 4.8-8.6z';
  const FLAME_I = 'M10 6.6c1.5 1.7 2.1 2.9 2.1 3.9a2.1 2.1 0 0 1-4.2 0c0-1 .6-2.2 2.1-3.9z';
  const candle = (cls, h) => `<span class="candle ${cls}" style="--h:${h}px"><span class="glow"></span><svg class="fl" viewBox="0 0 20 16" aria-hidden="true"><path class="fo" d="${FLAME_O}"/><path class="fi" d="${FLAME_I}"/></svg><span class="wick"></span><span class="wax"></span></span>`;
  function shrine() {
    return `
    <div class="s4-screen">
      <div class="s4-name"><span class="nm"><span class="nmi">mochi</span></span></div>
      <span class="s4-halo"></span>
      <div class="s4-frame">${share(3, 's4-out', share(2, 's4-photo', photo('r2', 'mochi')))}</div>
      <p class="s4-cap">my favourite person</p>
      <div class="pin s4-reasons">${rubyPin('pp')}<b>reasons i love you</b><ol><li>your laugh</li><li>sunday pancakes</li><li>you hum when you cook</li></ol></div>
      <div class="pin s4-favs">${rubyPin('pp')}<b>their favourites</b><ul><li>matcha</li><li>rainy days</li><li><span class="vinyl xs"><i></i></span>sunday tea</li></ul></div>
      <div class="s4-ledge">${candle('c1', 22)}${candle('c2 lit', 28)}${candle('c3', 18)}<span class="shelf"></span></div>
      <span class="s4-light">${ic('candle')}light a candle</span>
      <span class="touch s4-press"></span>
    </div>
    <div class="s4-notif"><i class="app-ic"></i><div><b>bun lit a candle for you</b><small>on mochi’s phone · now</small></div>${small(ic('candle'), 16)}</div>`;
  }

  /* ---------- 5 · us: your person at a glance ---------- */
  function us() {
    const dheart = `<div class="dheart">${heart()}<b class="n412 num">412</b></div>`;
    return `
    <div class="s5-photo"><svg class="yarn" viewBox="0 0 100 100" aria-hidden="true"><path class="yo" d="${scallop(26, 46.5, 0.7)}"/><circle class="ys" cx="50" cy="50" r="42"/></svg>${share(3, 's5-ph', photo('round', 'mochi'))}</div>
    <div class="s5-name"><b>mochi</b><span>your person</span></div>
    <div class="s5-chips">
      <span class="chip sm c1">${ic('cup')}feeling cosy</span>
      <span class="chip sm c2">battery <span class="bat"><i></i><i></i><i></i><i class="off"></i><i class="off"></i></span></span>
    </div>
    <div class="s5-grid">
      <div class="tile t-days"><span class="tbg"></span>${share(4, 's5-days', dheart)}<div class="tx"><b>days</b><small>together</small></div></div>
      <div class="tile t-streak"><span class="tbg"></span>
        <span class="streak"><svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><path class="fo" d="M12 21.5c-3.9 0-6.5-2.6-6.5-6 0-3.7 2.8-5.4 3.7-9.1 2 1.2 3.2 3 3.3 5 1-.9 1.6-2 1.7-3.6 2.5 1.8 4.3 4.5 4.3 7.7 0 3.4-2.6 6-6.5 6z"/><path class="fi" d="M12 21.5c-1.7 0-2.7-1.1-2.7-2.6 0-1.6 1.3-2.5 2.7-4.1 1.4 1.6 2.7 2.5 2.7 4.1 0 1.5-1 2.6-2.7 2.6z"/></svg><b class="num">3</b></span>
        <div class="tx"><b>weeks</b><small>streak</small></div></div>
      <div class="tile t-dist"><span class="tbg"></span>
        <div class="path">
          <svg class="track-line" viewBox="0 0 148 32" preserveAspectRatio="none" aria-hidden="true"><path d="M16 24 Q74 -6 132 24" fill="none" stroke-width="1.6" stroke-dasharray="1.5 4.5" stroke-linecap="round"/></svg>
          ${rubyPin('mp a')}${rubyPin('mp b')}
          <span class="plane"><span class="plane-y"><svg class="pplane" viewBox="0 0 24 24" aria-hidden="true"><path class="pf" d="M21 3.5 3 10.8l7.2 2.6 2.6 7.2z"/><path class="pl" d="M21 3.5 3 10.8l7.2 2.6 2.6 7.2zM10.2 13.4 21 3.5"/></svg></span></span>
        </div>
        <b class="num">1,284 km <small>apart</small></b>
      </div>
      <div class="tile t-play"><span class="tbg"></span>
        <svg class="pad" viewBox="0 0 32 24" aria-hidden="true"><path class="pf" d="M9.5 4.5h13a6 6 0 0 1 5.8 4.4l1.3 5a3.6 3.6 0 0 1-6 3.4L21.3 15h-10.6l-2.3 2.3a3.6 3.6 0 0 1-6-3.4l1.3-5a6 6 0 0 1 5.8-4.4z"/><path class="pl" d="M9.5 4.5h13a6 6 0 0 1 5.8 4.4l1.3 5a3.6 3.6 0 0 1-6 3.4L21.3 15h-10.6l-2.3 2.3a3.6 3.6 0 0 1-6-3.4l1.3-5a6 6 0 0 1 5.8-4.4zM10 8v4.4M7.8 10.2h4.4"/><circle class="bt" cx="21.4" cy="8.9" r="1.3"/><circle class="bt" cx="24.2" cy="11.6" r="1.3"/></svg>
        <div class="tx"><b>play</b><small>every game free</small></div></div>
    </div>`;
  }

  /* ---------- the logo (the real artwork from brand/logo, never redrawn) ---------- */
  const MARK = MARK_URL;
  const mark = (cls = '') => `<img class="mk ${cls}" src="${MARK}" alt="" draggable="false">`;
  // the real wordmark: deep-grape letters on the pale light page (the README's pick for pale grounds), white letters with the
  // lilac outline in dark. "plus" is set in the same ink beside it.
  const WORDMARK = { light: WORDMARK_INK_URL, dark: WORDMARK_URL };
  const wordmark = (cls = '') => `<span class="wmk ${cls}"><span class="wmi"><img class="wm-l" src="${WORDMARK.light}" alt="" draggable="false"><img class="wm-d" src="${WORDMARK.dark}" alt="" draggable="false"></span></span>`;
  /* a shine that sweeps across the <3 only: a mask made from the mark's own two strokes (same geometry as mark.svg) */
  const markShine = (id) => `<svg class="mk-shine" viewBox="0 0 1024 1024" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><g transform="translate(512 508) rotate(-5) scale(1.08) translate(-512 -512)" fill="none" stroke="#fff" stroke-width="116" stroke-linecap="round" stroke-linejoin="round"><path d="M 406.9 352 L 230.9 512 L 406.9 672"/><path d="M 592.19 356.08 A 100 100 0 1 1 644.19 507.11 L 638.63 517.78 A 118 118 0 1 1 572.9 689"/></g></mask><linearGradient id="${id}-g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g mask="url(#${id})"><g transform="rotate(22 512 512)"><rect class="sh" x="-460" y="-300" width="240" height="1600" style="fill:url(#${id}-g)"/></g></g></svg>`;   // a soft band of light (it fades in and out across its width), not a hard stripe
  /* "ilov3u plus": ONE lockup for the plan and the welcome's payoff. [ilov3u][<3] plus. The <3 slot takes a share (the
     page-5 heart lands in it on the plan; on the welcome the big <3 shrinks into it). "plus" has a slow light sweep:
     .ps is a skewed window that slides across while its copy of the word (.psi) slides back, so the word never moves. */
  const lockup = (cls, markInner, hidden) => `<div class="lockup ${cls}" ${hidden ? 'aria-hidden="true"' : 'role="img" aria-label="ilov3u plus"'}>${wordmark()}<div class="lk-mk">${markInner}</div><span class="plus"><span class="pt">plus</span><span class="ps" aria-hidden="true"><span class="psi">plus</span></span>${foil('pf')}${foil('tw tw1')}${foil('tw tw2')}</span></div>`;

  /* ---------- living signal glyphs (paywall row, welcome slide 1): one line weight, ruby for real hearts ---------- */
  const SIG = {
    kiss: (cls = '') => `<svg class="ill sg sg-kiss ${cls}" viewBox="0 0 24 24" aria-hidden="true"><g class="lips">${G.kiss}</g><g class="kh"><path class="ruby" transform="translate(15.6 .6) scale(.36)" d="${HEART}"/></g></svg>`,
    ily: (cls = '') => `<svg class="sg sg-ily ${cls}" viewBox="0 0 24 24" aria-hidden="true"><g class="bt"><path class="ruby" d="${HEART}"/><path class="gl" d="M8.9 7.2c-1.6-.4-3.1.6-3.4 2.3"/></g></svg>`,
    miss: (cls = '') => `<svg class="ill sg sg-miss ${cls}" viewBox="0 0 24 24" aria-hidden="true"><g class="mh"><g transform="translate(5 1.4) scale(.8)"><path d="${HEART}"/></g></g><g class="ml"><path d="M1.6 9.6h2.6M1 13h3.2M1.8 16.4h2.4"/></g></svg>`,
    own: (cls = '') => `<svg class="ill sg sg-own ${cls}" viewBox="0 0 24 24" aria-hidden="true"><g class="cp">${G.cup}</g><g class="spk"><path d="M20.6 1.8v4.4M18.4 4h4.4"/></g></svg>`,
  };

  /* ---------- the paywall rows: tiny illustrations, drawn in their materials (32-unit) ---------- */
  const BUBBLE = 'M11 6.5h10a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6h-7.2L8.6 26v-4A6 6 0 0 1 5 16.5v-4a6 6 0 0 1 6-6z';
  const ROW_ART = {
    signal: `<svg class="ra ra-signal" viewBox="0 0 32 32" aria-hidden="true"><g class="rh"><g transform="translate(3.6 6.4) scale(.92)"><path class="ruby" d="${HEART}"/><path class="gl" d="M8.9 7.2c-1.6-.4-3.1.6-3.4 2.3"/></g></g><g class="rp"><path class="ln" d="M26.2 2.8v6M23.2 5.8h6"/></g></svg>`,
    look: `<svg class="ra ra-look" viewBox="0 0 32 32" aria-hidden="true"><g class="bb"><path class="f1" d="${BUBBLE}"/><path class="f2" d="${BUBBLE}"/><path class="f3" d="${BUBBLE}"/><path class="ln" d="${BUBBLE}"/><path class="tl" d="M11 13.2h10M11 16.8h6.5"/></g></svg>`,
    frame: `<svg class="ra ra-frame" viewBox="0 0 32 32" aria-hidden="true"><g class="pol"><g transform="rotate(-5 16 18)"><rect class="pp" x="7" y="7.6" width="18" height="21.4" rx="1.4"/><rect class="sky" x="9.4" y="10" width="13.2" height="12"/><path class="hill" d="M9.4 18.6c3-1.8 6.6-2.2 13.2-.6V22H9.4z"/></g></g><g class="bow"><path class="bw" d="M16 8.6c-1.7-2.9-6-3.6-6-.9 0 2.3 3.9 1.9 6 .9zM16 8.6c1.7-2.9 6-3.6 6-.9 0 2.3-3.9 1.9-6 .9z"/><path class="tails" d="M15.3 9.3l-2 4M16.7 9.3l2 4"/><circle class="knot" cx="16" cy="8.7" r="1.5"/></g></svg>`,
    // a lock-screen notification card, and a heart pops out of it
    notif: `<svg class="ra ra-notif" viewBox="0 0 32 32" aria-hidden="true"><g class="card"><rect class="nc" x="2.5" y="12" width="27" height="13.6" rx="4.2"/><rect class="ai" x="5.4" y="15.2" width="6.4" height="6.4" rx="1.8"/><path class="ln" d="M14.8 16.6h10.4M14.8 20.4h6.6"/></g><g class="nh"><g transform="translate(17.6 .6) scale(.52)"><path class="ruby" d="${HEART}"/></g></g></svg>`,
    // a widget: its photo swaps, its heart button presses and a tiny heart floats up
    widget: `<svg class="ra ra-widget" viewBox="0 0 32 32" aria-hidden="true"><defs><clipPath id="ra-wph"><rect x="6.4" y="6.4" width="19.2" height="12.4" rx="2.8"/></clipPath></defs><rect class="wt" x="3.4" y="3.4" width="25.2" height="25.2" rx="6.6"/><g clip-path="url(#ra-wph)"><g class="ph1"><rect class="sky" x="6" y="6" width="20" height="13.2"/><path class="hill" d="M6 15.6c4.4-2.8 9.6-3.2 20-.2v3.8H6z"/></g><g class="ph2"><rect class="sky2" x="6" y="6" width="20" height="13.2"/><circle class="sun" cx="20.6" cy="10.4" r="2.2"/><path class="hill2" d="M6 16.4c5.6-3.6 12.4-1.6 20-3.4v6.2H6z"/></g></g><g class="hb"><circle class="bc" cx="16" cy="23.4" r="3.3"/><g transform="translate(13.9 21.3) scale(.175)"><path class="ruby" d="${HEART}"/></g></g><g class="fh"><g transform="translate(19.6 14.6) scale(.24)"><path class="ruby" d="${HEART}"/></g></g></svg>`,
    // a kraft keepsake box with a satin ribbon: the lid lifts, two polaroids and a little film strip tuck in
    box: `<svg class="ra ra-box" viewBox="0 0 32 32" aria-hidden="true"><g class="lid"><rect class="bx in" x="5" y="4.6" width="22" height="10.4" rx="1.8"/><rect class="rb" x="14.5" y="4.6" width="3" height="10.4"/><path class="bw" d="M16 4.8c-1.9-2.7-5.2-2.5-4.6-.2.4 1.5 2.7 1.1 4.6.2zM16 4.8c1.9-2.7 5.2-2.5 4.6-.2-.4 1.5-2.7 1.1-4.6.2z"/><circle class="knot" cx="16" cy="4.8" r="1.1"/></g><g class="p1"><g transform="rotate(-11 11.2 13.4)"><rect class="pp" x="7.4" y="8.8" width="7.6" height="9.2" rx=".6"/><rect class="pi" x="8.4" y="9.8" width="5.6" height="5"/></g></g><g class="fs"><g transform="rotate(5 16.6 12.4)"><rect class="film" x="14.8" y="7" width="3.6" height="10.4" rx=".5"/><path class="holes" d="M15.7 8.4v.01M15.7 10.4v.01M15.7 12.4v.01M15.7 14.4v.01M17.5 8.4v.01M17.5 10.4v.01M17.5 12.4v.01M17.5 14.4v.01"/></g></g><g class="p2"><g transform="rotate(9 21 13.6)"><rect class="pp" x="17.2" y="9" width="7.6" height="9.2" rx=".6"/><rect class="pi b" x="18.2" y="10" width="5.6" height="5"/></g></g><rect class="bx" x="4.4" y="16.2" width="23.2" height="12" rx="2"/><rect class="rb" x="14.5" y="16.2" width="3" height="12"/></svg>`,
  };

  /* ---------- paywall hero: the logo leads; the plus signals sit under it, small and alive ---------- */
  function paywallHero() {
    return `
    <div class="pw-hero">
      ${lockup('pw-logo', share(4, 's6-mark', mark()))}
      ${heart('pw-mini m1', 'left:178px;top:24px;--dx:-12px')}
      ${heart('pw-mini m2', 'left:198px;top:8px;--dx:10px')}
      ${heart('pw-mini m3', 'left:164px;top:12px;--dx:0px')}
    </div>`;
  }

  /* ---------- welcome to plus ---------- */
  // confetti in the brand's materials, choreographed: a ring burst from the <3, an inner ring, then a soft rain
  const CONF = {
    heart: `<svg viewBox="0 0 24 24"><path class="ruby" d="${HEART}"/></svg>`,
    paper: `<svg viewBox="0 0 24 24"><path class="paper" d="${HEART}"/></svg>`,
    curl: '<svg viewBox="0 0 24 24"><path class="curl" d="M4 15c2.6-6.4 6.6-6.4 6.2-2.2-.4 4.4 4.8 4.8 5.6-.6.6-4 3.2-5.2 4.6-3.8"/></svg>',
    fleck: '<svg viewBox="0 0 24 24"><path class="fleck" d="M12 3.4c.7 4.6 2.2 6.2 6 8.6-3.8 2.4-5.3 4-6 8.6-.7-4.6-2.2-6.2-6-8.6 3.8-2.4 5.3-4 6-8.6z"/></svg>',
  };
  /* Confetti, seeded so it is the same every time. Two layers: almost everything falls BEHIND the words and the logo
     (so the words stay crisp while they type), and five larger "near" pieces fall in FRONT, at the screen's edges only, for
     depth. Positions: the burst is centred on the big <3 (--cx, --cy in the page); the drift falls from above the screen. */
  function confetti() {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const kinds = ['heart', 'fleck', 'curl', 'paper'];
    const back = [], front = [];
    const piece = (to, cls, kind, v) => to.push(`<i class="cf ${cls} k-${kind}" style="${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}"><i class="cfi">${CONF[kind]}</i></i>`);
    // A: the burst, 18 pieces thrown out round the <3 as it lands (a wide oval, so few go up into the words), then each
    //    turns over, flutters down and fades (all gone by ~4.6 s).
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + (rnd() - 0.5) * 0.2 - Math.PI / 2, d = 128 + rnd() * 50;
      const x = Math.cos(a) * d * 1.08, y = Math.sin(a) * d * 0.78;
      piece(back, 'ka', kinds[i % 4], { x: x.toFixed(1) + 'px', y: y.toFixed(1) + 'px', r: Math.round(rnd() * 360) + 'deg', sp: Math.round((rnd() - 0.5) * 300) + 'deg', fall: Math.round(170 + rnd() * 120) + 'px', d: Math.round(rnd() * 70) + 'ms', t: Math.round(2700 + rnd() * 900) + 'ms', s: (1 + rnd() * 0.4).toFixed(2) });
    }
    // C: the drift, 26 pieces falling slowly from above the screen with a gentle sway, all through the reveal and after it.
    //    Start times spread out on a 1.6 power curve (dense first, then sparser), the last at ~6.1 s, each falling 3.2-4.2 s:
    //    so it lingers and thins out by itself, and is gone by ~10 s. Pieces in the outer columns fall in front, a touch bigger.
    const N = 26, order = [...Array(N).keys()].sort(() => rnd() - 0.5);
    for (let i = 0; i < N; i++) {
      const col = order[i], start = Math.round(700 + 5400 * Math.pow(i / (N - 1), 1.6) + rnd() * 120);
      const dur = Math.round(3200 + rnd() * 1000), sway = Math.round(950 + rnd() * 400);
      const x = Math.round(14 + (col / (N - 1)) * 362 + (rnd() - 0.5) * 10);
      const near = col <= 2 || col >= N - 3;           // the outer three columns each side: in front, never over the words' middle
      piece(near ? front : back, 'kc' + (start > 2400 ? ' late' : '') + (near ? ' near' : ''), kinds[(i + 1) % 4], { x: x + 'px', r: Math.round(rnd() * 360) + 'deg', sp: Math.round((rnd() - 0.5) * 420) + 'deg', fall: Math.round(820 + rnd() * 120) + 'px', d: start + 'ms', t: dur + 'ms', sw: Math.round(8 + rnd() * 14) + 'px', sd: sway + 'ms', sn: Math.ceil(dur / sway), s: ((near ? 1.12 : 0.82) + rnd() * 0.3).toFixed(2) });
    }
    // R: the still frame (Reduce Motion): six pieces at rest, placed by hand in the empty space above and below the words,
    //    balanced on a diagonal, never on the words, the logo or the button. dx from the screen's centre, dy from the <3.
    const REST = [
      ['heart', -128, -232, -14, 1.1], ['fleck', 112, -268, 0, 0.95], ['paper', 146, -206, 16, 0.9],
      ['curl', -140, 196, 22, 1], ['fleck', -84, 258, 0, 0.8], ['heart', 128, 214, 12, 1],
    ];
    REST.forEach(([k, dx, dy, r, s]) => piece(back, 'rest', k, { rx: dx + 'px', ry: dy + 'px', r: r + 'deg', s }));
    return { back: back.join(''), front: front.join('') };
  }
  /* The opening (PROPOSAL §7). One centred column (.wo-group): the three lines, the lockup, the line under it. It is centred
     in the space between the status bar and the button, a little above the middle, and every gap is set between baselines and
     cap/x heights (text-box trim), so the rhythm holds on any screen.
     1 the <3 first, alone and big: the lockup's own <3, held 1.75x, centred on the screen, a little under its slot;
     2 the words type in above it: "A warm welcome for you and your" · "other half" in ruby, then a soft ruby glow blooms
       behind it and a little heart pops out, with two tiny gold stars · "toooo", the o's stretching out;
     3 the payoff: the <3 rises into its slot, "ilov3u" wipes in on its left and the gold "plus" lands on its right. */
  const WO = { oh: 1960, ohStep: 50, ohEnd: 2840, t: [3020, 3120, 3240, 3380, 3540] };   // ms; keyframes.css holds the rest of the timeline
  function welcomeOpen(W, kinetic) {
    const h1 = (v, t) => `<h1 class="keyword k-type wo-h1 v-${v}"><span class="vh">${t.replace(/[[\]]/g, '')} ilov3u plus</span><span class="kw" aria-hidden="true"><span class="wl lr">${kinetic(t, 'type')}</span></span></h1>`;
    /* the new-purchase line, in three lines. Each letter of lines 2-3 carries its own delay (--d) and caret time (--cd). */
    const OH = (i) => WO.oh + i * WO.ohStep, TO = WO.t;
    const letters = (word, d, next, stretch) => `<span class="w">${[...word].map((ch, i) => `<span class="c${stretch && i ? ' oo' : ''}" style="--d:${d(i)}ms;--cd:${(i < word.length - 1 ? d(i + 1) : next) - d(i)}ms">${ch}</span>`).join('')}</span>`;
    const h1New = (L, t) => `<h1 class="keyword k-type wo-h1 v-new"><span class="vh">${t} ilov3u plus</span><span class="kw" aria-hidden="true">
        <span class="wl l1">${kinetic(L[0], 'type')}</span>
        <span class="wl l2"><span class="oh"><span class="oh-glow" data-t="${L[1]}"></span>${letters('other', (i) => OH(i), OH(6))} ${letters('half', (i) => OH(6 + i), WO.ohEnd)}<span class="oh-trail"><span class="oh-hw">${heart('oh-h')}</span>${foil('st s1')}${foil('st s2')}</span></span></span>
        <span class="wl l3">${letters('toooo', (i) => TO[i], TO[4] + 300, true)}</span></span></h1>`;
    const cf = confetti();
    return `
    <div class="wo-stage" aria-hidden="true">
      <div class="wo-confetti">${cf.back}</div>
      <span class="wo-ring r1"></span><span class="wo-ring r2"></span>
    </div>
    <div class="wo-group">
      <div class="wo-copy">${h1New(W.open.lines, W.open.keyword)}${h1('restore', W.restore.keyword)}</div>
      ${lockup('wo-logo', share(6, 'wo-mark', mark() + markShine('wo-shine-m')), true)}
      <div class="wo-subs"><p class="wo-sub v-new">${W.open.sub}</p><p class="wo-sub v-restore">${W.restore.sub}</p></div>
    </div>
    <div class="wo-confetti near" aria-hidden="true">${cf.front}</div>
    <button class="wo-tap" aria-label="continue"></button>
    <div class="wo-cta"><button class="btn btn-primary js-wo-go"><span class="v-new">${W.open.cta}</span><span class="v-restore">${W.restore.cta}</span></button></div>
    <p class="vh">${W.open.a11y}</p>`;
  }
  /* ---------- welcome: "what's yours now", one slide per paywall row, in the same order ----------
     Each slide leads with that row's own picture, grown big (the same drawing and motion), then one small thing to try.
     pg = the slide's page index: its big picture takes share pg-1 from the slide before and hands share pg to the next,
     so the picture stays in place while the slides pass under it and morphs into the next one. */
  const bigArt = (art) => ROW_ART[art].replace('class="ra ', 'class="ra big ');
  const wHero = (pg, art) => `<button class="wx-hero" aria-label="play it again"><span class="wx-disc"></span>${share(pg, 'wx-out', share(pg - 1, 'wx-in', `<span class="wx-art">${bigArt(art)}</span>`))}</button>`;
  // 1 · unlimited i love yous, kisses and every signal, plus ones you design: send one
  function wSignals(pg) {
    const tile = (sig, label, inner, extra = '') => `<button class="ws-tile t-${sig}" data-sig="${sig}" data-label="${label}"><span class="disc">${inner}</span><b>${label}</b>${extra}</button>`;
    return `${wHero(pg, 'signal')}
    <div class="wd">
      <div class="ws-grid">
        ${tile('ily', 'i love you', SIG.ily())}${tile('kiss', 'kiss', SIG.kiss())}${tile('miss', 'miss you', SIG.miss())}${tile('own', 'boba?', SIG.own(), '<small>yours</small>')}
      </div>
      <div class="ws-toast" aria-live="polite"><span class="tg">${SIG.ily('sm')}</span><b class="tl">i love you</b><span class="ts">sent to mochi</span></div>
    </div>`;
  }
  // 2 · answer with any signal, right from the notification: answer one
  function wNotif(pg) {
    const ans = (sig, label) => `<button class="wn-ans a-${sig}" data-sig="${sig}" data-label="${label}">${SIG[sig]()}${label}</button>`;
    return `${wHero(pg, 'notif')}
    <div class="wd">
      <div class="wn-lock">
        <div class="wn-card"><i class="app-ic"></i><div><b>mochi is thinking of you</b><small>ilov3u · now</small></div></div>
        <span class="touch wn-press"></span>
        <div class="wn-menu">${ans('ily', 'i love you')}${ans('kiss', 'kiss')}${ans('miss', 'miss you')}</div>
        <div class="wn-sent" aria-live="polite">${ic('check')}<b class="tl">kiss</b>&nbsp;sent to mochi</div>
      </div>
    </div>`;
  }
  // 3 · every signal on your widgets, in your own photos and themes: pick a photo, pick a theme
  function wWidgets(pg) {
    const PH = ['lake', 'picnic', 'night'], TM = ['blush', 'lilac', 'sky'];
    const pic = (id) => `<svg viewBox="0 0 190 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#photo-${id}"/></svg>`;
    return `${wHero(pg, 'widget')}
    <div class="wd">
      <div class="ww" data-ph="picnic" data-tm="lilac">
        <span class="ww-bg">${TM.map((t) => `<i class="tm-${t}"></i>`).join('')}</span>
        <span class="ww-ph">${PH.map((id) => `<i class="p-${id}">${pic(id)}</i>`).join('')}</span>
        <div class="ww-tx"><b>mochi</b><small>thinking of you · 2m</small>
          <span class="ww-btns"><span class="wb-ily">${SIG.ily('sm')}</span><span>${SIG.kiss('sm')}</span><span>${SIG.miss('sm')}</span></span></div>
        <span class="touch ww-press"></span>
      </div>
      <div class="ww-pick">
        <span class="ww-row ph-row">${PH.map((id, i) => `<button class="ww-th" data-ph="${id}" style="--i:${i}" aria-label="photo: ${id}">${pic(id)}</button>`).join('')}<span class="ww-ring r-ph"></span></span>
        <span class="ww-row tm-row">${TM.map((t, i) => `<button class="ww-tm tm-${t}" data-tm="${t}" style="--i:${i}" aria-label="theme: ${t}"></button>`).join('')}<span class="ww-ring r-tm"></span></span>
      </div>
    </div>`;
  }
  // 4 · every chat look, with your own photos: pick a look, switch the wallpaper
  function wLooks(pg) {
    const looks = ['blush', 'lilac', 'apricot', 'sky', 'mint'];
    const skins = (t) => `<span class="sz">${t}</span>${looks.map((l) => `<span class="sk ${l}">${t}</span>`).join('')}`;
    return `${wHero(pg, 'look')}
    <div class="wd">
      <div class="wl-chat" data-look="sky" data-wall="on">
        <div class="wl-body">
          <div class="wl-wall"><svg viewBox="0 0 190 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#photo-picnic"/></svg></div>
          <p class="wb theirs t1">${heart('t')} you up?</p>
          <p class="wb mine m1">${skins('new look, just for us')}</p>
          <p class="wb theirs t2">i love it</p>
        </div>
        <div class="wl-look">
          <div class="sw-row">${looks.map((l, i) => `<button class="sw ${l}" data-look="${l}" style="--i:${i}" aria-label="${l}"></button>`).join('')}<span class="wl-ring"></span></div>
          <button class="wl-wp" aria-label="photo wallpaper"><span class="th"><svg viewBox="0 0 190 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#photo-picnic"/></svg></span><span class="tg"><i></i></span></button>
        </div>
      </div>
    </div>`;
  }
  // 5 · every shrine frame, pin and decoration: tap the portrait to change its frame
  function wShrine(pg) {
    return `${wHero(pg, 'frame')}
    <div class="wd">
      <div class="wr-screen">
        <button class="wr-pol" data-frame="satin" aria-label="change the frame">
          <span class="fx paper"></span><span class="fx yarn"></span><span class="fx satin"></span>
          <span class="wr-win"><span class="wr-strip">${photo('r3', 'mochi')}${photo('r3')}</span></span>
          <svg class="wr-bow" viewBox="0 0 64 40" aria-hidden="true"><path class="tails" d="M30 20l-9 17M34 20l9 17"/><path class="bw" d="M32 19C26 6 9 4 9 14s15 9 23 5zM32 19c6-13 23-15 23-5s-15 9-23 5z"/><circle class="knot" cx="32" cy="19" r="5"/></svg>
        </button>
        <span class="wr-dots"><i class="d1"></i><i class="d2"></i></span>
        <div class="wr-tray"><span class="lbl">frame</span>${['paper', 'yarn', 'satin'].map((f) => `<span class="wr-opt"><span class="mf ${f}"></span></span>`).join('')}<span class="wr-ring"></span></div>
        ${sticker('wr-st', heart())}
      </div>
    </div>`;
  }
  // 6 · 20 GB for photos and videos, kept private, and your person has plus too
  function wMemories(pg) {
    return `${wHero(pg, 'box')}
    <div class="wd">
      <div class="wm-meter"><div class="mt"><b>memories</b><span>0.8 of 20 GB</span></div><div class="bar"><i></i></div><small>${small(ic('lock'), 13)}private, end-to-end</small></div>
      <div class="wm-pair">
        <div class="who me">${avatar('bun')}<span class="pb">plus</span><small>you</small></div>
        <span class="wm-h">${heart()}</span>
        <div class="who you"><span class="ring">your<br>person</span><span class="pb">plus</span><small>them too</small></div>
      </div>
    </div>`;
  }
  // the summary card: everything's unlocked for you both (the same six pictures, small, each ticked)
  function wSummary(pg, rows) {
    return `
    <div class="wsum">
      ${lockup('wsum-logo', `<div class="lk-in">${mark()}</div>`, true)}
      <p class="wsum-t">everything’s unlocked for you both</p>
      <div class="wsum-pair">${avatar('bun')}${heart('t')}${avatar('mochi')}</div>
      <div class="wsum-list">${rows.map((r, n) => `<div class="wsum-row" style="--n:${n}"><span class="gt">${n === rows.length - 1 ? share(pg - 1, 'wsum-in', ROW_ART[r.art]) : ROW_ART[r.art]}</span><span class="tx">${r.short.replace(/\[(.+?)\]/g, '<b class="unl">$1</b>')}</span><span class="ck">${small(ic('check'), 14)}</span></div>`).join('')}</div>
    </div>`;
  }
export const SCENES = { signals, notes, chat, shrine, us, paywallHero, welcomeOpen, wSignals, wNotif, wWidgets, wLooks, wShrine, wMemories, wSummary };
export const GLYPH = { ic, heart, seal, avatar, foil, G, SIG, ROW_ART, mark, lockup };
