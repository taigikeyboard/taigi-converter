import { COMBINING_TO_TONE_NUM, COMBINING_PATTERN, TL_FINALS, TL_INITIALS } from "./tables.js";

export function parseSyllable(text, options) {
  const [bare, tone] = stripToneMark(text);
  const normalized = normalizeToTl(bare.toLowerCase(), options);
  const [initial, final] = splitInitialFinal(normalized);
  const finalTone = tone || (isStopTone(final) ? "4" : "1");
  return [initial, final, finalTone];
}

export function stripToneMark(text) {
  const decomposed = text.normalize("NFD");
  const match = decomposed.match(COMBINING_PATTERN);
  if (!match) {
    const numMatch = decomposed.match(/[1-9]$/);
    if (numMatch) {
      const bare = decomposed.slice(0, numMatch.index);
      return [bare.normalize("NFC"), numMatch[0]];
    }
    return [text.normalize("NFC"), ""];
  }
  const mark = match[0];
  const bare = decomposed.replace(mark, "");
  let toneNum;
  if (mark === "\u030b" || mark === "\u0303") {
    toneNum = "9";
  } else {
    toneNum = COMBINING_TO_TONE_NUM[mark] || "";
  }
  return [bare.normalize("NFC"), toneNum];
}

export function isStopTone(final) {
  const cleaned = final.toLowerCase().replaceAll("nn", "");
  return cleaned.endsWith("p") || cleaned.endsWith("t") || cleaned.endsWith("k") || cleaned.endsWith("h");
}

export function isPojSpelled(syllable) {
  const lowered = syllable.toLowerCase();
  const nfd = lowered.normalize("NFD");
  return lowered.startsWith("ch")
    || lowered.includes("oa")
    || lowered.includes("oe")
    || lowered.endsWith("ek")
    || lowered.includes("\u0358")
    || lowered.includes("\u207f")
    || lowered.includes("\u1d3a")
    || /[aeiounm]\u0306/.test(nfd);
}

export function isTlSpelled(syllable) {
  const nfd = syllable.toLowerCase().normalize("NFD");
  const bare = stripToneMark(syllable)[0].toLowerCase();
  return bare.startsWith("ts")
    || bare.includes("ua")
    || bare.includes("ue")
    || bare.includes("oo")
    || bare.includes("nn")
    || bare.includes("ing")
    || bare.endsWith("ik")
    || /[aeiounm]\u030b/.test(nfd);
}

export function normalizeToTl(text, { keepTlEng = false } = {}) {
  let out = text
    .replaceAll("ch", "ts")
    .replaceAll("ou", "oo")
    .replaceAll("o\u0358", "oo")
    .replaceAll("\u1e73", "ir")
    .replaceAll("o\u0324", "er")
    .replaceAll("e\u0358", "ee")
    .replaceAll("h\u207f", "nnh")
    .replaceAll("h\u1d3a", "nnh")
    .replaceAll("\u207f", "nn")
    .replaceAll("\u1d3a", "nn")
    .replaceAll("oa", "ua")
    .replaceAll("oe", "ue");
  if (!keepTlEng) {
    out = out.replaceAll("eng", "ing");
  }
  return out
    .replaceAll("ek", "ik")
    .replaceAll("oonn", "onn");
}

export function splitInitialFinal(text) {
  for (let i = 0; i <= text.length; i++) {
    const initial = text.slice(0, i);
    if (TL_INITIALS.has(initial)) {
      const final = text.slice(i);
      if (TL_FINALS.has(final)) return [initial, final];
    }
  }
  throw new Error(`Cannot parse syllable: ${text}`);
}
