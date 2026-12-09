-- Idempotent PostgreSQL ALTER TABLE script for adding Personal, Parents, and Siblings columns
-- to an existing matrimonial_profiles table.
ALTER TABLE matrimonial_profiles
    ADD COLUMN IF NOT EXISTS "Complexion" character varying(64),
    ADD COLUMN IF NOT EXISTS "SubCaste" character varying(64),
    ADD COLUMN IF NOT EXISTS "Gothram" character varying(64),
    ADD COLUMN IF NOT EXISTS "StarNakshatra" character varying(64),
    ADD COLUMN IF NOT EXISTS "ContactPhone" character varying(32),
    ADD COLUMN IF NOT EXISTS "FatherName" character varying(150),
    ADD COLUMN IF NOT EXISTS "FatherOccupation" character varying(150),
    ADD COLUMN IF NOT EXISTS "MotherName" character varying(150),
    ADD COLUMN IF NOT EXISTS "MotherOccupation" character varying(150),
    ADD COLUMN IF NOT EXISTS "FamilyType" character varying(64),
    ADD COLUMN IF NOT EXISTS "FamilyValues" character varying(64),
    ADD COLUMN IF NOT EXISTS "NativePlace" character varying(150),
    ADD COLUMN IF NOT EXISTS "BrothersCount" integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "MarriedBrothersCount" integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "SistersCount" integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "MarriedSistersCount" integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "SiblingsDetails" character varying(2000);

ALTER TABLE matrimonial_profiles
    ALTER COLUMN "PartnerPreferences" TYPE character varying(4000);
