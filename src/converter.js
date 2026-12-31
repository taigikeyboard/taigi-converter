import { isPojSpelled, isStopTone, isTlSpelled, normalizeToTl, parseSyllable, splitInitialFinal, stripToneMark } from "./phonetics.js";
import { toTl } from "./tl.js";
import { toPoj, toPojTrad } from "./poj.js";
import { fromZhuyin, isZhuyin, isZhuyinPunctOnly, pairStraightQuotes, toZhuyin } from "./zhuyin.js";
import { fromBraille, isBraille, toBraille } from "./braille.js";
import { segmentWords } from "./segmenter.js";

const SYSTEMS = new Set(["auto", "tl", "poj", "zhuyin", "braille"]);
const TARGETS = new Set(["tl", "tl-trad", "poj", "poj-trad", "zhuyin", "braille"]);

function pojAssembler(target) {
  return target === "poj-trad" ? toPojTrad : toPoj;
}

const SYLLABLE_RE = /([\p{Script=Latin}\p{M}ⁿᴺ]+[0-9]?)/gu;
const POJ_NASAL_AFTER_H_RE = /h[\u207f\u1d3a][0-9]?$/i;
const TPS_PUNCT_CLASS = "。，、？！；：．「」『』～［］｛｝〈〉（）《》【】—…";
const TPS_PUNCT_RE = new RegExp(`([${TPS_PUNCT_CLASS}]+)`);
const TPS_PUNCT_ONLY_RE = new RegExp(`^[${TPS_PUNCT_CLASS}]+$`);
const ZHUYIN_TOKEN_SPLIT_RE = new RegExp(`([${TPS_PUNCT_CLASS}\\u201c\\u201d\\u2018\\u2019\\u00b7,.?!;:~\\[\\]{}<>()"]+)`);

export function convert(text, source, target) {
  if (!SYSTEMS.has(source)) throw new Error(`Unknown source system: ${source}`);
  if (!TARGETS.has(target)) throw new Error(`Unknown target system: ${target}`);
  if (source === target) return text;
  if (source === "auto") {
    if (isZhuyin(text)) return convert(text, "zhuyin", target);
    if (isBraille(text)) return convert(text, "braille", target);
    if (isZhuyinPunctOnly(text)) {
      if (target === "zhuyin") return text;
      return convert(text, "zhuyin", target);
    }
    if (target === "poj" || target === "poj-trad") {
      return assembleSyllables(text, pojAssembler(target), (match) => ({
        keepTlEng: isTlSpelled(match) && !isPojSpelled(match),
      }));
    }
    return convert(detectToTl(text), "tl", target);
  }
  if (target === "tl-trad") {
    const tlText = source === "tl" ? assembleSyllables(text, toTl, () => ({ keepTlEng: true })) : convert(text, source, "tl");
    return toTlTrad(tlText);
  }
  if (source === "zhuyin") {
    const numbered = segmentWords(fromZhuyin(text));
    if (target === "braille") return toBraille(numbered);
    return toToneMark(numbered, target, { keepTlEng: true });
  }

  if (source === "braille") {
    const numbered = fromBraille(text);
    if (target === "tl") return toToneMark(numbered, "tl");
    return convert(numbered, "tl", target);
  }

  if (target === "braille") {
    const tlText = source === "poj" ? convert(text, "poj", "tl") : text;
    return toBraille(toToneNumber(tlText));
  }

  if (target === "zhuyin") {
    const tlText = source === "poj" ? convert(text, "poj", "tl") : text;
    const numbered = pairStraightQuotes(toToneNumber(tlText));
    return numbered.split("\n").map(line => {
      const parts = [];
      line.replaceAll(", \u201c", "\uff1a \u300c").split(" ").forEach(word => {
        word.split("--").forEach((segment, k) => {
          segment.split("-").forEach(t => {
            if (!t) return;
            t.split(ZHUYIN_TOKEN_SPLIT_RE).forEach(piece => {
              if (!piece) return;
              const neutral = k > 0 && /\p{L}/u.test(piece);
              const tps = toZhuyin((neutral ? "--" : "") + piece).trimEnd();
              tps.split(TPS_PUNCT_RE).forEach(s => {
                const trimmed = s.trimEnd();
                if (trimmed) parts.push(trimmed);
              });
            });
          });
        });
      });
      let out = "";
      for (let i = 0; i < parts.length; i++) {
        if (
          i > 0 &&
          !TPS_PUNCT_ONLY_RE.test(parts[i - 1]) &&
          !TPS_PUNCT_ONLY_RE.test(parts[i]) &&
          parts[i - 1] !== '"' &&
          parts[i] !== '"'
        ) {
          out += " ";
        }
        out += parts[i];
      }
      return out;
    }).join("\n");
  }

  const assembler = target === "tl" ? toTl : pojAssembler(target);
  return assembleSyllables(text, assembler, () => ({ keepTlEng: source === "tl" }));
}

