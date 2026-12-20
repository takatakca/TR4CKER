# Competitive review — TR4CKER vs Onfleet
Date: 2026-12-06
Prepared by: Taktak

## Scope and evidence
One direct competitor was reviewed: Onfleet, a last-mile delivery management platform. This is a review of publicly documented capabilities, not a hands-on account evaluation.
Sources checked:
- https://onfleet.com/
- https://onfleet.com/pricing
- https://onfleet.com/blog/onfleet-product-update-q3-2026/
- https://onfleet.com/blog/onfleet-product-update-q2-2026/
- https://docs.onfleet.com/reference/webhooks

## What Onfleet publicly offers
- Driver app and dispatcher dashboard, real-time tracking and customer visibility.
- Dynamic ETAs, automated SMS notifications and customer/driver chat.
- Route optimization, auto-assignment and multi-stop route planning.
- Photo/signature proof of delivery, failed-stop photos, barcode and ID checks.
- Geofencing to validate driver location at start/completion.
- One-time recipient PIN verification for high-assurance handoff.
- Route analytics, planned-vs-actual metrics, customizable dashboards.
- Open API, webhooks and prebuilt integrations.
- Courier/client portal and billing/invoicing tools.

Onfleet's public pricing page lists Launch at $619/month for up to 2,500 completed deliveries and describes tracking, routing and proof of delivery in the offering. Verify current commercial terms with Onfleet before any procurement decision; no purchase is recommended or authorized here.

## TR4CKER source comparison (repo inspection)
Already present in the code:
- Private courier and customer links.
- Courier pickup/completion events and GPS position updates while en route.
- Customer tracking page with status and last known position.
- Clover/Food Hub delivery association and Food Hub direct-delivery event handling.
- Private low-rating feedback / Google review redirect for positive ratings.
- PostgreSQL-backed shared store, merchant isolation and scheduled cleanup.

Added in branch `feat/recipient-pin-proof-of-delivery`:
- Per-delivery six-digit recipient handoff PIN.
- PIN is visible only via the private customer tracking link.
- Courier must enter it to complete new deliveries.
- PIN hash uses a per-delivery salt; encrypted display copy uses the existing TOKEN_ENCRYPTION_KEY.
- PIN material is cleared on successful delivery, cancellation or link expiry.
- Regression coverage added; CI/build evidence still pending.

## Gaps that remain
1. Photo and signature capture, including failed-delivery evidence.
2. Geofence enforcement at pickup and delivery, based on trusted device coordinates and verified destination coordinates.
3. ETA prediction and automatic delay notifications.
4. Multi-stop route planning, vehicle constraints, route assignment and planned-vs-actual analytics.
5. Customer/driver communications and a compliant notification channel.
6. Reusable delivery templates and operational reporting.
7. Merchant-side proof review and exportable chain-of-custody records.

## Implementation decision
- Keep TR4CKER first-party and Clover/Food Hub-native. Do not add Onfleet as a runtime dependency; that would violate the in-house product doctrine and create a third-party tracking dependency.
- Recipient PIN is implemented as the first low-dependency improvement: it adds a verifiable handoff step without SMS fees, new vendors, purchases or external messages.
- Next code-only improvements should be photo/signature proof with a first-party private storage path and geofence enforcement after a secure coordinate source is available.
- Route optimization should be built in-house only after delivery windows, vehicle capacities, service times and destination coordinates are modeled. Do not market AI route optimization until it exists and is measured.
- SMS/chat/notifications remain blocked until the owner approves the provider and channel. No outbound communications were sent.

## Release truth
This competitor review does not certify TR4CKER production. The repository's Clover app is documented as draft, and DNS/Coolify/OAuth/webhook/merchant acceptance remain separate go-live gates.
