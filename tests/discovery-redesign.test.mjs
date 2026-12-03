import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(join(root, path), "utf8");

test("homepage presents the redesigned visual discovery experience", () => {
  const html = read("home/index.html");
  assert.match(html, /discovery-redesign\.css/);
  assert.match(html, /class="hero-visual"/);
  assert.match(html, /class="resource-paths"/);
  assert.match(html, /Notes &amp; revision/);
  assert.match(html, /Question banks/);
  assert.match(html, /Previous-year papers/);
  for (const subject of ["Mathematics", "Physics", "Chemistry", "Biology", "History & Civics", "Geography", "English", "Computer Applications"]) {
    assert.ok(html.includes(subject), `Missing subject entry: ${subject}`);
  }
});

test("materials page keeps the existing searchable catalogue integration", () => {
  const html = read("Materials/index.html");
  assert.match(html, /discovery-redesign\.css/);
  assert.match(html, /class="materials-shortcuts"/);
  assert.match(html, /href="\?q=Notes"/);
  assert.match(html, /href="\?q=Question%20Banks"/);
  assert.match(html, /href="\?q=PYQs"/);
  assert.match(html, /href="\?q=Specimen%20Papers"/);
  assert.match(html, /src="\.\.\/index\.html\?embed=1#globalSearchWrap"/);
  assert.match(html, /data-existing-app/);
  assert.match(html, /id="frameStatus"/);
  assert.match(html, /Open full Study Vault/);
});

test("redesign retains independent-resource and publisher disclosures", () => {
  const html = read("home/index.html");
  assert.match(html, /not affiliated with or endorsed by CISCE/i);
  assert.match(html, /Published by Team MasterClass/);
  assert.match(html, /mailto:icsemasterclass@gmail\.com/);
});

test("discovery styles include responsive, focus and reduced-motion support", () => {
  const css = read("discovery-redesign.css");
  assert.match(css, /@media\s*\(max-width:\s*700px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /\.materials-shortcuts/);
  assert.match(css, /\.hero-visual/);
});
