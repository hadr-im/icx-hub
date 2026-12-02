-- BD keeps a sales CRM too, and its leads have no product (for now).
ALTER TABLE "Lead" ALTER COLUMN "product" DROP NOT NULL;
