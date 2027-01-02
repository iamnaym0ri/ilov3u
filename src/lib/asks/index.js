// The library of the question game, set by set. `editions` are the sizes of the parts as they were released: new questions go at the
// end of their file and their number goes on as a new edition here. They must add up (scripts/test-asks.mjs looks).
import { ML } from "./ml.js";
import { TT } from "./tt.js";
import { WR } from "./wr.js";
import { FN } from "./fn.js";
import { US } from "./us.js";
import { DP } from "./dp.js";
import { CL } from "./cl.js";
import { PC } from "./pc.js";

export const SETS = Object.freeze({
  ml: Object.freeze({ words: ML, editions: Object.freeze([422, 330]) }),
  tt: Object.freeze({ words: TT, editions: Object.freeze([323, 181]) }),
  wr: Object.freeze({ words: WR, editions: Object.freeze([265, 332]) }),
  fn: Object.freeze({ words: FN, editions: Object.freeze([261, 322]) }),
  us: Object.freeze({ words: US, editions: Object.freeze([260, 291]) }),
  dp: Object.freeze({ words: DP, editions: Object.freeze([300, 322]) }),
  cl: Object.freeze({ words: CL, editions: Object.freeze([180, 131]) }),
  pc: Object.freeze({ words: PC, editions: Object.freeze([0, 1002]) }),
});
