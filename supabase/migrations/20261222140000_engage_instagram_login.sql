-- Engage: "Connect with Instagram" (Instagram API with Instagram Login). A
-- professional account can be connected without a Facebook Page. It is one
-- more meta_pages row, marked by `login`, whose page_id is the Instagram
-- account id and whose token lasts 60 days and is refreshed.
--
-- Idempotent and non-destructive.

ALTER TABLE public.meta_pages ADD COLUMN IF NOT EXISTS login text NOT NULL DEFAULT 'facebook';
ALTER TABLE public.meta_pages DROP CONSTRAINT IF EXISTS meta_pages_login_check;
ALTER TABLE public.meta_pages ADD CONSTRAINT meta_pages_login_check
  CHECK (login IN ('facebook','instagram'));

-- The app-scoped id Meta names in a deauthorize or deletion request.
ALTER TABLE public.meta_pages ADD COLUMN IF NOT EXISTS login_user_id text;

ALTER TABLE public.meta_page_tokens ADD COLUMN IF NOT EXISTS expires_at timestamptz;
