import { summariseRepos, repoHealth, toMarkdownReport } from "./src/analytics.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let currentUser = "rehan474";
let summary = null;

function bar(label, pct, value) {
  return `<div class="bar-row"><span>${esc(label)}</span>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, pct)}%"></div></div>
    <span>${esc(value)}</span></div>`;
}

function render(user, repos) {
  summary = summariseRepos(repos);
  $("healthScore").textContent = summary.health;
  $("healthRing").style.strokeDashoffset = 327 - (327 * summary.health) / 100;
  $("profileCard").hidden = false;
  $("avatar").src = user.avatar_url;
  $("profileName").textContent = user.name ? `${user.name} (@${user.login})` : `@${user.login}`;
  $("profileMeta").textContent = user.bio || "GitHub developer";
  $("kpiRepos").textContent = summary.total;
  $("kpiRecent").textContent = `${summary.recent} updated in the last 6 months`;
  $("kpiStars").textContent = summary.stars;
  $("kpiForks").textContent = `${summary.forks} forks · ${summary.openIssues} open issues`;
  $("kpiFollowers").textContent = user.followers ?? "–";
  $("kpiFollowing").textContent = `following ${user.following ?? 0}`;
  $("kpiDocs").textContent = `${summary.descriptionCoverage}%`;

  $("languageChart").innerHTML = summary.topLanguages
    .map((l) => bar(l.name, l.pct, `${l.count} · ${l.pct}%`)).join("")
    || "<p class='empty'>No language data.</p>";

  const maxYear = Math.max(1, ...summary.byYear.map((y) => y.count));
  $("yearChart").innerHTML = summary.byYear
    .map((y) => bar(y.year, (y.count / maxYear) * 100, y.count)).join("");

  $("repoRows").innerHTML = summary.topRepos.map((r) => `<tr>
    <td><a href="${esc(r.html_url)}" target="_blank" rel="noopener"><code>${esc(r.name)}</code></a>
      ${r.description ? `<br><small>${esc(r.description)}</small>` : ""}</td>
    <td>${esc(r.language) || "—"}</td>
    <td>⭐ ${r.stargazers_count ?? 0}</td>
    <td>${r.forks_count ?? 0}</td>
    <td><span class="badge ${repoHealth(r) >= 70 ? "info" : repoHealth(r) >= 40 ? "warning" : "error"}">${repoHealth(r)}</span></td>
    <td>${new Date(r.updated_at).toLocaleDateString("en-GB")}</td>
  </tr>`).join("");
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

analyse(currentUser);
