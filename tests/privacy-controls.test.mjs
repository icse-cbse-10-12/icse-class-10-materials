import test from "node:test";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(join(root, path), "utf8");

test("consent manager is present on the public, account and admin surfaces", () => {
  for (const page of ["index.html", "portal.html", "home/index.html", "Materials/index.html", "EduBot/index.html", "Settings/index.html", "StudyTools/index.html", "Privacy/index.html", "faq.html", "blog/index.html", "blog/icse-class-10-date-sheet-2027.html", "blog/icse-class-10-study-plan.html", "blog/how-to-use-icse-masterclass-study-vault.html", "404.html", "login.html", "dashboard.html", "admin-1.html", "privacy-policy.html", "terms-and-conditions.html", "cookie-policy.html", "refund-policy.html"]) {
    assert.ok(read(page).includes("consent-manager.js"), page + " must load the shared consent manager");
  }
});

test("consent manager defaults optional categories off and persists versioned preferences", () => {
  const source = read("consent-manager.js");
  assert.ok(source.includes("externalServices: false"));
  assert.ok(source.includes("analytics: false"));
  assert.ok(source.includes("version: VERSION"));
  assert.ok(source.includes("updatedAt: new Date().toISOString()"));
  assert.ok(source.includes('data-consent-action="accept"'));
  assert.ok(source.includes('data-consent-action="reject"'));
  assert.ok(source.includes('data-consent-action="customise"'));
  assert.ok(source.includes("Privacy settings"));
});

test("necessary storage remains active and optional rejection is explicit", () => {
  const source = read("consent-manager.js");
  assert.ok(source.includes("necessary: true"));
  assert.ok(source.includes('save(false, false, consent?.region || "unknown")'));
  assert.ok(source.includes('category === "necessary"'));
  const policy = read("cookie-policy.html");
  assert.ok(policy.includes("Student sign-in also remains disabled regardless of this preference"));
  assert.ok(policy.includes("Google Sheets"));
});

test("region preference is self-selected and does not infer location or legal applicability", () => {
  const source = read("consent-manager.js");
  const policy = read("cookie-policy.html");
  assert.ok(source.includes("REGION_PROFILES"));
  assert.ok(source.includes('id="icseConsentRegion"'));
  assert.ok(source.includes("region: Object.prototype.hasOwnProperty.call(REGION_PROFILES, region)"));
  assert.ok(policy.includes("self-selected"));
  assert.ok(policy.includes("does not determine whether a law applies"));
});

test("student account access is guest-only and does not load Firebase Authentication", () => {
  const login = read("login.html");
  const portal = read("portal.html");
  assert.ok(login.includes("Student accounts are temporarily unavailable"));
  assert.ok(login.includes("Continue as guest"));
  assert.doesNotMatch(login, /firebase-auth\.js|createUserWithEmailAndPassword|signInWithEmailAndPassword|signInWithPopup|<form id="authForm"/);
  assert.ok(portal.includes("Guest access is available"));
  assert.ok(portal.includes("Student account creation and sign-in are temporarily disabled"));
});

test("standalone Study Vault EduBot route does not embed the catalogue or expose a stale active-service claim", () => {
  const route = read("EduBot/index.html");
  assert.ok(route.includes("EduBot is temporarily unavailable"));
  assert.ok(route.includes("verifiable parent/guardian-consent safeguards"));
  assert.doesNotMatch(route, /<iframe|data-existing-app|edubotChatForm|api\/chat|AI-provider routing remain in effect/i);
});

