-- Update future defaults without renaming tables, columns, or infrastructure identifiers.
ALTER TABLE "StorefrontSettings"
  ALTER COLUMN "trustTitle" SET DEFAULT 'Pourquoi commander chez Aslinaya',
  ALTER COLUMN "footerAboutTitle" SET DEFAULT 'A propos de Aslinaya',
  ALTER COLUMN "footerCopyrightText" SET DEFAULT 'ASLINAYA. Tous droits reserves.';

-- Replace the former display brand only inside known storefront marketing fields.
-- Contact emails, URLs, customer/order records, and technical identifiers are untouched.
UPDATE "StorefrontSettings"
SET
  "newArrivalsTitle" = replace(replace("newArrivalsTitle", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya'),
  "trustTitle" = replace(replace("trustTitle", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya'),
  "newsletterTitle" = replace(replace("newsletterTitle", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya'),
  "footerAboutTitle" = replace(replace("footerAboutTitle", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya'),
  "footerCopyrightText" = replace(replace("footerCopyrightText", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya')
WHERE
  "newArrivalsTitle" LIKE '%Zayna%' OR "newArrivalsTitle" LIKE '%ZAYNA%' OR
  "trustTitle" LIKE '%Zayna%' OR "trustTitle" LIKE '%ZAYNA%' OR
  "newsletterTitle" LIKE '%Zayna%' OR "newsletterTitle" LIKE '%ZAYNA%' OR
  "footerAboutTitle" LIKE '%Zayna%' OR "footerAboutTitle" LIKE '%ZAYNA%' OR
  "footerCopyrightText" LIKE '%Zayna%' OR "footerCopyrightText" LIKE '%ZAYNA%';

UPDATE "HomeHeroSlide"
SET "altText" = replace(replace("altText", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya')
WHERE "altText" LIKE '%Zayna%' OR "altText" LIKE '%ZAYNA%';

UPDATE "HomepageSection"
SET
  "title" = replace(replace("title", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya'),
  "subtitle" = replace(replace("subtitle", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya')
WHERE
  "title" LIKE '%Zayna%' OR "title" LIKE '%ZAYNA%' OR
  "subtitle" LIKE '%Zayna%' OR "subtitle" LIKE '%ZAYNA%';

UPDATE "Tag"
SET "description" = replace(replace("description", 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya')
WHERE "description" LIKE '%Zayna%' OR "description" LIKE '%ZAYNA%';

-- Workspace snapshots contain the same CMS copy as JSON. Title/uppercase replacement
-- deliberately avoids lowercase values so existing @zayna.ma addresses remain valid.
UPDATE "HomepageWorkspace"
SET
  "draft" = replace(replace("draft"::text, 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya')::jsonb,
  "published" = replace(replace("published"::text, 'ZAYNA', 'ASLINAYA'), 'Zayna', 'Aslinaya')::jsonb
WHERE
  "draft"::text LIKE '%Zayna%' OR "draft"::text LIKE '%ZAYNA%' OR
  "published"::text LIKE '%Zayna%' OR "published"::text LIKE '%ZAYNA%';
