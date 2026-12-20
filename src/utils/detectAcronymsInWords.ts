import { detectAcronymForm } from "./acronyms.js";
import { allWhitelistedWords } from "./allWhitelistedWords.js";

const collator = new Intl.Collator();

export const detectAcronymsInWords = (words: readonly string[]): string[] => {
  const acronyms = new Set<string>();

  for (const [i, word] of words.entries()) {
    const form = detectAcronymForm(word, allWhitelistedWords);

    if (form !== null) {
      acronyms.add(form);
    }

    if (i + 1 < words.length) {
      const pairForm = detectAcronymForm(`${word} ${words[i + 1]}`, allWhitelistedWords);

      // Pairs exist only for multi-word blacklist entries ("Sec 1"), which keep their space.
      // Any other match is two words glued together ("CPF HDB" -> "CPFHDB"), not an acronym.
      if (pairForm?.includes(" ") === true) {
        acronyms.add(pairForm);
      }
    }
  }

  const sorted = [...acronyms];
  sorted.sort(collator.compare);

  return sorted;
};
