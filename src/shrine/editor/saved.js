// "saved" (shrine v3, round 2): the red thread comes in from both sides and ties itself into a small bow, once,
// while the shrine goes back to its place. Under a second, in nobody's way: it lies over "whose shrine" at the
// top, so it covers nothing that could be read or tapped just then; with that scrolled away, over the tab bar.
// Plain DOM, as the editor that says it is gone by then.
const BOW = `
  <svg class="shrine-saved__bow" viewBox="0 0 40 32" aria-hidden="true">
    <g class="shrine-saved__tails"><path d="M19 16.5c-1.6 4.5-4.2 8-8 11.3M21 16.5c1.3 4.2 3.7 7.5 7.8 10.4"/></g>
    <g class="shrine-saved__loop"><path d="M19 15.6C14 5.5 4.3 4.4 4 11.3c-.2 6.3 8.4 7.4 15 4.3Z"/></g>
    <g class="shrine-saved__loop shrine-saved__loop--right"><path d="M21 15.6C26 5.5 35.7 4.4 36 11.3c.2 6.3-8.4 7.4-15 4.3Z"/></g>
    <path class="shrine-saved__knot" d="M20 19.4c-2.7-1.9-4-3.3-4-4.9a2.05 2.05 0 0 1 4-.7 2.05 2.05 0 0 1 4 .7c0 1.6-1.3 3-4 4.9Z"/>
  </svg>`;

/** Where "whose shrine" is on the page in front, or null when it's scrolled away. */
const switchNow = () =>
  [...document.querySelectorAll(".shrine-switch")]
    .filter((one) => !one.closest(".studio-room"))
    .map((one) => one.getBoundingClientRect())
    .find((box) => box.width && box.top > 0 && box.bottom < window.innerHeight && box.left >= 0 && box.right <= window.innerWidth) ?? null;

export function saySaved(words = "saved") {
  document.querySelector(".shrine-saved")?.remove();
  const note = document.createElement("p");
  note.className = "shrine-saved";
  note.setAttribute("role", "status");
  document.body.append(note);
  // (A moment after it's there, so VoiceOver reads it as news; and the page has turned to what was changed by then.)
  const tie = () => {
    note.innerHTML = `<i class="shrine-saved__thread"></i><i class="shrine-saved__thread shrine-saved__thread--right"></i><span class="shrine-saved__tag">${BOW}<span></span></span>`;
    note.querySelector(".shrine-saved__tag > span").append(words);
    void note.offsetWidth;
    note.dataset.on = "";
    setTimeout(() => (note.dataset.gone = ""), 1800);
    setTimeout(() => note.remove(), 2050);
  };
  setTimeout(() => {
    const place = switchNow();
    // (Down there the editor's tools are still on their way out.)
    if (!place) return void setTimeout(tie, 220);
    note.dataset.over = "";
    Object.assign(note.style, { left: `${place.left}px`, top: `${place.top}px`, width: `${place.width}px`, height: `${place.height}px` });
    tie();
  }, 80);
}
