// The looks sheet's tabs (ChatLook.jsx LookTabs): their side padding, kept apart so it can be
// tested without a page.

/**
 * The tabs' side padding (#281 A7), from their labels' widths and the row's: 14 when they all fit;
 * else the largest from 14 down to 8 that leaves 30 to 60% of the first hidden tab (and at least 30
 * pt of it) in view, so it peeks in past the edge's fade; 14 when none does.
 */
export function tabPadding(labels, width, { gap = 2, inset = 3, most = 14, least = 8 } = {}) {
  if (!labels.length || !(width > 0)) return most;
  const total = (pad) => labels.reduce((sum, label) => sum + label + 2 * pad, 0) + gap * (labels.length - 1) + 2 * inset;
  if (total(most) <= width) return most;
  for (let pad = most; pad >= least; pad -= 1) {
    let x = inset;
    for (const label of labels) {
      const size = label + 2 * pad;
      if (x + size > width) {
        const peek = width - x;
        if (peek >= 30 && peek >= 0.3 * size && peek <= 0.6 * size) return pad;
        break;
      }
      x += size + gap;
    }
  }
  return most;
}
