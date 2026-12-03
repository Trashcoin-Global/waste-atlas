# Waste Atlas

**Open geospatial intelligence for waste and recycling activity.**

Waste Atlas is an open-source, provider-agnostic mapping project for understanding where recyclable materials are reported, collected, and supported by recycling infrastructure. TrashCoin is an initial reference provider, not a dependency of the project.

> **Phase 1 status:** this repository currently contains a frontend MVP with a synthetic demonstration dataset. It is not connected to live providers, and its map points and quantities are not real-world measurements.

## What is here

- Responsive 2D map built with MapLibre GL JS and deck.gl.
- Independent layers for aggregated user distribution, pickup requests, collection activity, and facilities.
- Search over the demonstration locations, plus material, time, provider, trust, and record-verification filters.
- Shareable public views that serialize filters only; no selected record or private location data is included in the URL.
- Map and record inspection, visible-record counts, and statistics derived from the filtered demo records.
- A versioned, provider-neutral data schema in `packages/data-schema`.
- Architecture, privacy, integration, and contribution documentation.

The demo data is isolated in `apps/web/src/data/demo-data.ts`. Replacing it with an API client should not require rewriting the map layers or inspection UI.

## Run locally

Requirements: Node.js 22.18+ and npm 10+.

```sh
cp .env.example .env
npm install
npm run dev
```

Open the local URL printed by Vite (by default, `http://localhost:5173`). A network connection is needed to load the default OpenFreeMap style and tiles. Set `VITE_MAP_STYLE_URL` to another MapLibre-compatible style URL if desired; review its terms, attribution, and any API-key requirements before using it.

## Commands

```sh
npm run dev        # Start the web app
npm run typecheck  # Type-check the app and data schema
npm run build      # Type-check and create the production bundle
npm run preview    # Preview the production bundle
```

To run in Docker, use `docker compose up --build` and open `http://localhost:5173`.

## Project layout

```text
apps/web/                 React + TypeScript frontend
packages/data-schema/     Provider-neutral versioned record types
docs/architecture/        Architecture and privacy decisions
docs/data-standard/       Data contract documentation
docs/integrations/        Provider adapter guide
infrastructure/docker/    Development container setup
```

## Data trust and privacy

Trust in a provider and verification of an individual record are separate concepts. Public map data must be sanitized before it reaches the frontend: never send personal identifiers or precise household coordinates to a public client. The demo uses neighborhood-level, synthetic coordinates and records only.

Read [the data standard](./docs/data-standard/schema.md) and [the architecture overview](./docs/architecture/overview.md) before building an integration. The project is frontend-only today; its future ingestion, moderation, and authentication services are documented as design boundaries, not implemented services.

## Open source

This project is released under the [MIT License](./LICENSE). See [CONTRIBUTING.md](./CONTRIBUTING.md) for development and contribution guidance, and [SECURITY.md](./SECURITY.md) for responsible vulnerability reporting.
