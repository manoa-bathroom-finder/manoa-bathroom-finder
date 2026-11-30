-- Add an optional closing time; existing bathrooms retain an unknown value.
ALTER TABLE "Bathroom" ADD COLUMN "closingTime" TEXT;