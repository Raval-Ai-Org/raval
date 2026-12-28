-- 20261227120000_content_uses.sql
-- What people really do with a finished piece. A post that was downloaded or
-- whose words were copied was used, even when no social account is connected and
-- nothing is ever "approved" in Mellox.
--
-- 1. content_uses: one row per post, person's action and brand, written only by
--    the server (POST /api/content/uses) after a membership check.
-- 2. private.post_use(): the strongest thing that happened to a post: 'sent'
--    (published, or saved to a connected app), 'taken' (downloaded or copied),
--    'approved', or nothing.
-- 3. admin_quality and admin_cost_per_output count a post once, by that rule.
--
-- Idempotent.

CREATE TABLE IF NOT EXISTS public.content_uses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  content_item_id uuid NOT NULL REFERENCES public.content_items(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('download', 'copy')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT content_uses_once UNIQUE (content_item_id, kind)
);

CREATE INDEX IF NOT EXISTS content_uses_workspace_idx
  ON public.content_uses (workspace_id, created_at DESC);

ALTER TABLE public.content_uses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_uses FROM anon, authenticated;
GRANT SELECT ON public.content_uses TO authenticated;
GRANT ALL ON public.content_uses TO service_role;

DROP POLICY IF EXISTS "Members read their content uses" ON public.content_uses;
CREATE POLICY "Members read their content uses"
  ON public.content_uses FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id, auth.uid()));

CREATE OR REPLACE FUNCTION private.post_use(p_workspace uuid, p_ids uuid[])
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN EXISTS (
      SELECT 1 FROM public.content_items ci
      WHERE ci.id = ANY (p_ids) AND ci.status IN ('publishing', 'published')
    ) OR EXISTS (
      SELECT 1 FROM public.integration_tool_calls t
      WHERE t.workspace_id = p_workspace AND t.ok AND t.is_write
        AND t.approval_ref IN (
          SELECT prefix || x::text FROM unnest(p_ids) AS x, unnest(ARRAY['content:', 'ad:']) AS prefix
        )
    ) THEN 'sent'
    WHEN EXISTS (
      SELECT 1 FROM public.content_uses u WHERE u.content_item_id = ANY (p_ids)
    ) THEN 'taken'
    WHEN EXISTS (
      SELECT 1 FROM public.content_items ci
      WHERE ci.id = ANY (p_ids) AND ci.status IN ('approved', 'scheduled')
    ) THEN 'approved'
  END
$$;

