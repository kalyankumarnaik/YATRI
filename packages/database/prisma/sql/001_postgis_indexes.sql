-- YATRI PostGIS Spatial Extensions & GIST Indexes
-- Apply after Prisma schema push/migration on PostgreSQL 15+ with PostGIS 3+.

CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE "DriverProfile"
  ADD COLUMN IF NOT EXISTS "location_geog" geography(Point, 4326)
  GENERATED ALWAYS AS (
    CASE
      WHEN "currentLat" IS NOT NULL AND "currentLng" IS NOT NULL
      THEN ST_SetSRID(ST_MakePoint("currentLng", "currentLat"), 4326)::geography
      ELSE NULL
    END
  ) STORED;

CREATE INDEX IF NOT EXISTS "idx_driver_profile_location_geog"
  ON "DriverProfile" USING GIST ("location_geog");

ALTER TABLE "RideLocation"
  ADD COLUMN IF NOT EXISTS "point_geog" geography(Point, 4326)
  GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint("lng", "lat"), 4326)::geography
  ) STORED;

CREATE INDEX IF NOT EXISTS "idx_ride_location_point_geog"
  ON "RideLocation" USING GIST ("point_geog");

ALTER TABLE "ServiceZone"
  ADD COLUMN IF NOT EXISTS "center_geog" geography(Point, 4326)
  GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint("centerLng", "centerLat"), 4326)::geography
  ) STORED;

CREATE INDEX IF NOT EXISTS "idx_service_zone_center_geog"
  ON "ServiceZone" USING GIST ("center_geog");
