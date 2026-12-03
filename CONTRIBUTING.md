# Contributing

Thanks for helping build open geospatial infrastructure for the waste and recycling ecosystem.

## Before opening a change

- Keep the core data contract provider-neutral; provider-specific fields belong in adapters.
- Keep synthetic examples visibly identified as demo data.
- Never add personal identifiers or precise household locations to public map fixtures.
- Preserve attribution and licensing requirements for map styles, tiles, and datasets.
- For a significant feature, open an issue first to agree on scope and data/privacy implications.

## Development

1. Use Node.js 22.18+ and npm 10+.
2. Run `npm install` and `npm run dev`.
3. Before submitting, run `npm run typecheck` and `npm run build`.
4. Include tests when adding behavior that can be validated independently.

Keep pull requests focused and describe user-visible changes, validation performed, and any new external service or data dependency.

## Reporting issues

Please include steps to reproduce, expected and actual behavior, and relevant environment details. Do not include private user data, credentials, or exact residential pickup coordinates.
