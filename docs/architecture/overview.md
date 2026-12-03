# Architecture overview

## Current MVP

The monorepo separates the React visualization (`apps/web`) from the normalized TypeScript data contract (`packages/data-schema`). The frontend reads a local, explicitly synthetic fixture through a small data module. Map layers consume normalized records and do not know a provider's internal database shape.

MapLibre GL JS owns the basemap, camera, and map interactions. deck.gl is attached as an overlay for the user-density heatmap and independently configured point layers. The inspection panel and summary metrics use the same filtered records as the map.

## Planned boundaries

The next phases can add `apps/api` and `apps/admin` without making either a runtime requirement for the public map. The API should validate and normalize provider submissions, apply publication policy, and return a public, privacy-filtered dataset. Provider connectors should be isolated adapters that map external formats into `packages/data-schema`; they must not run arbitrary third-party code inside the application.

```text
Providers / CSV / GeoJSON
          |
          v
  isolated adapters ---> validation + provenance ---> review/publication policy
                                                       |
                                                       v
                                             public normalized API
                                                       |
                                                       v
                                      apps/web + map layers
```

## Privacy boundary

Exact operational coordinates and personal fields belong only in restricted systems when strictly necessary. The public dataset must be a separate sanitized representation containing generalized or aggregated locations. Apply minimum aggregation thresholds and field allowlists before records are published; frontend hiding is not a privacy control.

Provider authentication establishes source identity; it does not verify the truth of every record. Keep provider trust, record verification, and publication approval as independent fields and policies.

## Map-style dependency

The default style URL is OpenFreeMap's dark style, which requires a network connection and provides OpenStreetMap-based map data with required attribution. It is suitable for development, not a production availability commitment. Deployments must select a tile/style service, review its usage limits and licensing, configure attribution, and supply any required credentials through environment configuration.
