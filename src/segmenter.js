import trie from "./dictionary.js";

function stripToneNumber(syllable) {
  return syllable.replace(/[0-9]$/, "").toLowerCase();
}

function segmentRun(syllables) {
  const result = [];
  let i = 0;

  while (i < syllables.length) {
    let node = trie;
    let bestLen = 0;
    for (let j = i; j < syllables.length; j++) {
      const key = stripToneNumber(syllables[j]);
      if (!node[key]) break;
      node = node[key];
      if ("" in node && (j - i + 1) >= 2) {
        bestLen = j - i + 1;
      }
    }

    if (bestLen > 0) {
      result.push(syllables.slice(i, i + bestLen).join("-"));
      i += bestLen;
    } else {
      result.push(syllables[i]);
      i++;
    }
  }

  return result.join(" ");
}

const OPEN_PUNCT = /^[\u201c\u2018(\[{<]$/;
const CLOSE_PUNCT = /^[\u201d\u2019)\]}>\u300d\u300f\uff09\uff3d\uff5d\u3009\u300b\u3011]$/;
const SPACE_AFTER_PUNCT = /^[,.;:?!]$/;

function segmentLine(line) {
  const tokens = [];
  let current = "";

  for (const ch of line) {
    if (/[a-zA-Z0-9]/.test(ch) || ch === "-") {
      current += ch;
    } else {
      if (current) {
        tokens.push({ type: "run", value: current });
        current = "";
      }
      tokens.push({ type: "other", value: ch });
    }
  }
  if (current) tokens.push({ type: "run", value: current });

  return tokens.map((tok, i) => {
    const prev = tokens[i - 1];
    const next = tokens[i + 1];
    if (tok.type !== "run") {
      let out = tok.value;
      if (OPEN_PUNCT.test(tok.value) && prev && prev.type === "run") {
        out = " " + out;
      }
      if (
        next &&
        (
          (SPACE_AFTER_PUNCT.test(tok.value) && (next.type === "run" || OPEN_PUNCT.test(next.value))) ||
          (CLOSE_PUNCT.test(tok.value) && ((next.type === "run" && !next.value.startsWith("-")) || OPEN_PUNCT.test(next.value)))
        )
      ) {
        out = out + " ";
      }
      return out;
    }
    return tok.value.split("--").map((part, j) => j === 0 ? segmentStressed(part) : part).join("--");
  }).join("");
}

function segmentStressed(run) {
  const syllables = run.split("-").filter(Boolean);
  if (syllables.length <= 1) return run;
  return segmentRun(syllables);
}

export function segmentWords(text) {
  let out = text.split("\n").map(segmentLine).join("\n");
  if (/[,.?;:!]/.test(out)) {
    out = out.replace(/[a-zA-Z]/, ch => ch.toUpperCase());
  }
  out = out.replace(/([.?!][\u201d\u2019)\]}]*\s+[\u201c\u2018(\[{]*)([a-zA-Z])/g, (_, pre, ch) => pre + ch.toUpperCase());
  out = out.replace(/([,:]\s+[\u201c\u2018])([a-zA-Z])/g, (_, pre, ch) => pre + ch.toUpperCase());
  return out;
}
