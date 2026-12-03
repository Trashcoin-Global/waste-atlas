# Waste Atlas Data Standard

**Schema version: `1.0.0`**

The standard is provider-neutral. Integrations translate their own records into this contract rather than exposing source-system tables to the frontend. TypeScript definitions live in `packages/data-schema/src/index.ts`.

## Common fields

| Field | Meaning |
|---|---|
| `schemaVersion` | Standard version, currently `1.0.0`. |
| `id` | Stable Waste Atlas record ID. |
| `providerId` | Provider namespace; not an account or user identifier. |
| `externalRecordId` | Provider's stable source ID, scoped to that provider. |
| `recordType` | `user_aggregate`, `pickup_request`, `pickup_activity`, `dropoff_activity`, `waste_report`, `facility`, or `collection_summary`. |
| `location` | Publicly safe longitude/latitude and precision classification. Household-level coordinates must never be published. |
| `material` | Controlled waste-material category when relevant. |
| `quantity` | Value and unit with a clearly stated measure kind. |
| `status` | Record-type-specific lifecycle status, if applicable. |
| `eventAt` / `updatedAt` | Event time and most recent source update in ISO 8601 format. |
| `trustLevel` | `community_submitted`, `provider_authenticated`, or `independently_verified`. |
| `verificationStatus` | Per-record review state; independent from provider authentication. |
| `provenance` | Source and transformation metadata safe for publication. |

Supported units and measure kinds must remain explicit. Do not label reported or estimated material as collected, received, processed, or recycled unless the source supports that claim.

## Public-data requirements

- Use generalized locations for public records and aggregated records for user distributions.
- Do not include names, phone numbers, account IDs, voucher IDs, or precise operational addresses.
- Apply minimum aggregation thresholds before publication.
- Preserve provider and source provenance without exposing private identifiers.
- Apply duplicate detection and idempotency at ingestion boundaries.

The current frontend uses demonstration records only. A JSON Schema/OpenAPI artifact and backend enforcement will be added with the ingestion phase.
