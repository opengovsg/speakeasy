import { describe, expect, test } from "bun:test";

import sanitizeHtml from "sanitize-html";

import {
  SANITIZE_HTML_ANALYSIS_OPTIONS,
  SANITIZE_HTML_DISPLAY_OPTIONS,
} from "./sanitizeHtmlConfig";

describe("SANITIZE_HTML_DISPLAY_OPTIONS", () => {
  test("keeps allowed tags", () => {
    const html =
      '<p>Hello</p><h2>Title</h2><ul><li>Item</li></ul><strong>Bold</strong><em>Italic</em><a href="https://example.com">Link</a><blockquote>Quote</blockquote><br><div>Block</div>';

    const out = sanitizeHtml(html, SANITIZE_HTML_DISPLAY_OPTIONS);
    expect(out).toContain("<p>");
    expect(out).toContain("<h2>");
    expect(out).toContain("<strong>");
    expect(out).toContain("<em>");
    expect(out).toContain("<a ");
    expect(out).toContain("href=");
    expect(out).toContain("<blockquote>");
    expect(out).toContain("<div>");
  });

  test("strips script tags", () => {
    const html = "<p>OK</p><script>alert(1)</script>";
    const out = sanitizeHtml(html, SANITIZE_HTML_DISPLAY_OPTIONS);
    expect(out).not.toContain("<script");
    expect(out).toContain("<p>");
  });

  test("strips event handlers", () => {
    const html = '<p onerror="alert(1)">OK</p>';
    const out = sanitizeHtml(html, SANITIZE_HTML_DISPLAY_OPTIONS);
    expect(out).not.toContain("onerror");
    expect(out).toContain("<p>");
  });

  test("allows only http, https, mailto on links", () => {
    const scriptUrl = ["java", "script:", "alert(1)"].join("");
    const html = `<a href="https://example.com">OK</a><a href="http://example.com">H</a><a href="mailto:a@b.co">M</a><a href="${scriptUrl}">Bad</a>`;
    const out = sanitizeHtml(html, SANITIZE_HTML_DISPLAY_OPTIONS);
    expect(out).toContain("https://example.com");
    expect(out).toContain("http://example.com");
    expect(out).toContain("mailto:a@b.co");
    expect(out).not.toContain(["java", "script:"].join(""));
  });

  test("strips tags outside the allowlist", () => {
    const html = "<p>OK</p><table><tr><td>Cell</td></tr></table>";
    const out = sanitizeHtml(html, SANITIZE_HTML_DISPLAY_OPTIONS);
    expect(out).toContain("<p>");
    expect(out).not.toContain("<table");
  });
});

describe("SANITIZE_HTML_ANALYSIS_OPTIONS", () => {
  test("keeps allowed structural tags", () => {
    const html = "<p>Hello</p><h1>Title</h1><ul><li>Item</li></ul><div>Block</div>";
    const out = sanitizeHtml(html, SANITIZE_HTML_ANALYSIS_OPTIONS);
    expect(out).toContain("<p>");
    expect(out).toContain("<h1>");
    expect(out).toContain("<ul>");
    expect(out).toContain("<li>");
    expect(out).toContain("<div>");
  });

  test("strips script tags", () => {
    const html = "<p>OK</p><script>alert(1)</script>";
    const out = sanitizeHtml(html, SANITIZE_HTML_ANALYSIS_OPTIONS);
    expect(out).not.toContain("<script");
    expect(out).toContain("<p>");
  });

  test("strips event handlers", () => {
    const html = '<p onclick="evil()">OK</p>';
    const out = sanitizeHtml(html, SANITIZE_HTML_ANALYSIS_OPTIONS);
    expect(out).not.toContain("onclick");
  });

  test("strips tags outside the allowlist", () => {
    const html = "<p>OK</p><table><tr><td>Cell</td></tr></table>";
    const out = sanitizeHtml(html, SANITIZE_HTML_ANALYSIS_OPTIONS);
    expect(out).toContain("<p>");
    expect(out).not.toContain("<table");
  });
});
