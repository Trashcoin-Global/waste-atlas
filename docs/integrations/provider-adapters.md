# Provider adapter guide

An adapter maps an external provider's records into the versioned Waste Atlas standard. It should be a separately testable connector with explicit field mappings and source provenance.

## Adapter responsibilities

1. Read records through a documented REST API, CSV file, or GeoJSON source.
2. Validate input shape, timestamps, coordinates, quantities, units, and record types.
3. Normalize into `packages/data-schema`; retain provider-scoped external IDs.
4. Mark provider trust separately from each record's verification status.
5. Generalize or aggregate locations and remove sensitive fields before publication.
6. Make retries idempotent and report rejected records with actionable validation errors.

Never execute provider plugin code in the core app. Credentials, rate limits, signature verification, quotas, audit trails, moderation, correction, and removal belong at the future ingestion service boundary.

## Initial connectors

- **CSV:** user-mapped column configuration with a preview and validation report.
- **GeoJSON:** supported geometry and properties mapped explicitly to standard fields.
- **TrashCoin:** reference connector only; its internal models must not become core schema requirements.

The MVP does not yet include live adapters or an ingestion API. Do not upload production or personal data to the demo frontend.
