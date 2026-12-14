import { describe, expect, it } from "vitest";
import { sanitizeSvgContent } from "./svg-sanitizer";

describe("sanitizeSvgContent", () => {
  it("strips script tags, event handlers, and javascript URIs while preserving valid TIU SVG", () => {
    const dirty = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" onload="alert(1)">
        <script>alert('xss')</script>
        <circle cx="50" cy="50" r="30" onclick="evil()" fill="blue" />
        <a href="javascript:alert(1)"><text x="10" y="20">TIU</text></a>
      </svg>
    `;
    const clean = sanitizeSvgContent(dirty);

    expect(clean).toContain("<svg");
    expect(clean).toContain("<circle");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onload");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
  });

  it("throws on non-SVG content", () => {
    expect(() => sanitizeSvgContent("<div>not svg</div>")).toThrow();
  });
});
