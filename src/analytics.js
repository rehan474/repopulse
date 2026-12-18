// RepoPulse analytics engine — pure functions, no DOM, fully testable.

// Sort repositories without mutating the input. Unknown modes fall back to stars.
export function sortRepos(repos, mode = "stars", now = new Date()) {
  // Missing/invalid dates count as oldest, so they never win a recency tie-break.
  const updatedMs = (r) => {
    const ms = Date.parse(r.updated_at);
    return Number.isNaN(ms) ? -Infinity : ms;
  };
  const byUpdated = (a, b) => updatedMs(b) - updatedMs(a);
  const byName = (a, b) => String(a.name).localeCompare(String(b.name));
  const comparators = {
    stars: (a, b) => (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0) || byUpdated(a, b) || byName(a, b),
    updated: (a, b) => byUpdated(a, b) || byName(a, b),
    health: (a, b) => repoHealth(b, now) - repoHealth(a, now) || byUpdated(a, b) || byName(a, b),
  };
  return [...repos].sort(comparators[mode] ?? comparators.stars);
}

export function summariseRepos(repos, now = new Date()) {
  const languages = {};
  let stars = 0, forks = 0, openIssues = 0, described = 0, recent = 0;
  const byYear = {};

  for (const repo of repos) {
    stars += repo.stargazers_count ?? 0;
    forks += repo.forks_count ?? 0;
    openIssues += repo.open_issues_count ?? 0;
    if (repo.description?.trim()) described += 1;
    if (repo.language) languages[repo.language] = (languages[repo.language] ?? 0) + 1;
    const updated = new Date(repo.updated_at);
    if (!Number.isNaN(updated) && (now - updated) / 864e5 <= 180) recent += 1;
    const year = new Date(repo.created_at).getFullYear();
    if (!Number.isNaN(year)) byYear[year] = (byYear[year] ?? 0) + 1;
  }

  const total = repos.length;
  const topLanguages = Object.entries(languages)
    .map(([name, count]) => ({ name, count, pct: total ? Math.round(count / total * 100) : 0 }))
    .sort((a, b) => b.count - a.count);

  const topRepos = sortRepos(repos, "stars", now).slice(0, 8);

  // Health: documentation, recency, language diversity, community signal.
  const health = total === 0 ? 0 : Math.round(
    (described / total) * 35 +
    (recent / total) * 30 +
    Math.min(topLanguages.length, 6) / 6 * 20 +
    Math.min(stars, 25) / 25 * 15,
  );

  return {
    total, stars, forks, openIssues, described, recent,
    descriptionCoverage: total ? Math.round(described / total * 100) : 0,
    topLanguages, topRepos,
    byYear: Object.entries(byYear).map(([year, count]) => ({ year, count }))
      .sort((a, b) => a.year.localeCompare(b.year)),
    health,
  };
}

export function repoHealth(repo, now = new Date()) {
  let score = 0;
  if (repo.description?.trim()) score += 35;
  if (repo.language) score += 15;
  if ((repo.topics ?? []).length) score += 15;
  const days = (now - new Date(repo.updated_at)) / 864e5;
  if (days <= 90) score += 25; else if (days <= 365) score += 12;
  if ((repo.stargazers_count ?? 0) > 0) score += 10;
  return Math.min(100, score);
}

export function toMarkdownReport(username, summary) {
  return [
    `# RepoPulse report: ${username}`, "",
    `- **Repositories:** ${summary.total}`,
    `- **Stars:** ${summary.stars} · **Forks:** ${summary.forks}`,
    `- **Health score:** ${summary.health}/100`,
    `- **Description coverage:** ${summary.descriptionCoverage}%`, "",
    `## Top languages`, "",
    ...summary.topLanguages.map((l) => `- ${l.name}: ${l.count} repos (${l.pct}%)`),
    "", `## Top repositories`, "",
    ...summary.topRepos.map((r) => `- [${r.name}](${r.html_url}) — ⭐ ${r.stargazers_count ?? 0}`),
    "",
  ].join("\n");
}
