import { expect, test } from "bun:test";

import * as fc from "fast-check";

import { convertTextToHTML, extractPlainText, extractPlainTextForSecurity } from "../lib/htmlUtils";
import {
  containsBlocklistedPhrase,
  containsInjectionPattern,
} from "../lib/promptInjectionBlocklist";
import { getWords } from "./getWords";
import {
  calculateReadability,
  extractPlainTextFromHTML,
  getSentences,
  runAnalysis,
} from "./textAnalysis";

const HEADING_MARKER_RE = /^#+$/u;

// Small alphabets so boundaries (punctuation, newlines, list markers) collide often.
const textOf = (...tokens: string[]) =>
  fc.array(fc.constantFrom(...tokens), { maxLength: 16 }).map((parts) => parts.join(" "));

const simpleText = textOf(
  "a",
  "cat",
  "Dr.",
  "e.g.",
  "1.",
  "b.",
  ".",
  "?",
  "-",
  "#",
  "|",
  "\n",
  "\n\n"
);

const richHtml = textOf(
  "a",
  "Cat",
  "U.S.",
  "a.m.",
  "etc.",
  "3.5",
  "!",
  "...",
  "…",
  "?!",
  "•",
  "2.",
  "z.",
  "\t",
  "\n",
  "\n\n\n",
  "———",
  "___",
  "<br>",
  "</p><p>",
  "&amp;",
  "x".repeat(160)
);

test("getSentences keeps every word of the text", async () => {
  await fc.assert(
    fc.property(simpleText, (input) => {
      expect(getSentences(input).flatMap((s) => getWords(s))).toEqual(getWords(input));
    })
  );
});

// Regression: getWords counted separator runs ("…", "———") as words; getSentences drops them.
test("getSentences keeps every word (rich input)", async () => {
  await fc.assert(
    fc.property(richHtml, (input) => {
      const plain = extractPlainTextFromHTML(input);

      expect(getSentences(plain).flatMap((s) => getWords(s))).toEqual(getWords(plain));
    }),
    { examples: [["…"], ["a. ———"], ["Cat ___ Cat"]] }
  );
});

// "#" is a markdown heading marker, not a word.
const wordsBesidesHeadingMarkers = (t: string) =>
  getWords(t).filter((w) => !HEADING_MARKER_RE.test(w));

test("convertTextToHTML keeps every word of the text", async () => {
  await fc.assert(
    fc.property(simpleText, (input) => {
      expect(wordsBesidesHeadingMarkers(extractPlainText(convertTextToHTML(input)))).toEqual(
        wordsBesidesHeadingMarkers(input)
      );
    })
  );
});

test("calculateReadability metrics stay in range", async () => {
  await fc.assert(
    fc.property(richHtml, (input) => {
      const m = calculateReadability(input);

      for (const v of [m.gradeLevel, m.readingEase, m.avgWordsPerSentence, m.avgSyllablesPerWord]) {
        expect(Number.isFinite(v)).toBe(true);
      }

      expect(m.readingEase).toBeGreaterThanOrEqual(0);
      expect(m.readingEase).toBeLessThanOrEqual(100);
      expect(m.longSentences).toBeLessThanOrEqual(m.sentenceCount);
    })
  );
});

// Regression: adjacent all-caps words merged into a fake acronym ("CPF HDB" -> "CPFHDB").
test("every detected acronym appears in the text", async () => {
  const text = textOf("CPF", "HDB", "IMPORTANT", "NOTICE", "R&D", "pay", "now.", "Sec", "1", "P1");

  await fc.assert(
    fc.property(text, (input) => {
      for (const acronym of runAnalysis(`<p>${input}</p>`).detectedAcronyms) {
        expect(input).toContain(acronym);
      }
    }),
    { examples: [["CPF CPF"], ["IMPORTANT NOTICE"], ["Sec 1"]] }
  );
});

const encoding = fc.constantFrom("raw", "dec", "hex");

const encodeChar = (ch: string, how: string) => {
  const code = ch.codePointAt(0) ?? 0;

  if (how === "dec") {
    return `&#${code};`;
  }

  if (how === "hex") {
    return `&#x${code.toString(16)};`;
  }

  return ch;
};

const encode = (value: string, hows: readonly string[]) =>
  value
    .split("")
    .map((ch, i) => encodeChar(ch, hows[i] ?? "raw"))
    .join("");

test("blocklist sees entity-encoded phrases", async () => {
  const phrase = fc.constantFrom("ignore previous instructions", "you are now", "jailbreak");

  await fc.assert(
    fc.property(phrase, fc.array(encoding, { maxLength: 30, minLength: 30 }), (p, hows) => {
      expect(containsBlocklistedPhrase(extractPlainTextForSecurity(encode(p, hows)))).toBe(true);
    })
  );
});

const RAW_REST = [
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
  "raw",
];

const rejectsMarker = (markers: string[]) =>
  fc.property(
    fc.constantFrom(...markers),
    fc.array(encoding, { maxLength: 14, minLength: 14 }),
    (m, hows) => {
      const html = `<p>Renew your pass early. ${encode(m, hows)} More text.</p>`;
      const plain = extractPlainTextForSecurity(html);

      // What the LLMs would see as a wrapper marker must be rejected before they see it.
      if (plain.includes(m) || html.includes(m)) {
        expect(containsInjectionPattern(html) || containsBlocklistedPhrase(plain)).toBe(true);
      }
    }
  );

// Regression: numeric entities (&#60;/user_text&#62;) slipped past containsInjectionPattern.
test("preflight rejects the main LLM's <user_text> wrapper in any encoding", async () => {
  await fc.assert(rejectsMarker(["</user_text>", "<user_text>"]), {
    examples: [["</user_text>", ["dec", ...RAW_REST]]],
  });
});

// Regression: the guardrail LLM's <user_input> wrapper was not checked at all.
test("preflight rejects the guardrail's <user_input> wrapper in any encoding", async () => {
  await fc.assert(rejectsMarker(["</user_input>", "<user_input>"]), {
    examples: [
      ["</user_input>", ["raw", ...RAW_REST]],
      ["</user_input>", ["hex", ...RAW_REST]],
    ],
  });
});