export function toToneNumber(text) {
  const decomposed = text.normalize("NFD");
  const result = [];
  let i = 0;
  while (i < decomposed.length) {
    const ch = decomposed[i];
    if (/\p{L}/u.test(ch) || ch === "\u0358" || ch === "\u207f" || ch === "\u1d3a") {
      const syllableStart = i;
      while (i < decomposed.length && (
        /\p{L}/u.test(decomposed[i]) ||
        /^\p{M}/u.test(decomposed[i]) ||
        decomposed[i] === "\u0358" || decomposed[i] === "\u207f" || decomposed[i] === "\u1d3a"
      )) { i++; }
      if (i < decomposed.length && /[0-9]/.test(decomposed[i])) {
        result.push(decomposed.slice(syllableStart, i + 1));
        i++;
        continue;
      }
      const chunk = decomposed.slice(syllableStart, i);
      const nfcChunk = chunk.normalize("NFC");
      const [bare, tone] = stripToneMark(nfcChunk);
      if (tone) {
        result.push(bare.normalize("NFC") + tone);
      } else {
        const bareNfc = bare.normalize("NFC");
        try {
          const [, final] = splitInitialFinal(normalizeToTl(bareNfc.toLowerCase()));
          result.push(bareNfc + (isStopTone(final) ? "4" : "1"));
        } catch {
          result.push(bareNfc);
        }
      }
    } else {
      result.push(decomposed[i]);
      i++;
    }
  }
  return result.join("");
}

export function toToneNumberAscii(text) {
  return toToneNumber(text)
    .replaceAll("o͘", "oo")
    .replaceAll("O͘", "OO")
    .replaceAll("ⁿ", "nn")
    .replaceAll("ᴺ", "NN");
}

export function toTlTrad(text) {
  return text.normalize("NFD")
    .replace(/nn(?!\p{M}?g)/giu, (m) => (m[0] === "N" ? "\u1d3a" : "\u207f"))
    .replace(/(o)([\u0301\u0300\u0302\u030c\u0304\u030d\u030b\u0306]?)o/gi, "$1$2\u0358")
    .normalize("NFC");
}

export function toAscii(text, system = "poj") {
  const dotted = system === "poj-trad" ? { o: "ou", O: "OU" } : { o: "oo", O: "OO" };
  const letters = {
    ...dotted, e: "ee", E: "EE",
    "u\u0324": "ir", "U\u0324": "IR", "o\u0324": "er", "O\u0324": "ER",
  };
  return text.normalize("NFD")
    .replace(/([uUoO]\u0324)(\p{M}?)|([oOeE])(\p{M}?)\u0358/gu, (_, vowel, mark, dottedVowel, dottedMark) => {
      const [first, second] = letters[vowel ?? dottedVowel];
      return first + (mark ?? dottedMark) + second;
    })
    .replaceAll("\u207f", "nn")
    .replaceAll("\u1d3a", "NN")
    .normalize("NFC");
}

export function toToneMark(text, system = "tl", options = {}) {
  const assembler = system === "tl" ? toTl : pojAssembler(system);
  return assembleSyllables(text, assembler, (match) => ({
    keepTlEng: options.keepTlEng ?? (system === "tl" && !isPojSpelled(match)),
  }), /[0-9]$/);
}

export function detectToTl(text) {
  return assembleSyllables(text, toTl, (match) => ({
    keepTlEng: isTlSpelled(match) && !isPojSpelled(match),
  }));
}

function assembleSyllables(text, assembler, parseOptionsFor, only = /./) {
  return text.replace(SYLLABLE_RE, (match) => {
    if (!only.test(match)) return match;
    try {
      const [initial, final, tone] = parseSyllable(match, parseOptionsFor(match));
      const pojOpts = POJ_NASAL_AFTER_H_RE.test(match) ? { nasalAfterH: true } : undefined;
      return applyCase(assembler(initial, final, tone, pojOpts), detectCase(match));
    } catch {
      return match;
    }
  });
}

function detectCase(text) {
  const alpha = [...text].filter(c => /\p{L}/u.test(c)).join("");
  if (!alpha) return "lower";
  if (alpha === alpha.toUpperCase()) return "upper";
  if (alpha[0] === alpha[0].toUpperCase()) return "title";
  return "lower";
}

function applyCase(text, caseType) {
  if (caseType === "upper") return text.toUpperCase().replaceAll("\u207f", "\u1d3a");
  if (caseType === "title") return text ? text[0].toUpperCase() + text.slice(1) : text;
  return text;
}
