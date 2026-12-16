// The games' summary (GET /me/duo) kept current from what's said on the space's channel (request 470),
// so a move costs no request of its own. Pure: scripts/test-phone-first.mjs.

/** "here" { seat, game }: the other one opened a game, or left it. */
export function hereSaid(summary, said, now = Date.now()) {
  if (!summary?.me || !said?.seat || said.seat === summary.me) return summary;
  return { ...summary, them: { ...summary.them, here: Boolean(said.game), game: said.game ?? null, ...(said.game ? { seenAt: now } : {}) } };
}

/**
 * "duo" { game, id, version, turn, status, by }: a move in a match the summary knows. The new
 * summary; or null when it takes the server to say (a match that began or ended: its scores).
 */
export function duoSaid(summary, said, now = Date.now()) {
  const line = summary?.games?.[said?.game];
  const live = line?.live;
  if (!live || said.status !== "active" || live.id !== said.id) return null;
  if (!(said.version > live.version)) return summary;
  const yourTurn = said.turn === "both" || said.turn === summary.me;
  return { ...summary, games: { ...summary.games, [said.game]: { ...line, live: { ...live, version: said.version, turn: said.turn, yourTurn, lastBy: said.by ?? live.lastBy, updatedAt: new Date(now).toISOString() } } } };
}