REVOKE ALL ON FUNCTION private.post_use(uuid, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.post_use(uuid, uuid[]) TO service_role;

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
               -- Asking for versions, another network or new words says nothing
               -- bad about the picture.
               AND coalesce(r.input -> 'refine' ->> 'target', 'all') IN ('all', 'media', 'unfinished')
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
           j.group_id AS post_group,
           private.post_use(e.workspace_id, j.content_item_ids) AS used,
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
        -- One post counts once, however many slides or edits it has.
        'posts', count(DISTINCT post_group),
        'accepted', count(DISTINCT post_group) FILTER (WHERE used IS NOT NULL AND NOT less),
        'sent', count(DISTINCT post_group) FILTER (WHERE used = 'sent' AND NOT less),
        'taken', count(DISTINCT post_group) FILTER (WHERE used = 'taken' AND NOT less),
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

CREATE OR REPLACE FUNCTION public.admin_cost_per_output(p_days int)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH win AS (
    SELECT now() - make_interval(days => least(greatest(coalesce(p_days, 7), 1), 90)) AS since
  ),
  ev AS (
    SELECT e.* FROM public.ai_usage_events e, win WHERE e.created_at >= win.since
  ),
  wf AS (
    SELECT workflow_kind, workflow_id,
           sum(est_cost_usd) AS cost_usd,
           sum(est_cost_usd) FILTER (WHERE status = 'error') AS error_cost_usd,
           count(*) AS calls,
           count(*) FILTER (WHERE status = 'error') AS error_calls
    FROM ev WHERE workflow_id IS NOT NULL
    GROUP BY workflow_kind, workflow_id
  ),
  studio AS (
    SELECT j.type AS variant,
           (j.parent_job_id IS NOT NULL) AS revision,
           j.status,
           -- One post is accepted once: on its newest finished job, not again on
           -- every edit that led to it.
           (j.status = 'succeeded'
             AND private.post_use(j.workspace_id, j.content_item_ids) IS NOT NULL
             AND NOT EXISTS (
               SELECT 1 FROM public.studio_jobs later
               WHERE later.group_id = j.group_id AND later.id <> j.id
                 AND later.status = 'succeeded'
                 AND later.content_item_ids && j.content_item_ids
                 AND (later.created_at, later.id) > (j.created_at, j.id)
             )) AS accepted,
           wf.cost_usd, wf.error_cost_usd, wf.calls, wf.error_calls
    FROM wf JOIN public.studio_jobs j ON j.id = wf.workflow_id
    WHERE wf.workflow_kind = 'studio_job'
  ),
  ugc AS (
    SELECT r.model_key AS variant, false AS revision, r.status, (r.status = 'succeeded') AS accepted,
           wf.cost_usd, wf.error_cost_usd, wf.calls, wf.error_calls
    FROM wf JOIN public.ugc_renders r ON r.id = wf.workflow_id
    WHERE wf.workflow_kind = 'ugc_render'
  ),
  pieces AS (
    SELECT 'studio_job'::text AS kind, * FROM studio
    UNION ALL
    SELECT 'ugc_render'::text AS kind, * FROM ugc
  ),
  by_variant AS (
    SELECT kind, variant,
           count(*) AS workflows,
           count(*) FILTER (WHERE status = 'succeeded') AS succeeded,
           count(*) FILTER (WHERE status IN ('failed', 'cancelled')) AS failed,
           count(*) FILTER (WHERE accepted) AS accepted,
           count(*) FILTER (WHERE revision) AS revisions,
           round(sum(cost_usd), 4) AS cost_usd,
           round(coalesce(sum(cost_usd) FILTER (WHERE status IN ('failed', 'cancelled')), 0), 4) AS failed_cost_usd,
           round(coalesce(sum(error_cost_usd), 0), 4) AS error_call_cost_usd,
           round(sum(cost_usd) / nullif(count(*), 0), 4) AS cost_per_workflow_usd,
           round(sum(cost_usd) / nullif(count(*) FILTER (WHERE status = 'succeeded'), 0), 4) AS cost_per_succeeded_usd,
           round(sum(cost_usd) / nullif(count(*) FILTER (WHERE accepted), 0), 4) AS cost_per_accepted_usd
    FROM pieces GROUP BY kind, variant
  ),
  by_stage AS (
    SELECT e.workflow_kind AS workflow, coalesce(e.workflow_stage, 'unstaged') AS stage,
           e.kind AS usage_kind, count(*) AS calls, round(sum(e.est_cost_usd), 4) AS cost_usd
    FROM ev e WHERE e.workflow_id IS NOT NULL
    GROUP BY e.workflow_kind, coalesce(e.workflow_stage, 'unstaged'), e.kind
  ),
  prompt_cache AS (
    SELECT route,
           sum(input_tokens) AS input_tokens,
           sum(cached_input_tokens) AS cached_input_tokens,
           sum(cache_write_tokens) AS cache_write_tokens,
           sum(reasoning_tokens) AS reasoning_tokens,
           round(sum(cached_input_tokens)::numeric / nullif(sum(input_tokens), 0), 4) AS cached_share,
           round(sum(est_cost_usd), 4) AS cost_usd
    FROM ev WHERE kind = 'text' AND provider = 'openrouter' AND NOT cached
    GROUP BY route
  )
  SELECT jsonb_build_object(
    'generated_at', now(),
    'since', (SELECT since FROM win),
    'totals', (
      SELECT jsonb_build_object(
        'cost_usd', round(coalesce(sum(est_cost_usd), 0), 4),
        'attributed_cost_usd', round(coalesce(sum(est_cost_usd) FILTER (WHERE workflow_id IS NOT NULL), 0), 4),
        'error_cost_usd', round(coalesce(sum(est_cost_usd) FILTER (WHERE status = 'error'), 0), 4),
        'saved_usd', round(coalesce(sum(saved_usd), 0), 4),
        'input_tokens', coalesce(sum(input_tokens), 0),
        'cached_input_tokens', coalesce(sum(cached_input_tokens), 0),
        'reasoning_tokens', coalesce(sum(reasoning_tokens), 0)
      ) FROM ev
    ),
    'by_variant', coalesce((SELECT jsonb_agg(to_jsonb(v) ORDER BY v.cost_usd DESC) FROM by_variant v), '[]'::jsonb),
    'by_stage', coalesce((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.cost_usd DESC) FROM by_stage s), '[]'::jsonb),
    'prompt_cache', coalesce((
      SELECT jsonb_agg(to_jsonb(p) ORDER BY p.cost_usd DESC)
      FROM (SELECT * FROM prompt_cache ORDER BY cost_usd DESC LIMIT 40) p
    ), '[]'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION public.admin_cost_per_output(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_cost_per_output(int) TO service_role;
