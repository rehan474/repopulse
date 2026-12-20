import { summariseRepos, repoHealth, sortRepos, toMarkdownReport } from "./src/analytics.js?v=20261221";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let currentUser = "rehan474";
let summary = null;
let currentRepos = [];

function bar(label, pct, value) {
  return `<div class="bar-row"><span>${esc(label)}</span>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, pct)}%"></div></div>
    <span>${esc(value)}</span></div>`;
}

function renderRepoCards() {
  const mode = $("repoSort")?.value ?? "stars";
  $("repoCards").innerHTML = sortRepos(currentRepos, mode).slice(0, 8).map((r) => {
    const health = repoHealth(r);
    const cls = health >= 70 ? "good" : health >= 40 ? "mid" : "low";
    return `<article class="repo-card">
      <h3><a href="${esc(r.html_url)}" target="_blank" rel="noopener">${esc(r.name)}</a></h3>
      <p>${esc(r.description) || "No description yet — add one to improve discoverability."}</p>
      <div class="repo-meta"><span>${esc(r.language) || "—"}</span><span>⭐ ${r.stargazers_count ?? 0}</span>
      <span>⑂ ${r.forks_count ?? 0}</span><span class="badge ${cls}">health ${health}</span></div>
      <div class="repo-meta"><span>Updated ${new Date(r.updated_at).toLocaleDateString("en-GB")}</span></div>
    </article>`;
  }).join("") || "<p>No public repositories found.</p>";
}

function render(user, repos) {
  currentRepos = repos;
  summary = summariseRepos(repos);
  $("healthScore").textContent = summary.health;
  $("healthRing").style.strokeDashoffset = 327 - (327 * summary.health) / 100;
  $("avatar").src = user.avatar_url;
  $("profileName").textContent = user.name ? `${user.name} (@${user.login})` : `@${user.login}`;
  $("profileMeta").textContent = user.bio || "GitHub developer";
  $("kpiRepos").textContent = summary.total;
  $("kpiRecent").textContent = `${summary.recent} updated in the last 6 months`;
  $("kpiStars").textContent = summary.stars;
  $("kpiForks").textContent = summary.forks;
  $("kpiIssues").textContent = `${summary.openIssues} open issues`;
  $("kpiLanguages").textContent = summary.topLanguages.length;
  $("kpiTopLanguage").textContent = summary.topLanguages[0] ? `top: ${summary.topLanguages[0].name}` : "no language data";
  $("kpiFollowers").textContent = user.followers ?? "–";
  $("kpiFollowing").textContent = user.following ?? 0;
  $("kpiDocs").textContent = `${summary.descriptionCoverage}%`;

  const colours = ["#22d3ee", "#a78bfa", "#34d399", "#fbbf24", "#fb7185", "#60a5fa"];
  let acc = 0;
  const segments = summary.topLanguages.slice(0, 6).map((l, i) => {
    const from = acc; acc += l.pct;
    return `${colours[i % colours.length]} ${from}% ${acc}%`;
  });
  $("languageDonut").style.background = segments.length
    ? `conic-gradient(${segments.join(", ")}, rgba(255,255,255,.08) ${acc}% 100%)`
    : "rgba(255,255,255,.08)";
  $("languageCentre").textContent = summary.topLanguages[0]?.name ?? "—";
  $("languageChart").innerHTML = summary.topLanguages
    .map((l) => bar(l.name, l.pct, `${l.count} · ${l.pct}%`)).join("")
    || "<p>No language data.</p>";

  const maxYear = Math.max(1, ...summary.byYear.map((y) => y.count));
  $("yearChart").innerHTML = summary.byYear.map((y) => `
    <div class="column"><div class="column-bar" style="height:${Math.max(6, y.count / maxYear * 100)}%"></div>
    <strong>${y.count}</strong><span>${esc(y.year)}</span></div>`).join("");

  renderRepoCards();
}

async function analyse(username) {
  currentUser = username.trim().replace(/^@/, "");
  if (!currentUser) return;
  $("status").textContent = `Analysing @${currentUser}…`;
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(currentUser)}`),
      fetch(`https://api.github.com/users/${encodeURIComponent(currentUser)}/repos?per_page=100&sort=updated`),
    ]);
    if (!userRes.ok) throw new Error(userRes.status === 404 ? "User not found" : `GitHub API error ${userRes.status}`);
    const user = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];
    render(user, repos);
    $("status").textContent = `Showing ${repos.length} public repositories for @${currentUser}.`;
  } catch (error) {
    $("status").textContent = `Could not analyse @${currentUser}: ${error.message}. Check the username and try again.`;
  }
}

$("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  analyse($("username").value);
});

$("exportBtn").addEventListener("click", () => {
  if (!summary) return;
  const blob = new Blob([toMarkdownReport(currentUser, summary)], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `repopulse-${currentUser}.md`;
  a.click();
  URL.revokeObjectURL(a.href);
});

$("repoSort").addEventListener("change", renderRepoCards);

analyse(currentUser);
