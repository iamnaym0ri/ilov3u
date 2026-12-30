// Folded monsters' place: the table from above, covered with a big sheet of paper, and the two of them have been scribbling on it with
// wax crayons. In the evening it's the same sheet by lamplight. Everything lies flat on it (Game.jsx).
import "./fold.css";

export default function Place() {
  return (
    <svg className="fold-place" viewBox="0 0 414 896" preserveAspectRatio="xMidYMid slice">
      <path className="fold-place__light" d="M-20 150 300-20H414L-20 420ZM-20 560 434 210V330L-20 690Z" />
      <g className="fold-place__wax">
        <g data-c="yellow">
          <path d="M20 196a24 24 0 1 0 48 0 24 24 0 1 0-49 3M44 160v-14M76 176l12-9M84 202l15 2M72 226l10 11M44 236v15" />
          <path d="M340 836l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2 8-18" />
        </g>
        <g data-c="blue">
          <path d="M352 486c4-13 20-14 26-4 13-5 23 8 18 18 7 11-6 22-17 16-9 9-25 5-27-7-13 0-14-18 0-23Z" />
          <path d="M6 738c10-12 20 12 30 0s20 12 30 0 20 12 30 0" />
        </g>
        <g data-c="green">
          <path d="M392 812c-6-26-6-50 2-78M392 782c-16-2-24-12-24-26 16 0 24 12 24 26ZM396 760c12-4 18-14 16-26" />
          <path d="M16 868c10-22 24-22 26 0M42 868c4-26 22-26 24 0M6 870h74" />
        </g>
        <g data-c="red">
          <path d="M36 330c-16-10-26-22-20-34 5-9 16-8 20 2 4-10 16-11 20-2 6 12-4 24-20 34Z" />
        </g>
        <g data-c="brown">
          <path d="M12 530c-4-22 10-36 28-36s32 14 28 36c-2 18-14 24-28 24s-26-6-28-24ZM18 504 10 484l18 10M62 504l8-20-18 10M30 522v5M50 522v5M34 538c4 5 8 5 12 0" />
          <path d="M348 408h48M348 426h48M364 392v50M380 392v50M351 412l9 10M360 412l-9 10M384 430l9 10M393 430l-9 10" />
        </g>
      </g>
    </svg>
  );
}
