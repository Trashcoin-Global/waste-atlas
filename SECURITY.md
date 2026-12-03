# Security policy

## Scope and status

Waste Atlas is an early-stage frontend MVP. It does not currently provide a backend, provider authentication, ingestion endpoint, or production data-governance workflow. Do not treat the demonstration app as a secure production data service.

## Reporting a vulnerability

Please do not report exploitable vulnerabilities in a public issue. Contact the maintainers privately through the security reporting channel configured for this repository. Include a description, impact, and reproduction details; avoid accessing or retaining other people's data.

If no private reporting channel is configured yet, do not include sensitive details in a public report. Ask a maintainer to establish one.

## Security principles for contributors

- Sanitize and generalize location data before publishing it.
- Keep provider authentication separate from record verification.
- Validate schemas, coordinates, and provenance at ingestion boundaries.
- Do not execute provider-supplied code in the core application.
- Keep credentials out of source control and logs.
