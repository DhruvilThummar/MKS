-- Row Level Security (RLS) policy baseline for Supabase PostgreSQL.
-- All public reads and admin mutations run through Next.js server code via Prisma.
-- Enabling RLS with restrictive policies prevents direct PostgREST anon/authenticated exposure.

ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductImage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Collection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductCollection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ClickEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RateLimitBucket" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PageView" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Inquiry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InquiryAttachment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InquiryNote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FaqCategory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FaqItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Setting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminUser" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SlugHistory" ENABLE ROW LEVEL SECURITY;

-- Public catalog read-only policies (published, non-deleted rows only)
DROP POLICY IF EXISTS "public_read_published_products" ON "Product";
CREATE POLICY "public_read_published_products" ON "Product"
  FOR SELECT TO anon, authenticated
  USING ("status" = 'PUBLISHED' AND "deletedAt" IS NULL);

DROP POLICY IF EXISTS "public_read_published_categories" ON "Category";
CREATE POLICY "public_read_published_categories" ON "Category"
  FOR SELECT TO anon, authenticated
  USING ("status" = 'PUBLISHED');

DROP POLICY IF EXISTS "public_read_published_collections" ON "Collection";
CREATE POLICY "public_read_published_collections" ON "Collection"
  FOR SELECT TO anon, authenticated
  USING ("status" = 'PUBLISHED');

DROP POLICY IF EXISTS "public_read_published_faq_categories" ON "FaqCategory";
CREATE POLICY "public_read_published_faq_categories" ON "FaqCategory"
  FOR SELECT TO anon, authenticated
  USING ("status" = 'PUBLISHED');

DROP POLICY IF EXISTS "public_read_published_faq_items" ON "FaqItem";
CREATE POLICY "public_read_published_faq_items" ON "FaqItem"
  FOR SELECT TO anon, authenticated
  USING ("status" = 'PUBLISHED');

-- Note: Inquiry, InquiryAttachment, InquiryNote, AdminUser, AuditLog,
-- ClickEvent, PageView, RateLimitBucket, Setting, and SlugHistory have NO
-- permissive policies for anon or authenticated roles, denying all direct PostgREST access.
