// "saved", said once the shrine is back in sight (shrine v3): a small word that leaves by
// itself. It lies exactly over "whose shrine" at the top, so it covers nothing that could be read or tapped just then;
// with that scrolled away, over the tab bar. Plain DOM, as the editor that says it is gone by then.
export function saySaved(words = "saved") {
  document.querySelector(".shrine-saved")?.remove();
  const note = document.createElement("p");
  note.className = "shrine-saved";
  note.setAttribute("role", "status");
  const place = document.querySelector(".shrine--stage:not(.live-shrine) .shrine-switch")?.getBoundingClientRect();
  if (place && place.top > 0 && place.bottom < window.innerHeight) {
    note.dataset.over = "";
    Object.assign(note.style, { left: `${place.left}px`, top: `${place.top}px`, width: `${place.width}px`, height: `${place.height}px` });
  }
  document.body.append(note);
  // (A moment after it's there, so VoiceOver reads it as news.)
  setTimeout(() => {
    note.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4.2 4L18.2 8"/></svg>';
    note.append(words);
    note.dataset.on = "";
  }, 180);
  setTimeout(() => delete note.dataset.on, 2100);
  setTimeout(() => note.remove(), 2500);
}
