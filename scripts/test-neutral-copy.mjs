// The app's words never assume anyone's gender: whatever the app says about a person uses their
// name, "your partner", or they/them. This reads every string the web app, the server and the
// iPhone app (ios/App) can show: string literals, template text and JSX text, not comments or
// code. A short allowlist keeps what isn't copy about a person (see ALLOWED).
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSync } from "vite";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const GENDERED = /\b(he|she|him|her|his|hers|himself|herself|boyfriend|girlfriend|husband|wife|wives)\b/i;

// Each entry: a file (or folder) and why its words may stay. `inside` narrows it to one function.
const ALLOWED = [
  { path: "src/world/me/us/occasions.js", why: "the names of two days of the year (girlfriend day, boyfriend day), offered to everybody; nothing says whose they are" },
  { path: "shared/moods.js", why: "the identity check-in's forms of address, the ones a person picks for themselves (phase 2c makes the check-in per person)" },
  { path: "shared/checkin.js", why: "the check-in's copy in the form of address the person picked for themselves" },
  { path: "shared/duo/meet-in-the-middle.js", why: "a word game's spelling rules (words that only look plural), not copy" },
  { path: "shared/duo/_words/", why: "word game dictionaries" },
  { path: "src/shared/WorldPrimitives.jsx", inside: "Credits", why: "credits name other people's work the way they credit it" },
  { path: "src/lib/account.js", why: "the Us tab's form-of-address presets (us-profile v2), which a person picks for themselves, beside their own words" },
  { path: "src/world/me/us/UsLab.jsx", why: "the Us mock's two sample halves (development-only lab), each with the address they picked" },
];
const allowed = (file, inside) =>
  ALLOWED.some((entry) => (entry.path.endsWith("/") ? file.startsWith(entry.path) : file === entry.path) && (!entry.inside || inside.includes(entry.inside)));

function* files(dir, pattern) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".") || name === "build" || name === "DerivedData") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path, pattern);
    else if (pattern.test(name)) yield path;
  }
}

/** Every piece of text a JS/JSX file holds, with its line and the functions it sits in. */
export function jsStrings(file, source) {
  const parsed = parseSync(file, source);
  assert.equal(parsed.errors.length, 0, `${file} parses`);
  const lineOf = (offset) => source.slice(0, offset).split("\n").length;
  const found = [];
  const NOT_COPY = new Set(["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration", "ImportExpression"]);
  (function walk(node, parent, inside) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach((child) => walk(child, parent, inside));
    const name = (node.type === "FunctionDeclaration" || node.type === "ClassDeclaration") && node.id?.name;
    const here = name ? [...inside, name] : inside;
    let text = null;
    if (node.type === "Literal" && typeof node.value === "string" && !NOT_COPY.has(parent?.type)) text = node.value;
    else if (node.type === "TemplateElement") text = node.value.cooked ?? node.value.raw;
    else if (node.type === "JSXText") text = node.value;
    if (text) found.push({ line: lineOf(node.start), text, inside: here });
    for (const key in node) if (key !== "parent" && node[key] && typeof node[key] === "object") walk(node[key], node, here);
  })(parsed.program, null, []);
  return found;
}

/** The text of every Swift string literal ("…" and """…"""), interpolations and comments left out. */
export function swiftStrings(source) {
  const found = [];
  let i = 0;
  let line = 1;
  const at = (s) => source.startsWith(s, i);
  const step = (n = 1) => {
    for (let k = 0; k < n; k++) if (source[i++] === "\n") line++;
  };
  function literal() {
    const multi = at('"""');
    const close = multi ? '"""' : '"';
    const start = line;
    step(close.length);
    let text = "";
    while (i < source.length && !at(close)) {
      if (at("\\(")) {
        // An interpolation is code: skip to its matching parenthesis (strings inside it count on their own).
        step(2);
        let depth = 1;
        while (i < source.length && depth > 0) {
          if (at('"')) literal();
          else {
            if (source[i] === "(") depth++;
            if (source[i] === ")") depth--;
            step();
          }
        }
        text += " ";
      } else if (source[i] === "\\") {
        text += source[i + 1] === "n" ? "\n" : source[i + 1];
        step(2);
      } else if (!multi && source[i] === "\n") break;
      else {
        text += source[i];
        step();
      }
    }
    step(close.length);
    found.push({ line: start, text, inside: [] });
  }
  while (i < source.length) {
    if (at("//")) while (i < source.length && source[i] !== "\n") step();
    else if (at("/*")) {
      while (i < source.length && !at("*/")) step();
      step(2);
    } else if (at('"')) literal();
    else step();
  }
  return found;
}

function scan() {
  const hits = [];
  let scanned = 0;
  const check = (path, strings) => {
    const file = relative(ROOT, path).split("\\").join("/");
    scanned++;
    for (const { line, text, inside } of strings)
      if (GENDERED.test(text) && !allowed(file, inside)) hits.push(`${file}:${line}: ${text.replace(/\s+/g, " ").trim().slice(0, 120)}`);
  };
  for (const folder of ["src", "shared", "server"])
    for (const path of files(join(ROOT, folder), /\.(jsx?|mjs)$/)) check(path, jsStrings(path, readFileSync(path, "utf8")));
  for (const path of files(join(ROOT, "ios/App"), /\.swift$/)) check(path, swiftStrings(readFileSync(path, "utf8")));
  return { hits, scanned };
}

test("The scanner finds words in strings, template text and JSX, and skips comments and code", () => {
  const js = jsStrings("x.jsx", 'import she from "./his.js";\n// she says hi\nconst a = "she said";\nconst b = `for ${her} and his`;\nconst c = <p>tell her</p>;\nconst d = other.hers;');
  assert.deepEqual(js.filter((s) => GENDERED.test(s.text)).map((s) => s.line), [3, 4, 5]);
  const swift = swiftStrings('// she\nlet a = "for \\(event.hers ? "you" : "")"\nlet b = """\n  tell him\n  """\n/* his */ let c = "hello"');
  assert.deepEqual(swift.filter((s) => GENDERED.test(s.text)).map((s) => s.line), [3]);
  assert.ok(swift.some((s) => s.text === "you"), "strings inside an interpolation still count");
  assert.equal(GENDERED.test("the theme, here, other, shelf, history"), false, "only whole words");
});

test("No string the app shows assumes a gender (outside the allowlist)", () => {
  const { hits, scanned } = scan();
  assert.ok(scanned > 300, `scanned ${scanned} files`);
  assert.deepEqual(hits, [], `gendered words in app copy; say "your partner", the person's name, or they/them:\n${hits.join("\n")}`);
});

test("Every allowlist entry says why, and points at something that exists", () => {
  for (const entry of ALLOWED) {
    assert.ok(entry.why.length > 20, entry.path);
    assert.ok(statSync(join(ROOT, entry.path)), entry.path);
  }
});
