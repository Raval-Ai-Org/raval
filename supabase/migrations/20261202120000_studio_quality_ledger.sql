-- 20261202120000_studio_quality_ledger.sql
-- Round 10, Phase 0: measure picture quality so no change can make it worse
-- unseen.
--
-- 1. studio_quality_events: one row per picture review the Studio runner
--    makes (the first take and, after a redo, the final take). Written only
--    by the worker (service role); members of the workspace may read their own.
-- 2. admin_quality(days): the bad rate by format, language, script and
--    country, plus the implicit "this was bad" signals read from rows that
--    already exist (a revision within ten minutes, a "less" reaction, a post
--    deleted or never approved). Nothing here spends or calls a model.

CREATE TABLE IF NOT EXISTS public.studio_quality_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES public.studio_jobs(id) ON DELETE CASCADE,
  slot text NOT NULL CHECK (char_length(slot) BETWEEN 1 AND 60),
  attempt smallint NOT NULL DEFAULT 0 CHECK (attempt BETWEEN 0 AND 5),
  final boolean NOT NULL DEFAULT false,
  studio_type text NOT NULL CHECK (char_length(studio_type) BETWEEN 1 AND 40),
  review_kind text CHECK (char_length(review_kind) <= 40),
  review_status text CHECK (review_status IN ('pass', 'warn', 'none')),
  score numeric(4, 1) CHECK (score IS NULL OR (score >= 0 AND score <= 10)),
  scores jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(scores) <= 2000),
  issues jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (pg_column_size(issues) <= 4000),
  hard_defect boolean NOT NULL DEFAULT false,
  redo_reason text CHECK (redo_reason IN ('hard', 'score', 'best')),
  kept_first boolean NOT NULL DEFAULT false,
  script text CHECK (char_length(script) <= 20),
  language text CHECK (char_length(language) <= 60),
  country text CHECK (country IS NULL OR country ~ '^[A-Z]{2}$'),
  sector text CHECK (char_length(sector) <= 80),
  model text CHECK (char_length(model) <= 120),
  render_ms integer CHECK (render_ms IS NULL OR render_ms >= 0),
  job_ms integer CHECK (job_ms IS NULL OR job_ms >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT studio_quality_events_once UNIQUE (job_id, slot, attempt)
);

CREATE INDEX IF NOT EXISTS studio_quality_events_created_idx
  ON public.studio_quality_events (created_at DESC);
CREATE INDEX IF NOT EXISTS studio_quality_events_workspace_idx
  ON public.studio_quality_events (workspace_id, created_at DESC);

ALTER TABLE public.studio_quality_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.studio_quality_events FROM anon, authenticated;
GRANT SELECT ON public.studio_quality_events TO authenticated;
GRANT ALL ON public.studio_quality_events TO service_role;

DROP POLICY IF EXISTS "Members read their quality events" ON public.studio_quality_events;
CREATE POLICY "Members read their quality events"
  ON public.studio_quality_events FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id, auth.uid()));

