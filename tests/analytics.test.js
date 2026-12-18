import { test } from "node:test";
import assert from "node:assert/strict";
import { summariseRepos, repoHealth, sortRepos, toMarkdownReport } from "../src/analytics.js";

const NOW = new Date("2026-12-16T00:00:00Z");
const REPOS = [
  { name: "a", description: "A tool", language: "TypeScript", stargazers_count: 10,
    forks_count: 2, open_issues_count: 1, topics: ["cli"],
    created_at: "2025-01-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z",
    html_url: "https://github.com/x/a" },
  { name: "b", description: "", language: "TypeScript", stargazers_count: 0,
    forks_count: 0, open_issues_count: 0, topics: [],
    created_at: "2024-01-01T00:00:00Z", updated_at: "2024-06-01T00:00:00Z",
    html_url: "https://github.com/x/b" },
  { name: "c", description: "Web app", language: "Vue", stargazers_count: 3,
    forks_count: 1, open_issues_count: 0, topics: ["web"],
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z",
    html_url: "https://github.com/x/c" },
];

test("summarises stars, languages and coverage", () => {
  const s = summariseRepos(REPOS, NOW);
  assert.equal(s.total, 3);
  assert.equal(s.stars, 13);
  assert.equal(s.topLanguages[0].name, "TypeScript");
  assert.equal(s.descriptionCoverage, 67);
  assert.equal(s.topRepos[0].name, "a");
  assert.ok(s.health > 50);
});

test("empty profile is safe", () => {
  const s = summariseRepos([], NOW);
  assert.equal(s.health, 0);
  assert.deepEqual(s.topLanguages, []);
});

test("repo health rewards documented, recent repos", () => {
  assert.ok(repoHealth(REPOS[0], NOW) > repoHealth(REPOS[1], NOW));
});

test("markdown report includes key figures", () => {
  const report = toMarkdownReport("x", summariseRepos(REPOS, NOW));
  assert.match(report, /RepoPulse report: x/);
  assert.match(report, /TypeScript: 2 repos/);
});

test("summarise handles an empty repository list", () => {
  const s = summariseRepos([]);
  assert.equal(s.total, 0);
  assert.equal(s.health, 0);
  assert.deepEqual(s.topLanguages, []);
});

test("repoHealth rewards description, topics and stars", () => {
  const bare = { description: "", topics: [], stargazers_count: 0, updated_at: new Date().toISOString() };
  const rich = { description: "A useful tool", topics: ["a", "b", "c"], stargazers_count: 50, updated_at: new Date().toISOString() };
  assert.ok(repoHealth(rich) > repoHealth(bare));
  assert.ok(repoHealth(rich) <= 100);
});

test("sortRepos sorts by stars, recency and health without mutating input", () => {
  const names = (mode) => sortRepos(REPOS, mode, NOW).map((r) => r.name);
  assert.deepEqual(names("stars"), ["a", "c", "b"]);
  assert.deepEqual(names("updated"), ["a", "c", "b"]);
  assert.equal(names("health")[0], "a");
  assert.deepEqual(names("unknown"), names("stars"));
  assert.deepEqual(REPOS.map((r) => r.name), ["a", "b", "c"]);
});

test("sortRepos treats missing or invalid updated_at as oldest, ties break by name", () => {
  const base = { description: "Tool", language: "JavaScript", topics: ["cli"],
    stargazers_count: 5, forks_count: 0, open_issues_count: 0 };
  const repos = [
    { ...base, name: "beta" },                                            // missing date
    { ...base, name: "zeta", updated_at: "2026-12-01T00:00:00Z" },       // valid, recent
    { ...base, name: "alpha", updated_at: "not-a-date" },                 // invalid date
  ];
  const names = (mode) => sortRepos(repos, mode, NOW).map((r) => r.name);
  // Recency: valid date first; missing/invalid are oldest and tie-break by name.
  assert.deepEqual(names("updated"), ["zeta", "alpha", "beta"]);
  // Equal stars: same recency tie-break applies.
  assert.deepEqual(names("stars"), ["zeta", "alpha", "beta"]);
  // Health: zeta earns recency points; alpha and beta tie on health, then name.
  assert.deepEqual(names("health"), ["zeta", "alpha", "beta"]);
  assert.deepEqual(repos.map((r) => r.name), ["beta", "zeta", "alpha"]);
});
