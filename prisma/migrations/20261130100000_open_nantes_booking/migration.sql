-- Opens online booking for ALTERPARK Nantes Atlantique (client decision, 30/11/2026, ADR-025):
--   ALTERPARK (with shuttle): 200 places, 45 € incl. VAT per day
--   ALTERECO (15 min walk):   150 places, 35 € incl. VAT per day
-- Idempotent and non-destructive: capacities are set only where still 0 (never set in the back
-- office), a daily rate is added only to an offer without any active rate, and the site is opened
-- only from DRAFT and only when it then has an open offer with a rate. On a database where Nantes
-- does not exist yet (fresh install, before the seed) nothing happens.

UPDATE "ParkingOffer" o
SET "capacity" = CASE o."code" WHEN 'alterpark' THEN 200 WHEN 'altereco' THEN 150 END,
    "updatedAt" = now()
FROM "Parking" p
WHERE o."parkingId" = p."id" AND p."slug" = 'nantes'
  AND o."code" IN ('alterpark', 'altereco') AND o."capacity" = 0;

INSERT INTO "ParkingPrice" ("id", "offerId", "label", "validFrom", "validTo", "minDays", "maxDays", "mode", "amountCents", "extraDayCents", "currency", "priority", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid(), o."id", 'Tarif journalier', DATE '2026-11-30', NULL, 1, NULL, 'PER_DAY',
       CASE o."code" WHEN 'alterpark' THEN 4500 ELSE 3500 END, 0, 'EUR', 0, true, now(), now()
FROM "ParkingOffer" o
JOIN "Parking" p ON p."id" = o."parkingId"
WHERE p."slug" = 'nantes' AND o."code" IN ('alterpark', 'altereco')
  AND NOT EXISTS (SELECT 1 FROM "ParkingPrice" x WHERE x."offerId" = o."id" AND x."isActive");

UPDATE "Parking" p
SET "status" = 'ACTIVE', "updatedAt" = now()
WHERE p."slug" = 'nantes' AND p."status" = 'DRAFT' AND p."addressLine" <> ''
  AND EXISTS (
    SELECT 1 FROM "ParkingOffer" o
    WHERE o."parkingId" = p."id" AND o."isActive" AND o."archivedAt" IS NULL AND o."capacity" > 0
      AND EXISTS (SELECT 1 FROM "ParkingPrice" x WHERE x."offerId" = o."id" AND x."isActive")
  );

INSERT INTO "AuditLog" ("id", "actorType", "action", "entityType", "entityId", "metadata", "createdAt")
SELECT gen_random_uuid(), 'SYSTEM', 'parking.open.migration', 'Parking', p."id",
       '{"capacities": {"alterpark": 200, "altereco": 150}, "dailyRatesCents": {"alterpark": 4500, "altereco": 3500}}'::jsonb, now()
FROM "Parking" p WHERE p."slug" = 'nantes' AND p."status" = 'ACTIVE';
