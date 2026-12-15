# Contributing to RepoPulse

Thanks for your interest in improving RepoPulse.

## Development

```bash
npm test          # run the analytics engine tests
python3 -m http.server 8000   # serve the dashboard locally
```

## Guidelines

- Keep the analytics engine in `src/analytics.js` pure and testable.
- Add a test for every new metric or scoring change.
- Match the existing dark dashboard design system in `styles.css`.
- Open an issue first for large changes so we can agree on direction.

## Pull requests

1. Fork the repo and create a feature branch.
2. Make your change with tests passing (`npm test`).
3. Open a pull request describing what changed and why.
