-- The Supervisor role is now called Engineer. Data only: no table changes.
UPDATE "person_role" SET "role" = 'Engineer' WHERE "role" = 'Supervisor';
UPDATE "daily_wage" SET "role" = 'Engineer' WHERE "role" = 'Supervisor' AND NOT EXISTS (SELECT 1 FROM "daily_wage" WHERE "role" = 'Engineer');
-- Phone screen switches: the whole role ("supervisor") and its tabs ("supervisor.floor" ...).
UPDATE "phone_screen" SET "screen" = 'engineer' || substr("screen", 11)
WHERE ("screen" = 'supervisor' OR "screen" LIKE 'supervisor.%')
  AND NOT EXISTS (SELECT 1 FROM "phone_screen" p WHERE p."screen" = 'engineer' || substr("phone_screen"."screen", 11));
