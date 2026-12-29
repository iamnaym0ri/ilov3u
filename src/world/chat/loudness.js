/** How loud `data` is, 0 to 1, as an ear would have it: a whisper is seen too, a shout doesn't fill it all. */
export function loudness(data) {
  let sum = 0;
  for (const v of data) sum += ((v - 128) / 128) ** 2;
  return Math.min(1, (Math.max(0, Math.sqrt(sum / data.length) - 0.004) * 5) ** 0.62);
}
