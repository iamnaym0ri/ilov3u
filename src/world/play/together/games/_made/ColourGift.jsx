// A jar of paint with a cloth over its lid, tied on with a red thread. Opening: the thread slips,
// the lid hops off to the side and a drop jumps out. The label carries the colour's name.
export default function ColourGift({ colour = "#c9a8f5", name, open }) {
  return (
    <span className="mk-jar" data-open={open || undefined}>
      <svg viewBox="0 0 340 400" aria-hidden="true">
        <path className="mk-jar-glass" d="M92 120h156v14c30 10 46 30 46 62v150c0 26-16 42-42 42H88c-26 0-42-16-42-42V196c0-32 16-52 46-62Z" />
        <path d="M58 204C84 190 112 214 142 204S196 192 224 204S264 212 282 202V344C282 364 270 376 250 376H90C70 376 58 364 58 344Z" fill={colour} />
        <path className="mk-jar-wave" d="M58 204C84 190 112 214 142 204S196 192 224 204S264 212 282 202" />
        <path className="mk-jar-shine" d="M76 224V330" />
        <path className="mk-jar-rim" d="M86 104h168a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H86a6 6 0 0 1-6-6v-14a6 6 0 0 1 6-6Z" />
        <path className="mk-jar__drop" d="M170 40C186 62 194 74 194 88A24 24 0 0 1 146 88C146 74 154 62 170 40Z" fill={colour} />
        <g className="mk-jar__lid">
          <path className="mk-jar-cloth" d="M80 62C110 38 230 38 260 62L262 98H78Z" />
          <path className="mk-jar-cloth" d="M78 98C64 118 56 130 50 148C62 142 70 146 78 152C86 142 96 142 106 154C116 142 128 142 138 154C148 142 160 142 170 156C180 142 192 142 202 154C212 142 224 142 234 154C244 142 254 142 262 152C270 146 278 142 290 148C284 130 276 118 262 98Z" />
          <path className="mk-jar-dots" d="M112 66h.01M146 56h.01M182 60h.01M218 62h.01M128 82h.01M164 78h.01M200 82h.01M238 80h.01M80 130h.01M116 126h.01M152 130h.01M188 126h.01M224 130h.01M258 126h.01" />
          <path className="mk-jar-thread" d="M78 98C110 108 230 108 262 98M78 104C110 114 230 114 262 104" />
          <path className="mk-jar-bow" d="M170 107C156 92 138 94 140 104C142 113 158 112 170 107ZM170 107C184 92 202 94 200 104C198 113 182 112 170 107Z" />
          <path className="mk-jar-thread" d="M168 108C162 122 166 132 156 144M172 108C180 120 176 134 186 142" />
        </g>
      </svg>
      <span className="mk-jar__label">{name || "?"}</span>
    </span>
  );
}
