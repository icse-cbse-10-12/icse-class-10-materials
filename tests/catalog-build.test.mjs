import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseCSV, buildCatalog, renderCard, formatMaterialTitle, formatMaterialSubject, deduplicateResources } from "../scripts/build-catalog.mjs";

const fixture = 'Book Name,Subject,Category,Format,Google Drive Link,File Size,Scope\n"Physics, Volume 1",Physics,Notes,PDF,https://drive.google.com/file/d/abc/view,12 MB,"Motion, force and energy"\n';

test("catalog CSV parser handles quoted commas and embedded delimiters", () => {
  const rows = parseCSV(fixture);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]["Book Name"], "Physics, Volume 1");
  assert.equal(rows[0].Scope, "Motion, force and energy");
});

test("catalog build injects safe cards, cached data, LearningResource schema and sitemap dates", async () => {
  const root = await mkdtemp(join(tmpdir(), "icse-catalog-"));
  try {
    await writeFile(join(root, "index.html"), '<p id="itemCount">0 Materials Found</p><!-- CATALOG_CARDS_START --><!-- CATALOG_CARDS_END --><!-- CATALOG_DATA_START --><!-- CATALOG_DATA_END --><!-- CATALOG_SCHEMA_START --><!-- CATALOG_SCHEMA_END -->');
    await writeFile(join(root, "sitemap.xml"), '<urlset><url><loc>https://icse-cbse-10-12.github.io/icse-class-10-materials/</loc><lastmod>2026-01-01</lastmod></url><url><loc>https://icse-cbse-10-12.github.io/icse-class-10-materials/blog/</loc><lastmod>2026-01-02</lastmod></url><url><loc>https://icse-cbse-10-12.github.io/icse-class-10-materials/faq.html</loc><lastmod>2026-01-03</lastmod></url></urlset>');
    const result = await buildCatalog({ root, csvText: fixture, now: new Date("2026-11-12T00:00:00Z") });
    const html = await readFile(join(root, "index.html"), "utf8");
    const sitemap = await readFile(join(root, "sitemap.xml"), "utf8");
    const cache = JSON.parse(await readFile(join(root, "catalog-data.json"), "utf8"));
    assert.equal(result.count, 1);
    assert.match(html, /Physics, Volume 1/);
    assert.match(html, /Direct Drive/);
    assert.match(html, /catalog-data\.json/);
    assert.equal(cache.rows.length, 1);
    assert.ok(cache.fields.includes("Book Name"));
    assert.match(html, /"@type":"LearningResource"/);
    assert.match(sitemap, /<loc>https:\/\/icse-cbse-10-12\.github\.io\/icse-class-10-materials\/<\/loc><lastmod>2026-11-12<\/lastmod>/);
    assert.match(sitemap, /<loc>https:\/\/icse-cbse-10-12\.github\.io\/icse-class-10-materials\/blog\/<\/loc><lastmod>2026-01-02<\/lastmod>/);
    assert.match(sitemap, /<loc>https:\/\/icse-cbse-10-12\.github\.io\/icse-class-10-materials\/faq\.html<\/loc><lastmod>2026-01-03<\/lastmod>/);
    const repeat = await buildCatalog({ root, csvText: fixture, now: new Date("2026-11-13T00:00:00Z") });
    assert.equal(repeat.homepageChanged, false);
    const unchanged = await readFile(join(root, "sitemap.xml"), "utf8");
    assert.match(unchanged, /<lastmod>2026-11-12<\/lastmod>/);
    const changedFixture = fixture.replace("Physics, Volume 1", "Physics, Volume 2");
    await buildCatalog({ root, csvText: changedFixture, now: new Date("2026-11-14T00:00:00Z") });
    const changed = await readFile(join(root, "sitemap.xml"), "utf8");
    assert.match(changed, /<lastmod>2026-11-14<\/lastmod>/);
    assert.match(changed, /<lastmod>2026-01-02<\/lastmod>/);
    assert.match(changed, /<lastmod>2026-01-03<\/lastmod>/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("resource cards use accurate labels for different resource formats", () => {
  const card = (format, url) => renderCard({ "Book Name": "Example", Subject: "Physics", Format: format, "Google Drive Link": url });
  assert.match(card("PDF", "https://drive.google.com/file/d/example/view"), /Open PDF/);
  assert.match(card("DOCX", "https://drive.google.com/file/d/example/view"), /Open Resource/);
  assert.match(card("Image", "https://example.org/image"), /Open Resource/);
  assert.match(card("Video", "https://example.org/video"), /Open Resource/);
  assert.match(card("", "https://example.org/file.pdf"), /Open PDF/);
  assert.match(card("", "https://example.org/resource"), /Open Resource/);
  assert.doesNotMatch(renderCard({ "Book Name":"Unknown size", Subject:"Physics", Format:"PDF", "File Size":"Size not listed", "Google Drive Link":"https://drive.google.com/file/d/x/view" }), /Size not listed/);
});

test("catalog cache retains all source rows while prerendered cards remove only exact duplicates", async () => {
  const root = await mkdtemp(join(tmpdir(), "icse-catalog-source-rows-"));
  try {
    await writeFile(join(root, "index.html"), '<p id="itemCount">0 Materials Found</p><span>Loading the materials catalogue…</span><!-- CATALOG_CARDS_START --><!-- CATALOG_CARDS_END --><!-- CATALOG_DATA_START --><!-- CATALOG_DATA_END --><!-- CATALOG_SCHEMA_START --><!-- CATALOG_SCHEMA_END -->');
    await writeFile(join(root, "sitemap.xml"), '<urlset><url><loc>https://icse-cbse-10-12.github.io/icse-class-10-materials/</loc><lastmod>2026-01-01</lastmod></url></urlset>');
    const csv = [
      'Book Name,Subject,Category,Format,Google Drive Link',
      'Chemistry Notes,Chemistry,Notes,PDF,https://drive.google.com/file/d/one/view',
      'Chemistry Notes,Chemistry,Notes,PDF,https://drive.google.com/file/d/one/view',
      'Chemistry Notes,Chemistry,Notes,PDF,https://drive.google.com/file/d/two/view'
    ].join("\n");
    const result = await buildCatalog({ root, csvText: csv, now: new Date("2026-11-28T00:00:00Z") });
    const cache = JSON.parse(await readFile(join(root, "catalog-data.json"), "utf8"));
    const html = await readFile(join(root, "index.html"), "utf8");
    const urlIndex = cache.fields.indexOf("Google Drive Link");
    assert.equal(result.count, 3);
    assert.equal(result.uniqueCount, 2);
    assert.equal(cache.rows.length, 3, "the JSON cache must retain every published source row");
    assert.deepEqual(cache.rows.map(row => row[urlIndex]), [
      "https://drive.google.com/file/d/one/view",
      "https://drive.google.com/file/d/one/view",
      "https://drive.google.com/file/d/two/view"
    ]);
    assert.equal((html.match(/mc-prerendered-row/g) || []).length, 2);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("empty catalog input is rejected without replacing existing content", async () => {
  await assert.rejects(() => buildCatalog({ root: tmpdir(), csvText: "" }), /no material rows/);
});


test("catalogue card titles are readable and known spelling errors are corrected", () => {
  assert.equal(formatMaterialTitle("CHEMISTRY_most_likely_ICSE_question_Bank_class_10_chemistry_Gurukul(2025).pdf"), "Chemistry Most Likely ICSE Question Bank Class 10 Chemistry Gurukul (2025)");
  assert.equal(formatMaterialTitle("mole concept and dtoichiometry numericals.pdf"), "Mole Concept and Stoichiometry Numericals");
  assert.equal(formatMaterialTitle("Notes by Vastal.pdf"), "Notes by Vatsal");
});

test("multi-subject rows collapse to one compact subject label", () => {
  assert.equal(formatMaterialSubject("Physics, Chemistry, Biology"), "Physics, Chemistry, Biology");
  assert.equal(formatMaterialSubject("English Paper 1, English Paper 2, Mathematics, Physics, Chemistry"), "All Subjects (5)");
});

test("duplicate rows collapse only when their source URL and metadata match", () => {
  const row = { "Book Name":"Entire Chemistry MCQ 2026 by Sir Tarun Rupani.pdf", Subject:"Chemistry", Category:"MCQ", Edition:"2026", Publisher:"Sir Tarun Rupani", Format:"PDF", Scope:"Full chapter", "Google Drive Link":"https://drive.google.com/file/d/shared/view" };
  const mirror = { ...row, "Google Drive Link":"https://drive.google.com/file/d/other/view" };
  const otherFormat = { ...row, Format:"DOCX", "Google Drive Link":"https://drive.google.com/file/d/docx/view" };
  const differentLecture = { ...row, "Lecture Link":"https://youtube.com/watch?v=example" };
  const unique = deduplicateResources([row, { ...row }, mirror, otherFormat, differentLecture]);
  assert.equal(unique.length, 4);
  assert.equal(unique[0]["Google Drive Link"], row["Google Drive Link"]);
  assert.equal(unique[1]["Google Drive Link"], mirror["Google Drive Link"]);
  assert.equal(unique[2].Format, "DOCX");
  assert.equal(unique[3]["Lecture Link"], differentLecture["Lecture Link"]);
});

test("prerendered catalogue is limited to twelve compact cards", async () => {
  const root = await mkdtemp(join(tmpdir(), "icse-catalog-mobile-"));
  try {
    await writeFile(join(root, "index.html"), '<p id="itemCount">0 Materials Found</p><!-- CATALOG_CARDS_START --><!-- CATALOG_CARDS_END --><!-- CATALOG_DATA_START --><!-- CATALOG_DATA_END --><!-- CATALOG_SCHEMA_START --><!-- CATALOG_SCHEMA_END -->');
    await writeFile(join(root, "sitemap.xml"), '<urlset><url><loc>https://icse-cbse-10-12.github.io/icse-class-10-materials/</loc><lastmod>2026-01-01</lastmod></url></urlset>');
    const rows = Array.from({ length: 16 }, (_, i) => `Book ${i+1},Physics,Notes,PDF,https://drive.google.com/file/d/${i+1}/view,,`).join("\n");
    const result = await buildCatalog({ root, csvText: "Book Name,Subject,Category,Format,Google Drive Link,File Size,Scope\n" + rows, now: new Date("2026-11-18T00:00:00Z") });
    const html = await readFile(join(root, "index.html"), "utf8");
    assert.equal(result.prerendered, 12);
    assert.equal((html.match(/mc-prerendered-row/g) || []).length, 12);
  } finally { await rm(root, { recursive: true, force: true }); }
});
