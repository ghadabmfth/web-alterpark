-- Removes the « ouvrira prochainement » wording from the seeded descriptions of the sites that
-- are not open yet. Only rows still holding the original seed text are changed: a description
-- edited in the back office is left untouched.
UPDATE "Parking"
SET "description" = 'Le parking ALTERPARK de l’aéroport Marseille Provence : retrouvez notre équipe au Terminal 1.'
WHERE "slug" = 'marseille'
  AND "description" = 'Le parking ALTERPARK de l’aéroport Marseille Provence ouvrira prochainement à la réservation en ligne.';

UPDATE "Parking"
SET "description" = 'Le parking ALTERPARK de l’aéroport Paris-Charles de Gaulle, à Mitry-Mory.'
WHERE "slug" = 'paris-roissy'
  AND "description" = 'Le parking ALTERPARK de l’aéroport Paris-Charles de Gaulle ouvrira prochainement à la réservation en ligne.';