test("EduBot is disabled in the student UI and no chat form or AI client is loaded", () => {
  const html = read("index.html");
  const loader = read("edubot-loader.js");
  const worker = read("worker/ai-tutor-worker.js");
  assert.ok(html.includes('id="eduBotUnavailableNotice"'));
  assert.ok(html.includes("EduBot is temporarily unavailable"));
  assert.ok(html.includes("Student questions are not forwarded to Gemini, Groq or the EduBot API"));
  assert.doesNotMatch(html, /id="edubotChatForm"|id="edubotChatInput"|id="edubotDataAcknowledgement"/);
  assert.ok(loader.includes("eduBotUnavailableNotice"));
  assert.doesNotMatch(loader, /import\(.*gemini-ai|fetch\(/);
  assert.ok(worker.includes("student privacy safeguards"));
  assert.ok(worker.includes("enabled:false,configured:false"));
});

test("student AI is described as disabled while optional Supabase remains administrator-only", () => {
  const policy = read("cookie-policy.html");
  const privacy = read("privacy-policy.html");
  const terms = read("terms-and-conditions.html");
  const consent = read("consent-manager.js");
  assert.ok(policy.includes("HTTP 503 before parsing a student message"));
  assert.ok(policy.includes("administrator-only Supabase connection"));
  assert.ok(privacy.includes("Student sign-up and sign-in are currently disabled"));
  assert.ok(privacy.includes("does not contact Google Gemini or Groq"));
  assert.ok(terms.includes("EduBot is currently unavailable"));
  assert.ok(consent.includes("student sign-in or EduBot"));
  assert.ok(consent.includes("administrator-only Supabase connection"));
});

test("account deletion function is caller-scoped and requires recent authentication", () => {
  const source = read("functions/index.js");
  assert.ok(source.includes("if (!request.auth)"));
  assert.ok(source.includes("request.auth.uid"));
  assert.ok(source.includes("auth_time"));
  assert.ok(source.includes("ageSeconds > 5 * 60"));
  assert.ok(!source.includes("request.data.uid"));
  assert.ok(!source.includes("request.data.userId"));
});

test("local student-data deletion covers dashboard and Study Tools keys", () => {
  const dashboard = read("student-dashboard.js");
  const tools = read("study-tools.js");
  assert.ok(dashboard.includes("window.clearStudyToolsData()"));
  assert.ok(dashboard.includes('localStorage.removeItem("icseMasterClassStudyToolsV1")'));
  assert.ok(tools.includes("window.clearStudyToolsData = function()"));
  assert.ok(dashboard.includes('const KEY = "icseMasterClass.studentDashboard.v1"'));
  assert.ok(dashboard.includes("state={version:1,tasks:[],sessions:[],syllabusProgress:{}}"));
  assert.ok(tools.includes("state = { ...defaults, tasks: [] }"));
  assert.ok(tools.includes("save();"));
});

test("legal and backend foundation files exist and refund model is truthful", () => {
  for (const file of ["cookie-policy.html", "refund-policy.html", "functions/package.json", "firebase.json", ".firebaserc"]) {
    assert.ok(existsSync(join(root, file)), file + " must exist");
  }
  assert.ok(read("refund-policy.html").includes("does not currently offer paid subscriptions"));
  assert.ok(read("refund-policy.html").includes("no Study Vault purchases to refund"));
});

test("Cloud Functions uses a supported Node 22 runtime and current Admin SDK", () => {
  const pkg = JSON.parse(read("functions/package.json"));
  const firebase = JSON.parse(read("firebase.json"));
  assert.equal(pkg.engines.node, "22");
  assert.equal(firebase.functions.runtime, "nodejs22");
  assert.ok(pkg.dependencies["firebase-admin"].startsWith("^14."));
  assert.ok(pkg.dependencies["firebase-functions"].startsWith("^7."));
  const workflow = read(".github/workflows/site-smoke.yml");
  assert.ok(workflow.includes("node-version: 22"));
  assert.ok(workflow.includes("node-version: 24"));
});

test("deployment instructions explicitly distinguish source from deployed backend", () => {
  const doc = read("docs/ACCOUNT-DELETION-DEPLOYMENT.md");
  assert.ok(doc.includes("not a deployed backend"));
  assert.ok(doc.includes("Verify the deployed function name and region"));
  assert.ok(doc.includes("Blaze plan"));
});


test("embedded documents share the saved consent API without rendering duplicate consent UI", () => {
  const source = read("consent-manager.js");
  assert.ok(source.includes("if (window.self !== window.top)"));
  assert.ok(source.includes("window.ICSEConsent = Object.freeze({ has,"));
  assert.ok(source.includes('new URL(".", scriptUrl)'));
  assert.ok(source.includes('new URL(link.getAttribute("href"), siteRoot)'));
});


test("embedded consent API follows parent-tab acceptance and revocation", () => {
  const source = read("consent-manager.js");
  const listeners = new Map();
  const emitted = [];
  const window = {
    self: {},
    top: {},
    addEventListener(type, listener) {
      const entries = listeners.get(type) || [];
      entries.push(listener);
      listeners.set(type, entries);
    },
    dispatchEvent(event) { emitted.push(event); }
  };
  const localStorage = { getItem() { return null; } };
  class CustomEvent {
    constructor(type, options = {}) { this.type = type; this.detail = options.detail; }
  }

  runInNewContext(source, { window, localStorage, CustomEvent });
  assert.equal(window.ICSEConsent.has("externalServices"), false);
  const storage = listeners.get("storage")[0];
  storage({ key: "icseMasterClassConsentV1", newValue: JSON.stringify({ version: 1, categories: { analytics: false, externalServices: true } }) });
  assert.equal(window.ICSEConsent.has("externalServices"), true);
  storage({ key: "icseMasterClassConsentV1", newValue: JSON.stringify({ version: 1, categories: { analytics: false, externalServices: false } }) });
  assert.equal(window.ICSEConsent.has("externalServices"), false);
  storage({ key: null, newValue: null });
  assert.equal(window.ICSEConsent.has("externalServices"), false);
  assert.equal(emitted.filter(event => event.type === "icse-consent-change").length, 3);
});
