// Each song's record in its sleeve (sleeves.js). The chosen one comes out halfway and turns (rhythm.css).
import { Painted } from "../../_solo/paint.jsx";
import { disc, sleeve } from "./sleeves.js";

const BOX = [0, 0, 64, 64];
const FREE = { width: undefined, height: undefined };

export const Cover = ({ id }) => (
  <>
    <i className="rhythm-disc">
      <Painted now id={`rhythm-disc:${id}`} box={BOX} width={64} style={FREE}>
        {{ svg: disc(id) }}
      </Painted>
    </i>
    <Painted now id={`rhythm-sleeve:${id}`} box={BOX} width={76} className="rhythm-cover" style={FREE}>
      {{ svg: sleeve(id) }}
    </Painted>
  </>
);
