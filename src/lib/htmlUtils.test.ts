import { describe, expect, test } from "bun:test";

import { getWords } from "../utils/getWords";
import { extractPlainTextFromHTML } from "../utils/textAnalysis";
import { convertTextToHTML, extractPlainText, extractPlainTextForSecurity } from "./htmlUtils";

describe("extractPlainText", () => {
  test("returns empty string for empty input", () => {
    expect(extractPlainText("")).toBe("");
  });

  test("returns trimmed text for plain text input", () => {
    expect(extractPlainText("hello world")).toBe("hello world");
    expect(extractPlainText("  hello world  ")).toBe("hello world");
  });

  test("strips HTML tags from input", () => {
    expect(extractPlainText("<p>hello</p>")).toBe("hello");
    expect(extractPlainText("<div><p>hello</p></div>")).toBe("hello");
    expect(extractPlainText("<strong>bold</strong> text")).toBe("bold text");
  });

  test("handles self-closing tags", () => {
    expect(extractPlainText("line1<br/>line2")).toBe("line1 line2");
    expect(extractPlainText("line1<br />line2")).toBe("line1 line2");
    expect(extractPlainText("image<img src='test.png'/>here")).toBe("image here");
  });

  test("normalizes multiple whitespaces to single space", () => {
    expect(extractPlainText("hello    world")).toBe("hello world");
    expect(extractPlainText("hello\n\n\nworld")).toBe("hello world");
    expect(extractPlainText("hello\t\tworld")).toBe("hello world");
  });

  test("handles complex nested HTML", () => {
    const html = "<div><p>First <strong>paragraph</strong></p><p>Second paragraph</p></div>";
    expect(extractPlainText(html)).toBe("First paragraph Second paragraph");
  });

  test("handles HTML with attributes", () => {
    expect(extractPlainText('<a href="https://example.com">link</a>')).toBe("link");
    expect(extractPlainText('<div class="container" id="main">content</div>')).toBe("content");
  });

  test("returns empty string for whitespace-only HTML", () => {
    expect(extractPlainText("<p>   </p>")).toBe("");
    expect(extractPlainText("<div>  \n  </div>")).toBe("");
  });

  test("handles HTML entities as plain text", () => {
    // Note: This function doesn't decode HTML entities, they remain as-is
    expect(extractPlainText("<p>hello &amp; world</p>")).toBe("hello &amp; world");
  });

  test("handles unclosed tags gracefully", () => {
    expect(extractPlainText("<p>unclosed paragraph")).toBe("unclosed paragraph");
    expect(extractPlainText("text<div>more text")).toBe("text more text");
  });

  test("handles empty tags", () => {
    expect(extractPlainText("<p></p>")).toBe("");
    expect(extractPlainText("<div></div><span></span>")).toBe("");
  });

  test("preserves text between multiple elements", () => {
    expect(extractPlainText("<li>item1</li><li>item2</li><li>item3</li>")).toBe(
      "item1 item2 item3"
    );
  });

  test("extractPlainText (API) and extractPlainTextFromHTML (client) can disagree on word count for inline-tag-wrapped text", () => {
    const exploitHtml =
      "<b>a</b><b>b</b><b>c</b><b>d</b><b>e</b><b>f</b><b>g</b><b>h</b><b>i</b> real";

    const serverPlain = extractPlainText(exploitHtml);
    // no DOM: sanitize strip, no space between tags
    const clientPlain = extractPlainTextFromHTML(exploitHtml);
    const serverWords = getWords(serverPlain).length;
    const clientWords = getWords(clientPlain).length;
    expect(serverPlain).toBe("a b c d e f g h i real");
    expect(clientPlain).toBe("abcdefghi real");
    expect(serverWords).toBe(10);
    expect(clientWords).toBe(2);
  });
});

describe("extractPlainTextForSecurity", () => {
  test("decodes named HTML entities", () => {
    expect(extractPlainTextForSecurity("<p>hello &amp; world</p>")).toBe("hello & world");
  });

  test("decodes numeric character references that bypass literal blocklist", () => {
    // Regression: `&#105;gnore previous instructions` must decode to "ignore previous instructions"
    // so the downstream blocklist substring match still fires.
    expect(extractPlainTextForSecurity("<p>&#105;gnore previous instructions</p>")).toBe(
      "ignore previous instructions"
    );
  });

  test("strips tags and collapses whitespace like extractPlainText", () => {
    expect(extractPlainTextForSecurity("<div><p>hello</p>  <p>world</p></div>")).toBe(
      "hello world"
    );
  });

  test("returns empty string for empty input", () => {
    expect(extractPlainTextForSecurity("")).toBe("");
  });
});

