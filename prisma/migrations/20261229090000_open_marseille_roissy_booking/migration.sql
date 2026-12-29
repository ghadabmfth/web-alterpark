-- Opens online booking at Marseille Provence and Paris-Roissy with the two services of Nantes
-- (client request, 29/12/2026, ADR-026): ALTERPARK and ALTERECO in the three parkings.
--   Address: the one the client gave for the access plans.
--   ALTERPARK (with shuttle): 200 places, 45 € incl. VAT per day   (same as Nantes, ADR-025)
--   ALTERECO (without shuttle): 150 places, 35 € incl. VAT per day (same as Nantes, ADR-025)
-- Idempotent and non-destructive: an address is written only where none was entered, an offer is
-- created only where the site has none with that code, a capacity only where it is still 0, a rate
-- only for an offer without any active rate, and a site is opened only from DRAFT once it has an
-- open offer with a rate. On a database without these sites (fresh install, before the seed)
-- nothing happens. Everything stays editable in the back office (Sites et offres).

UPDATE "Parking" p
SET "addressLine" = v.line, "postalCode" = v.postal, "city" = v.city, "updatedAt" = now()
FROM (VALUES
  ('marseille', 'Aéroport Marseille Provence, Terminal 1 – zone loueurs', '13700', 'Marignane'),
  ('paris-roissy', 'Rue des Frères Lumière', '77290', 'Mitry-Mory')
) AS v(slug, line, postal, city)
WHERE p."slug" = v.slug AND p."addressLine" = '';

INSERT INTO "ParkingOffer" ("id", "parkingId", "code", "name", "tagline", "features", "shuttleIncluded", "walkMinutes", "capacity", "isHighlighted", "isActive", "sortOrder", "createdAt", "updatedAt")
SELECT gen_random_uuid(), p."id", o.code, o.name, o.tagline, o.features, o.shuttle, NULL, o.capacity, o.highlighted, true, o.sort, now(), now()
FROM "Parking" p
CROSS JOIN (VALUES
  ('alterpark', 'Parking ALTERPARK', 'Avec navette', ARRAY['Avec service navette', 'Dépose au pied du terminal', 'Accès espace convivialité'], true, 200, true, 0),
  ('altereco', 'Parking ALTERECO', 'Sans navette', ARRAY['Sans navette', 'Parking sécurisé', 'Accès espace convivialité'], false, 150, false, 1)
) AS o(code, name, tagline, features, shuttle, capacity, highlighted, sort)
WHERE p."slug" IN ('marseille', 'paris-roissy')
  AND NOT EXISTS (SELECT 1 FROM "ParkingOffer" x WHERE x."parkingId" = p."id" AND x."code" = o.code);

UPDATE "ParkingOffer" o
SET "capacity" = CASE o."code" WHEN 'alterpark' THEN 200 WHEN 'altereco' THEN 150 END,
    "updatedAt" = now()
FROM "Parking" p
WHERE o."parkingId" = p."id" AND p."slug" IN ('marseille', 'paris-roissy')
  AND o."code" IN ('alterpark', 'altereco') AND o."capacity" = 0;

INSERT INTO "ParkingPrice" ("id", "offerId", "label", "validFrom", "validTo", "minDays", "maxDays", "mode", "amountCents", "extraDayCents", "currency", "priority", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid(), o."id", 'Tarif journalier', DATE '2026-12-29', NULL, 1, NULL, 'PER_DAY',
       CASE o."code" WHEN 'alterpark' THEN 4500 ELSE 3500 END, 0, 'EUR', 0, true, now(), now()
FROM "ParkingOffer" o
JOIN "Parking" p ON p."id" = o."parkingId"
WHERE p."slug" IN ('marseille', 'paris-roissy') AND o."code" IN ('alterpark', 'altereco')
  AND NOT EXISTS (SELECT 1 FROM "ParkingPrice" x WHERE x."offerId" = o."id" AND x."isActive");

UPDATE "Parking" p
SET "status" = 'ACTIVE', "updatedAt" = now()
WHERE p."slug" IN ('marseille', 'paris-roissy') AND p."status" = 'DRAFT' AND p."addressLine" <> ''
  AND EXISTS (
    SELECT 1 FROM "ParkingOffer" o
    WHERE o."parkingId" = p."id" AND o."isActive" AND o."archivedAt" IS NULL AND o."capacity" > 0
      AND EXISTS (SELECT 1 FROM "ParkingPrice" x WHERE x."offerId" = o."id" AND x."isActive")
  );

INSERT INTO "AuditLog" ("id", "actorType", "action", "entityType", "entityId", "metadata", "createdAt")
SELECT gen_random_uuid(), 'SYSTEM', 'parking.open.migration', 'Parking', p."id",
       '{"capacities": {"alterpark": 200, "altereco": 150}, "dailyRatesCents": {"alterpark": 4500, "altereco": 3500}}'::jsonb, now()
FROM "Parking" p WHERE p."slug" IN ('marseille', 'paris-roissy') AND p."status" = 'ACTIVE';
