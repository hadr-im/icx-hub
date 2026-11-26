-- A phone number for every account, asked for at sign-up (8 digits).
-- Nullable so it can be added to a table that already has rows; the
-- sign-up forms require it from now on.
ALTER TABLE "User" ADD COLUMN "phone" TEXT;
