-- Declarative monthly range partitioning for high-volume analytics tables
-- ("ClickEvent" and "PageView") while preserving existing rows, indexes, and FKs.

DO $$
DECLARE
  rel_kind "char";
BEGIN
  SELECT c.relkind INTO rel_kind
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'ClickEvent';

  IF rel_kind = 'r' THEN
    ALTER TABLE "ClickEvent" RENAME TO "ClickEvent_unpartitioned";
    ALTER TABLE "ClickEvent_unpartitioned" DROP CONSTRAINT IF EXISTS "ClickEvent_pkey";
    ALTER TABLE "ClickEvent_unpartitioned" DROP CONSTRAINT IF EXISTS "ClickEvent_productId_fkey";

    CREATE TABLE "ClickEvent" (
      "id" TEXT NOT NULL,
      "productId" TEXT NOT NULL,
      "placement" TEXT NOT NULL,
      "country" TEXT,
      "referrerHost" TEXT,
      "deviceType" TEXT,
      "isBot" BOOLEAN NOT NULL DEFAULT false,
      "sessionHash" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "ClickEvent_pkey" PRIMARY KEY ("id", "createdAt")
    ) PARTITION BY RANGE ("createdAt");

    CREATE TABLE "ClickEvent_2026_12" PARTITION OF "ClickEvent"
      FOR VALUES FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00');
    CREATE TABLE "ClickEvent_2027_01" PARTITION OF "ClickEvent"
      FOR VALUES FROM ('2027-01-01 00:00:00') TO ('2027-02-01 00:00:00');
    CREATE TABLE "ClickEvent_2027_02" PARTITION OF "ClickEvent"
      FOR VALUES FROM ('2027-02-01 00:00:00') TO ('2027-03-01 00:00:00');
    CREATE TABLE "ClickEvent_2027_03" PARTITION OF "ClickEvent"
      FOR VALUES FROM ('2027-03-01 00:00:00') TO ('2027-04-01 00:00:00');
    CREATE TABLE "ClickEvent_2027_04" PARTITION OF "ClickEvent"
      FOR VALUES FROM ('2027-04-01 00:00:00') TO ('2027-05-01 00:00:00');
    CREATE TABLE "ClickEvent_2027_05" PARTITION OF "ClickEvent"
      FOR VALUES FROM ('2027-05-01 00:00:00') TO ('2027-06-01 00:00:00');
    CREATE TABLE "ClickEvent_default" PARTITION OF "ClickEvent" DEFAULT;

    INSERT INTO "ClickEvent" ("id", "productId", "placement", "country", "referrerHost", "deviceType", "isBot", "sessionHash", "createdAt")
    SELECT "id", "productId", "placement", "country", "referrerHost", "deviceType", "isBot", "sessionHash", "createdAt"
    FROM "ClickEvent_unpartitioned";

    DROP TABLE "ClickEvent_unpartitioned";

    CREATE INDEX IF NOT EXISTS "ClickEvent_productId_createdAt_idx" ON "ClickEvent"("productId", "createdAt");
    CREATE INDEX IF NOT EXISTS "ClickEvent_createdAt_idx" ON "ClickEvent"("createdAt");

    ALTER TABLE "ClickEvent" ADD CONSTRAINT "ClickEvent_productId_fkey"
      FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
DECLARE
  rel_kind "char";
BEGIN
  SELECT c.relkind INTO rel_kind
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'PageView';

  IF rel_kind = 'r' THEN
    ALTER TABLE "PageView" RENAME TO "PageView_unpartitioned";
    ALTER TABLE "PageView_unpartitioned" DROP CONSTRAINT IF EXISTS "PageView_pkey";
    ALTER TABLE "PageView_unpartitioned" DROP CONSTRAINT IF EXISTS "PageView_productId_fkey";

    CREATE TABLE "PageView" (
      "id" TEXT NOT NULL,
      "path" TEXT NOT NULL,
      "productId" TEXT,
      "country" TEXT,
      "referrerHost" TEXT,
      "deviceType" TEXT,
      "sessionHash" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "PageView_pkey" PRIMARY KEY ("id", "createdAt")
    ) PARTITION BY RANGE ("createdAt");

    CREATE TABLE "PageView_2026_12" PARTITION OF "PageView"
      FOR VALUES FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00');
    CREATE TABLE "PageView_2027_01" PARTITION OF "PageView"
      FOR VALUES FROM ('2027-01-01 00:00:00') TO ('2027-02-01 00:00:00');
    CREATE TABLE "PageView_2027_02" PARTITION OF "PageView"
      FOR VALUES FROM ('2027-02-01 00:00:00') TO ('2027-03-01 00:00:00');
    CREATE TABLE "PageView_2027_03" PARTITION OF "PageView"
      FOR VALUES FROM ('2027-03-01 00:00:00') TO ('2027-04-01 00:00:00');
    CREATE TABLE "PageView_2027_04" PARTITION OF "PageView"
      FOR VALUES FROM ('2027-04-01 00:00:00') TO ('2027-05-01 00:00:00');
    CREATE TABLE "PageView_2027_05" PARTITION OF "PageView"
      FOR VALUES FROM ('2027-05-01 00:00:00') TO ('2027-06-01 00:00:00');
    CREATE TABLE "PageView_default" PARTITION OF "PageView" DEFAULT;

    INSERT INTO "PageView" ("id", "path", "productId", "country", "referrerHost", "deviceType", "sessionHash", "createdAt")
    SELECT "id", "path", "productId", "country", "referrerHost", "deviceType", "sessionHash", "createdAt"
    FROM "PageView_unpartitioned";

    DROP TABLE "PageView_unpartitioned";

    CREATE INDEX IF NOT EXISTS "PageView_path_createdAt_idx" ON "PageView"("path", "createdAt");
    CREATE INDEX IF NOT EXISTS "PageView_createdAt_idx" ON "PageView"("createdAt");

    ALTER TABLE "PageView" ADD CONSTRAINT "PageView_productId_fkey"
      FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
