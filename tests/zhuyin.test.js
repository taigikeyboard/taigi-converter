import { describe, it } from "node:test";
import { strictEqual, ok } from "node:assert";
import { fromZhuyin, isZhuyin, toZhuyin } from "../src/zhuyin.js";

describe("toZhuyin", () => {
  it("simple syllable", () => strictEqual(toZhuyin("pa1"), "\u3105\u311a "));
  it("aspirated", () => strictEqual(toZhuyin("pha1"), "\u3106\u311a "));
  it("tone 2", () => strictEqual(toZhuyin("ka2"), "\u310d\u311a\u02cb"));
  it("tone 3", () => strictEqual(toZhuyin("ka3"), "\u310d\u311a\u02ea"));
  it("tone 5", () => strictEqual(toZhuyin("ka5"), "\u310d\u311a\u02ca"));
  it("tone 7", () => strictEqual(toZhuyin("ka7"), "\u310d\u311a\u02eb"));
  it("stop tone p4", () => strictEqual(toZhuyin("kap4"), "\u310d\u311a\u31b4"));
  it("stop tone t4", () => strictEqual(toZhuyin("kat4"), "\u310d\u311a\u31b5"));
  it("stop tone k4", () => strictEqual(toZhuyin("kak4"), "\u310d\u311a\u31bb"));
  it("stop tone h4", () => strictEqual(toZhuyin("kah4"), "\u310d\u311a\u31b7"));
  it("tone p8 standard", () => strictEqual(toZhuyin("kap8"), "\u310d\u311a\u31b4\u0307"));
  it("tone p8 encode safe", () => strictEqual(toZhuyin("kap8", { encodeSafe: true }), "\u310d\u311a\u31b4\u02d9"));
  it("tone 8 non-stop", () => strictEqual(toZhuyin("a8"), "\u311a\u0307"));
  it("tone 8 non-stop encode safe", () => strictEqual(toZhuyin("a8", { encodeSafe: true }), "\u311a\u02d9"));
  it("tone 9", () => strictEqual(toZhuyin("a9"), "\u311a\u02c6"));
  it("standalone m", () => strictEqual(toZhuyin("m1"), "\u31ac "));
  it("standalone ng", () => strictEqual(toZhuyin("ng1"), "\u31ad "));
  it("nasal vowel", () => strictEqual(toZhuyin("ann1"), "\u31a9 "));
  it("multi char consonant tshi", () => strictEqual(toZhuyin("tshi1"), "\u3111\u3127 "));
  it("nasalized inn after palatalized ts", () => strictEqual(toZhuyin("tsinn5"), "\u3110\u31aa\u02ca"));
  it("nasalized inn after palatalized tsh", () => strictEqual(toZhuyin("tshinn5"), "\u3111\u31aa\u02ca"));
  it("ir vowel after ts (no palatalization)", () => strictEqual(toZhuyin("tsir7"), "\u3117\u31a8\u02eb"));
  it("ir vowel after s (no palatalization)", () => strictEqual(toZhuyin("sir7"), "\u3119\u31a8\u02eb"));
  it("ir vowel after tsh (no palatalization)", () => strictEqual(toZhuyin("tshir1"), "\u3118\u31a8 "));
  it("ir vowel after j (no palatalization)", () => strictEqual(toZhuyin("jir5"), "\u31a1\u31a8\u02ca"));
  it("ir family irinn after ts", () => strictEqual(toZhuyin("tsirinn5"), "\u3117\u31a8\u31aa\u02ca"));
  it("ir family irng after s", () => strictEqual(toZhuyin("sirng1"), "\u3119\u31a8\u3125 "));
  it("oral vowel + ng coda uses eng", () => {
    strictEqual(toZhuyin("ing1"), "\u3127\u3125 ");
    strictEqual(toZhuyin("ung1"), "\u3128\u3125 ");
    strictEqual(toZhuyin("tsung7"), "\u3117\u3128\u3125\u02eb");
    strictEqual(toZhuyin("irng1"), "\u31a8\u3125 ");
    strictEqual(toZhuyin("erng1"), "\u311c\u3125 ");
    strictEqual(toZhuyin("terng2"), "\u3109\u311c\u3125\u02cb");
    strictEqual(toZhuyin("orng1"), "\u311c\u3125 ");
    strictEqual(toZhuyin("aing1"), "\u311e\u3125 ");
    strictEqual(toZhuyin("eng1"), "\u311d\u3125 ");
    strictEqual(toZhuyin("teng2"), "\u3109\u311d\u3125\u02cb");
    strictEqual(toZhuyin("aung1"), "\u3120\u3125 ");
  });
  it("ang/ong and syllabic ng keep existing TPS finals", () => {
    strictEqual(toZhuyin("ang1"), "\u3124 ");
    strictEqual(toZhuyin("ong1"), "\u31b2 ");
    strictEqual(toZhuyin("ng5"), "\u31ad\u02ca");
    strictEqual(toZhuyin("kng1"), "\u310d\u31ad ");
  });
  it("fromZhuyin round-trips oral vowel + eng and accepts legacy ng", () => {
    strictEqual(fromZhuyin("\u3128\u3125 "), "ung1");
    strictEqual(fromZhuyin("\u311d\u3125 "), "eng1");
    strictEqual(fromZhuyin("\u311d\u31ad "), "eng1");
    strictEqual(fromZhuyin("\u3127\u31ad "), "ing1");
    strictEqual(fromZhuyin("\u3128\u31ad "), "ung1");
    strictEqual(fromZhuyin("\u31a8\u31ad "), "irng1");
    strictEqual(fromZhuyin("\u311c\u31ad "), "erng1");
    strictEqual(fromZhuyin("\u311e\u31ad "), "aing1");
    strictEqual(fromZhuyin("\u3120\u31ad "), "aung1");
  });
  it("ir vowel after k unaffected", () => strictEqual(toZhuyin("kir1"), "\u310d\u31a8 "));
  it("tone 6", () => strictEqual(toZhuyin("ka6"), "\u310d\u311a\u02c7"));
  it("punctuation comma", () => ok(toZhuyin("ka1,").includes("\uff0c")));
  it("punctuation period", () => ok(toZhuyin("ka1.").includes("\u3002")));
  it("punctuation exclamation mark", () => ok(toZhuyin("ka1!").includes("\uff01")));
  it("leading curly quote and fullwidth punctuation stripped before syllable", () => {
    strictEqual(toZhuyin("\u201clang5"), "\u300c\u310c\u3124\u02ca");
    strictEqual(toZhuyin("\u2018a1\u2019"), "\u300e\u311a \u300f");
    strictEqual(toZhuyin("\uff01a1"), "\uff01\u311a ");
    strictEqual(toZhuyin("\u3001a1"), "\u3001\u311a ");
  });
  it("comma + opening curly quote maps to colon + corner bracket", () => {
    strictEqual(toZhuyin("kong2, \u201c"), "\u310d\u31b2\u02cb\uff1a\u300c");
  });
});

