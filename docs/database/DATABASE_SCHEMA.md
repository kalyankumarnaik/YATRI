# YATRI Database Schema & ER Diagram

YATRI uses **PostgreSQL 15+** with **PostGIS 3+** and **Prisma ORM** (`packages/database/prisma/schema.prisma`).

## Entity-Relationship Diagram

```mermaid
erDiagram
  Role ||--o{ User : assigns
  Role ||--o{ RolePermission : grants
  Permission ||--o{ RolePermission : granted_to
  User ||--o{ Session : owns
  User ||--o| PassengerProfile : has
  User ||--o| DriverProfile : has
  User ||--o| Wallet : owns
  User ||--o| RewardAccount : owns
  User ||--o| StudentVerification : submits
  User ||--o{ Ride : requests
  DriverProfile ||--o{ DriverDocument : uploads
  DriverProfile ||--o{ Vehicle : operates
  DriverProfile ||--o{ Ride : fulfills
  Fleet ||--o{ Vehicle : owns
  Fleet ||--o{ FleetMembership : groups
  VehicleCategory ||--o{ Vehicle : classifies
  VehicleCategory ||--o{ PricingRule : prices
  ServiceZone ||--o{ PricingRule : scopes
  Ride ||--o{ RideStop : visits
  Ride ||--o{ RideStatusHistory : logs
  Ride ||--o{ RideLocation : tracks
  Ride ||--o{ RideAssignment : evaluates
  Ride ||--o{ Payment : settles
  Ride ||--o| Invoice : bills
  Ride ||--o{ SafetyIncident : flags
  Ride ||--o{ TripShare : shares
  Wallet ||--o{ WalletTransaction : records
  Payment ||--o{ Refund : reverses
  SubscriptionPlan ||--o{ Subscription : defines
  Subscription ||--o{ SubscriptionUsage : consumes
  Campus ||--o{ StudentVerification : verifies
```

### Extended Domain Entities ER Diagram

```mermaid
erDiagram
  User ||--o{ EmergencyContact : nominates
  User ||--o{ SavedAddress : saves
  User ||--o{ Notification : receives
  User ||--o{ RecurringCommute : schedules
  User ||--o{ ParcelDelivery : sends
  User ||--o{ CarbonReport : tracks
  User ||--o{ SupportTicket : opens
  User ||--o{ Referral : refers
  User ||--o{ AuditLog : triggers
  DriverProfile ||--o{ DriverPayout : receives
  Vehicle ||--o{ MaintenanceRecord : services
  Ride ||--o{ FareQuote : locks
  Ride ||--o{ Message : contains
  Ride ||--o{ Review : receives
  SupportTicket ||--o{ SupportMessage : logs
  RewardAccount ||--o{ RewardTransaction : records
  ServiceZone ||--o{ DemandPrediction : forecasts
```

## PostGIS Geospatial Indexing

`packages/database/prisma/sql/001_postgis_indexes.sql` enables `postgis` and creates stored `geography(Point, 4326)` columns with `GIST` indexes on:

- `DriverProfile.location_geog` (nearby captain discovery via `ST_DWithin`)
- `RideLocation.point_geog` (route deviation and telemetry history)
- `ServiceZone.center_geog` (zone coverage checks)

## Data Retention Policies

- **Sessions & OTPs:** Expired sessions and OTP records are purged after 30 days.
- **RideLocation Telemetry:** Granular GPS breadcrumbs are retained for 90 days unless tied to an open `SafetyIncident` or `SupportTicket`, after which only trip summary polylines are kept.
- **Financial & Invoice Ledgers:** `WalletTransaction`, `Payment`, `Refund`, `DriverPayout`, and `Invoice` rows are immutable and retained for statutory accounting periods.
- **Account Deletion:** Soft-delete anonymizes PII while preserving legally required financial ledger integrity.
