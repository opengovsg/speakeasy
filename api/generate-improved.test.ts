import { describe, test, expect } from "bun:test";
import { extractPlainText } from "./generate-improved";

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
      "item1 item2 item3",
    );
  });
});