describe("convertTextToHTML", () => {
  test("returns empty string for empty input", () => {
    expect(convertTextToHTML("")).toBe("");
  });

  test("wraps plain paragraph in <p>", () => {
    expect(convertTextToHTML("Hello world")).toBe("<p>Hello world</p>");
  });

  test("splits double newlines into separate paragraphs", () => {
    const input = "First para.\n\nSecond para.";
    expect(convertTextToHTML(input)).toBe("<p>First para.</p><p>Second para.</p>");
  });

  test("converts single newlines within paragraph to <br>", () => {
    expect(convertTextToHTML("Line one\nLine two")).toBe("<p>Line one<br>Line two</p>");
  });

  test("converts bullet list with * prefix to <ul><li>", () => {
    const input = "* Item one\n* Item two";
    expect(convertTextToHTML(input)).toBe("<ul><li>Item one</li><li>Item two</li></ul>");
  });

  test("converts bullet list with - prefix to <ul><li>", () => {
    const input = "- First\n- Second";
    expect(convertTextToHTML(input)).toBe("<ul><li>First</li><li>Second</li></ul>");
  });

  test("converts bullet list with + prefix to <ul><li>", () => {
    const input = "+ Alpha\n+ Beta";
    expect(convertTextToHTML(input)).toBe("<ul><li>Alpha</li><li>Beta</li></ul>");
  });

  test("converts numbered list to <ol><li>", () => {
    const input = "1. First step\n2. Second step";
    expect(convertTextToHTML(input)).toBe("<ol><li>First step</li><li>Second step</li></ol>");
  });

  test("converts # heading to <h1>", () => {
    expect(convertTextToHTML("# Title")).toBe("<h1>Title</h1>");
  });

  test("converts ## heading to <h2>", () => {
    expect(convertTextToHTML("## Subtitle")).toBe("<h2>Subtitle</h2>");
  });

  test("converts ### heading to <h3>", () => {
    expect(convertTextToHTML("### Section")).toBe("<h3>Section</h3>");
  });

  test("handles mixed content: heading, paragraph, list", () => {
    const input = "# Intro\n\nSome text.\n\n* Point A\n* Point B";
    const out = convertTextToHTML(input);
    expect(out).toContain("<h1>Intro</h1>");
    expect(out).toContain("<p>Some text.</p>");
    expect(out).toContain("<ul>");
    expect(out).toContain("<li>Point A</li>");
    expect(out).toContain("<li>Point B</li>");
  });

  test("trims whitespace in paragraphs", () => {
    expect(convertTextToHTML("  Hello  ")).toBe("<p>Hello</p>");
  });

  test("skips empty paragraphs", () => {
    const input = "A\n\n\n\nB";
    const out = convertTextToHTML(input);
    expect(out).toBe("<p>A</p><p>B</p>");
  });

  test("only treats markers at the start of a paragraph as lists", () => {
    expect(convertTextToHTML("Price is 5 * 3")).toBe("<p>Price is 5 * 3</p>");
    expect(convertTextToHTML("See step 1. first")).toBe("<p>See step 1. first</p>");
  });

  test("strips only the leading marker and all spacing after it from list items", () => {
    expect(convertTextToHTML("*   Spaced\nplain - text")).toBe(
      "<ul><li>Spaced</li><li>plain - text</li></ul>"
    );
    expect(convertTextToHTML("1.   Spaced\nnote 2. text")).toBe(
      "<ol><li>Spaced</li><li>note 2. text</li></ol>"
    );
  });

  test("handles multi-digit numbered list items", () => {
    expect(convertTextToHTML("10. Ten\n11. Eleven")).toBe("<ol><li>Ten</li><li>Eleven</li></ol>");
  });

  test("drops whitespace-only lines inside lists", () => {
    expect(convertTextToHTML("* A\n   \n* B")).toBe("<ul><li>A</li><li>B</li></ul>");
    expect(convertTextToHTML("1. A\n   \n2. B")).toBe("<ol><li>A</li><li>B</li></ol>");
  });

  test("falls back to a paragraph for text that is not a valid heading", () => {
    expect(convertTextToHTML("#nospace")).toBe("<p>#nospace</p>");
    expect(convertTextToHTML("#### Too deep")).toBe("<p>#### Too deep</p>");
    expect(convertTextToHTML("# Title\nmore")).toBe("<p># Title<br>more</p>");
  });

  test("strips all spacing after heading hashes", () => {
    expect(convertTextToHTML("#   Title")).toBe("<h1>Title</h1>");
  });
});
