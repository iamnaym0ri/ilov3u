// One clock for many parts. Every part's whole way is written down on the same time line, so all of them can only ever
// be together at the same moment of it: played, stopped, turned round in the middle, or wound by a finger.

/**
 * `tracks`: [[node, [{ at, ease, ...what it looks like then }, ...]], ...], `at` in ms from the start, `ease` the way
 * from this one to the next. `total`: how long the whole film is.
 */
export function clockwork(tracks, total) {
  const runs = tracks
    .filter(([node]) => node?.animate)
    .map(([node, frames]) => {
      const list = frames.map(({ at, ease = "linear", ...look }) => ({ ...look, offset: Math.min(1, at / total), easing: ease }));
      if (list[0].offset > 0) list.unshift({ ...list[0], offset: 0, easing: "linear" });
      if (list.at(-1).offset < 1) list.push({ ...list.at(-1), offset: 1, easing: "linear" });
      const run = node.animate(list, { duration: total, fill: "both" });
      run.pause();
      run.currentTime = 0;
      return run;
    });
  const now = () => Number(runs[0]?.currentTime ?? 0);
  let ask = 0;
  const seek = (ms) => {
    cancelAnimationFrame(ask);
    for (const run of runs) {
      run.pause();
      run.currentTime = Math.max(0, Math.min(total, ms));
    }
  };
  return {
    now,
    seek,
    total,
    /** Goes on from where it is, forwards or (a negative `rate`) back, to `until`. Resolves there, or `false` if something else took over. */
    go(rate = 1, until = rate > 0 ? total : 0) {
      cancelAnimationFrame(ask);
      const from = now();
      if (!runs.length || Math.abs(until - from) < 1) return Promise.resolve(true);
      for (const run of runs) {
        run.pause();
        run.currentTime = from;
        run.playbackRate = rate;
        run.play();
      }
      return new Promise((done) => {
        this.turn?.(false);
        this.turn = done;
        const look = () => {
          if (this.turn !== done) return;
          const at = now();
          if (rate > 0 ? at >= until - 0.5 : at <= until + 0.5) {
            seek(until);
            this.turn = null;
            return done(true);
          }
          ask = requestAnimationFrame(look);
        };
        ask = requestAnimationFrame(look);
      });
    },
    /** Holds it where it is (a finger has it). */
    hold() {
      this.turn?.(false);
      this.turn = null;
      seek(now());
    },
    end() {
      cancelAnimationFrame(ask);
      this.turn = null;
      runs.forEach((run) => run.cancel());
    },
  };
}

/** Two clocks that go as one, until only the second is asked for. */
export const together = (first, second) => ({
  first,
  second,
  now: () => second.now(),
  seek: (ms) => (first.seek(ms), second.seek(ms)),
  hold: () => (first.hold(), second.hold()),
  go: (rate, until) => Promise.all([first.go(rate, until), second.go(rate, until)]).then(([a, b]) => a && b),
  end: () => (first.end(), second.end()),
});
