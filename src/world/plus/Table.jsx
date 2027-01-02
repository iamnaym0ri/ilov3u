// Free and plus side by side, every row (table.js): a real table, so VoiceOver reads each one with its two columns. The two columns are
// the picture's own evening and day, and its thread runs on between them down to the last row. Only behind PLUS_ON.
import { memo } from "react";
import { FOR_GOOD, MENDING, PARTS, PROMISES, rowsIn } from "./table.js";
import { ART } from "./tableArt.jsx";
import "./table.css";

const Yes = ({ said }) => (
  <>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 20.600S3 14.900 3 8.900A4.600 4.600 0 0 1 12 7.300a4.600 4.600 0 0 1 9 1.600c0 6-9 11.700-9 11.700Z" />
    </svg>
    <span className="sr-only">{said}</span>
  </>
);
function Cell({ of, value, more }) {
  return (
    <td className={`in-f__cell in-f__cell--${of}`} data-more={more || undefined}>
      {value === true ? <Yes said="yes" /> : value === false ? <i><span className="sr-only">no</span></i> : value}
    </td>
  );
}

export default memo(function Table() {
  return (
    <div className="in-f">
      <table>
        <caption className="sr-only">what’s free and what plus adds</caption>
        <thead>
          <tr>
            <td />
            <th scope="col" className="in-f__head in-f__head--free">free</th>
            <th scope="col" className="in-f__head in-f__head--plus">plus</th>
          </tr>
        </thead>
        {PARTS.map((part) => (
          <tbody key={part.key}>
            <tr className="in-f__part">
              <th scope="rowgroup">
                <span aria-hidden="true">{ART[part.key]}</span>
                {part.name}
              </th>
              <td className="in-f__cell in-f__cell--free" />
              <td className="in-f__cell in-f__cell--plus" />
            </tr>
            {rowsIn(part).map(([what, free, plus]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <Cell of="free" value={free} />
                <Cell of="plus" value={plus} more={plus !== free} />
              </tr>
            ))}
          </tbody>
        ))}
        <tfoot aria-hidden="true">
          <tr>
            <td />
            <td className="in-f__cell in-f__cell--free" />
            <td className="in-f__cell in-f__cell--plus"><Yes said="" /></td>
          </tr>
        </tfoot>
      </table>

      <section>
        <h3>free for good, for everybody</h3>
        <ul className="in-f__good">
          {FOR_GOOD.map(({ key, what, more }) => (
            <li key={key}>
              <span aria-hidden="true">{ART[key]}</span>
              <p>{what}{more && <b>{more}</b>}</p>
            </li>
          ))}
        </ul>
        <ul className="in-f__good in-f__good--mend">
          <li>
            <span aria-hidden="true">{ART.mend}</span>
            <p>{MENDING.what}<small>{MENDING.more}</small></p>
          </li>
        </ul>
        <div className="in-f__word">
          {PROMISES.map((one) => <p key={one}>{one}</p>)}
        </div>
      </section>
    </div>
  );
});
