<div align="center">

![RepoPulse logo](docs/logo.svg)

</div>

# ◉ RepoPulse

**GitHub analytics dashboard** — see the health of any GitHub profile at a glance: language mix, stars, activity, documentation coverage, and per-repository health, charted live from the public GitHub API.

![RepoPulse preview](docs/preview.svg)

## Features

- 📊 **Profile health score** — a weighted score from documentation coverage, recent activity, language diversity, and community signal, visualised as an animated donut
- 🎨 **Language mix chart** — what a developer actually builds with, by repository share
- 📈 **Activity timeline** — repositories created per year
- 🏆 **Top repositories** — stars, forks, last update, and a per-repo health badge; sort by stars, recent updates, or health score
- 🔎 **Any username** — analyse any public GitHub profile, no sign-in required
- 📝 **Markdown export** — download a shareable profile report
- ✅ **Tested engine** — pure analytics functions with a `node:test` suite and GitHub Actions CI

## Run it

```bash
npm start   # http://localhost:5173
npm test    # analytics engine tests
```

Zero dependencies, no build step. Enable **GitHub Pages** on this repo for a live demo.

## Architecture

```
src/analytics.js   Pure analytics engine — no DOM, fully testable
app.js             GitHub API fetching + dashboard rendering
index.html         Dashboard structure
styles.css         Dark glass theme with gradient charts
tests/             node:test suite
```

The health model is intentionally transparent: every point is explainable
(35 documentation · 30 recency · 20 diversity · 15 stars), so the score
doubles as a checklist for improving a profile.

## Roadmap

- [ ] Contribution activity heatmap
- [ ] Compare two profiles side by side
- [ ] README quality scoring per repository
- [ ] Shareable profile cards (SVG export)

## Author

**Mohammad Rehan** — full-stack developer.
[GitHub](https://github.com/rehan474) · [LinkedIn](https://www.linkedin.com/in/mdrehan474)

MIT licensed.
