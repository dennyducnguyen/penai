import { describe, expect, it } from "vitest";
import { landingEmbedMode, landingHeaders } from "../src/index.js";

const yt = '<iframe width="1" src="https://www.youtube.com/embed/Dd5OLC5c1ig" allowfullscreen></iframe>';

describe("landing page nhúng video", () => {
  it("trang tĩnh có YouTube: gỡ sandbox nhưng cấm JS, form và khung lạ", () => {
    const h = landingHeaders(`<html><head><script type="application/ld+json">{}</script></head><body>${yt}</body></html>`);
    const csp = h["content-security-policy"];
    expect(csp).not.toContain("sandbox");
    expect(csp).toContain("script-src 'none'");
    expect(csp).toContain("form-action 'none'");
    expect(csp).toMatch(/frame-src https:\/\/www\.youtube\.com /);
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("còn JS / onclick / form, hoặc không nhúng trình phát: vẫn cách ly, không allow-same-origin", () => {
    for (const x of ["<script>1</script>", '<a onclick="x()">a</a>', '<form action="https://a.vn"></form>']) {
      expect(landingEmbedMode(yt + x)).toBe("needs-static");
      expect(landingHeaders(yt + x)["content-security-policy"]).toMatch(/^sandbox allow-scripts(?!.*allow-same-origin)/);
    }
    expect(landingEmbedMode('<iframe src="https://evil.example/www.youtube.com/embed/x"></iframe>')).toBe("none");
    expect(landingHeaders("<html><body>x</body></html>")["content-security-policy"]).toContain("sandbox");
  });
});