-- The quality report for staff. "Bad" is a hard defect, a final score under
-- 5.5, a "less" reaction, or a revision asked for within ten minutes; "weak"
-- is a score under 7. Implicit signals are read at report time from rows
-- that already exist, so they are never stale and cost nothing to keep.
CREATE OR REPLACE FUNCTION public.admin_quality(p_days int)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH win AS (
    SELECT now() - make_interval(days => least(greatest(coalesce(p_days, 14), 1), 180)) AS since
  ),
  ev AS (
    SELECT e.*,
           j.title,
           j.content_item_ids,
           coalesce(e.language, d.dna -> 'look' -> 'writing' ->> 'language', 'English') AS lang,
           coalesce(e.country, upper(d.dna -> 'look' -> 'market' ->> 'country')) AS market,
           w.name AS workspace_name,
           EXISTS (
             SELECT 1 FROM public.studio_jobs r
             WHERE r.parent_job_id = e.job_id
               AND r.created_at < e.created_at + interval '10 minutes'
           ) AS quick_redo,
           EXISTS (
             SELECT 1 FROM public.content_reactions cr
             WHERE cr.workspace_id = e.workspace_id
               AND cr.reaction = 'less'
               AND cr.content_item_id = ANY (j.content_item_ids)
           ) AS less,
           EXISTS (
             SELECT 1 FROM public.content_reactions cr
             WHERE cr.workspace_id = e.workspace_id
               AND cr.reaction = 'love'
               AND cr.content_item_id = ANY (j.content_item_ids)
           ) AS love,
           EXISTS (
             SELECT 1 FROM public.content_items ci
             WHERE ci.id = ANY (j.content_item_ids)
               AND ci.status IN ('approved', 'scheduled', 'publishing', 'published')
           ) AS accepted,
           (cardinality(j.content_item_ids) > 0 AND NOT EXISTS (
             SELECT 1 FROM public.content_items ci WHERE ci.id = ANY (j.content_item_ids)
           )) AS deleted
    FROM public.studio_quality_events e
    JOIN public.studio_jobs j ON j.id = e.job_id
    JOIN public.workspaces w ON w.id = e.workspace_id
    LEFT JOIN public.workspace_brand_dna d ON d.workspace_id = e.workspace_id,
    win
    WHERE e.created_at >= win.since AND e.final
  ),
  judged AS (
    SELECT ev.*,
           CASE
             WHEN hard_defect OR less OR quick_redo OR (score IS NOT NULL AND score < 5.5) THEN 'bad'
             WHEN score IS NOT NULL AND score < 7 THEN 'weak'
             WHEN score IS NULL AND review_status IS DISTINCT FROM 'pass' THEN 'unreviewed'
             ELSE 'good'
           END AS verdict
    FROM ev
  ),
  firsts AS (
    SELECT count(*) AS reviews,
           count(*) FILTER (WHERE redo_reason IS NOT NULL) AS redos,
           count(*) FILTER (WHERE redo_reason = 'hard') AS hard_redos,
           count(*) FILTER (WHERE redo_reason = 'score') AS score_redos,
           count(*) FILTER (WHERE redo_reason = 'best') AS best_redos
    FROM public.studio_quality_events e, win
    WHERE e.created_at >= win.since AND e.attempt = 0
  ),
  grouped AS (
    SELECT dim, key,
           count(*) AS pieces,
           count(*) FILTER (WHERE verdict = 'good') AS good,
           count(*) FILTER (WHERE verdict = 'weak') AS weak,
           count(*) FILTER (WHERE verdict = 'bad') AS bad,
           round(avg(score), 2) AS avg_score,
           round(count(*) FILTER (WHERE verdict = 'bad')::numeric / nullif(count(*), 0), 4) AS bad_rate
    FROM (
      SELECT 'type'::text AS dim, studio_type AS key, verdict, score FROM judged
      UNION ALL SELECT 'language', lang, verdict, score FROM judged
      UNION ALL SELECT 'script', coalesce(script, 'none'), verdict, score FROM judged
      UNION ALL SELECT 'country', coalesce(market, 'unknown'), verdict, score FROM judged
      UNION ALL SELECT 'sector', coalesce(sector, 'unknown'), verdict, score FROM judged
      UNION ALL SELECT 'kind', coalesce(review_kind, 'unknown'), verdict, score FROM judged
      UNION ALL SELECT 'week', to_char(date_trunc('week', created_at), 'YYYY-MM-DD'), verdict, score FROM judged
    ) g
    GROUP BY dim, key
  )
  SELECT jsonb_build_object(
    'generated_at', now(),
    'since', (SELECT since FROM win),
    'totals', (
      SELECT jsonb_build_object(
        'pieces', count(*),
        'good', count(*) FILTER (WHERE verdict = 'good'),
        'weak', count(*) FILTER (WHERE verdict = 'weak'),
        'bad', count(*) FILTER (WHERE verdict = 'bad'),
        'unreviewed', count(*) FILTER (WHERE verdict = 'unreviewed'),
        'bad_rate', round(count(*) FILTER (WHERE verdict = 'bad')::numeric / nullif(count(*), 0), 4),
        'avg_score', round(avg(score), 2),
        'kept_first', count(*) FILTER (WHERE kept_first),
        'quick_redo', count(*) FILTER (WHERE quick_redo),
        'less', count(*) FILTER (WHERE less),
        'love', count(*) FILTER (WHERE love),
        'accepted', count(*) FILTER (WHERE accepted),
        'deleted', count(*) FILTER (WHERE deleted),
        'avg_job_ms', round(avg(job_ms)),
        'avg_render_ms', round(avg(render_ms))
      ) FROM judged
    ),
    'first_takes', (SELECT to_jsonb(f) FROM firsts f),
    'groups', coalesce((
      SELECT jsonb_agg(to_jsonb(g) ORDER BY g.dim, g.pieces DESC) FROM grouped g
    ), '[]'::jsonb),
    'worst', coalesce((
      SELECT jsonb_agg(to_jsonb(x))
      FROM (
        SELECT job_id, workspace_id, workspace_name, title, studio_type, lang AS language,
               market AS country, script, score, issues, hard_defect, less, quick_redo,
               created_at
        FROM judged
        WHERE verdict = 'bad'
        ORDER BY created_at DESC
        LIMIT 40
      ) x
    ), '[]'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION public.admin_quality(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_quality(int) TO service_role;