describe("isZhuyin", () => {
  it("detects TPS characters", () => ok(isZhuyin("\u3105\u311a ")));
  it("rejects plain latin", () => ok(!isZhuyin("ka2")));
  it("rejects empty string", () => ok(!isZhuyin("")));
  it("detects mixed TPS and latin", () => ok(isZhuyin("abc\u3105def")));
});

describe("fromZhuyin", () => {
  it("simple syllable ka2", () => strictEqual(fromZhuyin("\u310d\u311a\u02cb"), "ka2"));
  it("tone 1 with space", () => strictEqual(fromZhuyin("\u310d\u311a "), "ka1"));
  it("tone 3", () => strictEqual(fromZhuyin("\u310d\u311a\u02ea"), "ka3"));
  it("tone 5", () => strictEqual(fromZhuyin("\u310d\u311a\u02ca"), "ka5"));
  it("tone 7", () => strictEqual(fromZhuyin("\u310d\u311a\u02eb"), "ka7"));
  it("stop tone p4", () => strictEqual(fromZhuyin("\u310d\u311a\u31b4"), "kap4"));
  it("stop tone t4", () => strictEqual(fromZhuyin("\u310d\u311a\u31b5"), "kat4"));
  it("stop tone k4", () => strictEqual(fromZhuyin("\u310d\u311a\u31bb"), "kak4"));
  it("stop tone h4", () => strictEqual(fromZhuyin("\u310d\u311a\u31b7"), "kah4"));
  it("stop tone p8 standard", () => strictEqual(fromZhuyin("\u310d\u311a\u31b4\u0307"), "kap8"));
  it("stop tone p8 encode safe", () => strictEqual(fromZhuyin("\u310d\u311a\u31b4\u02d9"), "kap8"));
  it("tone 8 non-stop", () => strictEqual(fromZhuyin("\u311a\u0307"), "a8"));
  it("tone 8 non-stop encode safe", () => strictEqual(fromZhuyin("\u311a\u02d9"), "a8"));
  it("tone 9", () => strictEqual(fromZhuyin("\u311a\u02c6"), "a9"));
  it("standalone m", () => strictEqual(fromZhuyin("\u31ac "), "m1"));
  it("standalone ng", () => strictEqual(fromZhuyin("\u31ad "), "ng1"));
  it("ng as vowel", () => strictEqual(fromZhuyin("\u31ad\u02ca"), "ng5"));
  it("nasal vowel ann", () => strictEqual(fromZhuyin("\u31a9 "), "ann1"));
  it("multi char initial tshi", () => strictEqual(fromZhuyin("\u3111\u3127 "), "tshi1"));
  it("compound vowel iau", () => strictEqual(fromZhuyin("\u3109\u3127\u3120 "), "tiau1"));
  it("multi syllable", () => strictEqual(fromZhuyin("\u3119\u3128\u02ca\u3105\u31a4\u31bb\u0307"), "su5-pek8"));
  it("punctuation comma", () => strictEqual(fromZhuyin("\u310d\u311a \uff0c"), "ka1,"));
  it("punctuation period", () => strictEqual(fromZhuyin("\u310d\u311a \u3002"), "ka1."));
  it("reverse punctuation mappings", () => {
    strictEqual(fromZhuyin("\u300c\u310c\u3124\u02ca\u300d"), "\u201clang5\u201d");
    strictEqual(fromZhuyin("\u300e\u311a \u300f\uff01\uff1b\uff1a\uff5e\uff3b\uff3d\uff5b\uff5d\u3008\u3009\uff08\uff09"), "\u2018a1\u2019!;:~[]{}<>()");
    strictEqual(fromZhuyin("\u310d\u31b2\u02cb\uff1a\u300c\u310c\u3124\u02ca"), "kong2, \u201clang5");
    strictEqual(fromZhuyin("\u311a \u3001\u31a4 "), "a1,e1");
  });
  it("newline preserved", () => strictEqual(fromZhuyin("\u310d\u311a \n\u3119\u3128\u02ca"), "ka1\nsu5"));
  it("aspirated ph", () => strictEqual(fromZhuyin("\u3106\u311a "), "pha1"));
  it("extra space between tone-marked syllables", () => strictEqual(fromZhuyin("\u310d\u311a\u02cb \u3119\u3128\u02ca"), "ka2-su5"));
  it("palatalized initial without medial i", () => strictEqual(fromZhuyin("\u3110\u31aa\u02ca"), "tsinn5"));
  it("palatalized tsh without medial i", () => strictEqual(fromZhuyin("\u3111\u31aa\u02ca"), "tshinn5"));
  it("tone 6", () => strictEqual(fromZhuyin("\u310d\u311a\u02c7"), "ka6"));
});
