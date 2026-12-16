import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findPlaceholders, formatPlaceholderReport } from "../../src/content/site-check.ts";

const real = {
  name: "Trần Minh Phúc",
  handle: "minhphuc",
  email: "hello@minhphuc.dev",
  url: "https://minhphuc.dev",
  socials: [
    { label: "GitHub", href: "https://github.com/minhphuc" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/minhphuc" },
  ],
};

describe("findPlaceholders", () => {
  it("accepts real data", () => {
    assert.deepEqual(findPlaceholders(real), []);
  });

  it("flags the template's placeholder identity", () => {
    const issues = findPlaceholders({
      name: "Your Name",
      handle: "yourname",
      email: "hello@example.com",
      url: "https://yourname.dev",
      socials: [{ label: "GitHub", href: "https://github.com/" }],
    });
    const fields = issues.map((i) => i.field);
    assert.deepEqual(fields, ["name", "handle", "email", "url", "socials.GitHub"]);
  });

  it("flags example domains in any form", () => {
    for (const email of ["you@example.com", "a@example.org", "x@yourname.dev", "me@EXAMPLE.net"]) {
      assert.equal(findPlaceholders({ ...real, email }).length, 1, email);
    }
    assert.equal(findPlaceholders({ ...real, url: "https://www.example.com" }).length, 1);
  });

  it("flags a social link that is only the network's home page", () => {
    const socials = [{ label: "Upwork", href: "https://www.upwork.com" }];
    assert.equal(findPlaceholders({ ...real, socials })[0]?.field, "socials.Upwork");
  });

  it("formats a readable report", () => {
    const report = formatPlaceholderReport(findPlaceholders({ ...real, name: "Your Name" }));
    assert.match(report, /name/);
    assert.match(report, /Your Name/);
  });
});
