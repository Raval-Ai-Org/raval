-- Admin console: growth, and what people do after setting up.
--
-- Two read-only functions for the service role, over rows that already exist.
-- Nothing is estimated: every figure is a count of stored rows, and the screens
-- say what each one counts. No content, prompt or credential is returned; the
-- titles of a person's own pieces are cut to 120 characters.
--
-- "Active" means a person used an AI feature or started a Studio piece on that
-- day. Pieces Autopilot made by itself don't make a person active.
-- "Published" uses the planned time where there is one, else the last change.

-- Which part of Mellox an AI call belongs to. Ids are read by
-- src/lib/admin/growth.ts, which holds their names.
CREATE OR REPLACE FUNCTION private.admin_usage_area(p_route text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN r LIKE 'ugc%' OR r LIKE 'studio.video%' OR r LIKE 'studio.motion%' THEN 'video'
    WHEN r LIKE 'studio%' OR r LIKE 'content%' THEN 'posts'
    WHEN r LIKE 'chat%' OR r LIKE 'coach%' OR r LIKE 'memory%' THEN 'chat'
    WHEN r LIKE 'brand%' THEN 'brand'
    WHEN r LIKE 'strategy%' THEN 'strategy'
    WHEN r LIKE 'campaign%' THEN 'campaigns'
    WHEN r LIKE 'autopilot%' THEN 'autopilot'
    WHEN r LIKE 'geo%' THEN 'visibility'
    WHEN r LIKE 'audience%' THEN 'audience'
    WHEN r LIKE 'competitor%' THEN 'competitors'
    WHEN r LIKE 'market%' THEN 'market'
    WHEN r LIKE 'article%' THEN 'articles'
    WHEN r LIKE 'engage%' OR r LIKE 'community%' THEN 'inbox'
    ELSE 'other'
  END
  FROM (SELECT lower(coalesce(p_route, '')) AS r) x
$$;

CREATE OR REPLACE FUNCTION public.admin_growth(p_days int)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH d AS (
    SELECT least(greatest(coalesce(p_days, 30), 7), 90) AS days,
           (now() AT TIME ZONE 'UTC')::date AS today
  ),
  win AS (
    SELECT days, today,
           ((today - (days - 1))::timestamp AT TIME ZONE 'UTC') AS since,
           ((today - (2 * days - 1))::timestamp AT TIME ZONE 'UTC') AS before
    FROM d
  ),
  people AS MATERIALIZED (
    SELECT u.id, u.created_at FROM auth.users u
  ),
  cohort AS MATERIALIZED (
    SELECT p.id, p.created_at FROM people p, win WHERE p.created_at >= win.since
  ),
  spaces AS MATERIALIZED (
    SELECT w.id, w.created_at, w.onboarded_at
    FROM public.workspaces w WHERE w.duplicate_of IS NULL
  ),
  calls AS MATERIALIZED (
    SELECT e.user_id, e.workspace_id, e.route, e.created_at
    FROM public.ai_usage_events e, win
    WHERE e.created_at >= least(win.before, now() - interval '64 days')
  ),
  jobs AS MATERIALIZED (
    SELECT j.created_by, j.workspace_id, j.type, j.status, j.created_at,
           coalesce(j.completed_at, j.created_at) AS done_at,
           j.idempotency_key LIKE 'autopilot:%' AS by_autopilot
    FROM public.studio_jobs j
  ),
  acts AS MATERIALIZED (
    SELECT c.user_id, (c.created_at AT TIME ZONE 'UTC')::date AS day
    FROM calls c WHERE c.user_id IS NOT NULL
    UNION
    SELECT j.created_by, (j.created_at AT TIME ZONE 'UTC')::date
    FROM jobs j, win
    WHERE j.created_by IS NOT NULL AND NOT j.by_autopilot
      AND j.created_at >= least(win.before, now() - interval '64 days')
  ),
  published AS MATERIALIZED (
    SELECT c.workspace_id, least(coalesce(c.scheduled_at, c.updated_at), now()) AS at
    FROM public.content_items c WHERE c.status = 'published'
  ),
  first_payment AS MATERIALIZED (
    SELECT r.account_id, min(r.created_at) AS at
    FROM public.billing_payment_records r
    WHERE r.amount_cents > r.refunded_cents GROUP BY r.account_id
  ),
  days AS (
    SELECT g::date AS day
    FROM win, generate_series(win.today - (win.days - 1), win.today, interval '1 day') g
  ),
  -- What a workspace has done so far, for the ones created in the period.
  setup AS MATERIALIZED (
    SELECT s.id, s.created_at, s.onboarded_at,
      EXISTS (SELECT 1 FROM public.workspace_brand_dna b
              WHERE b.workspace_id = s.id AND b.dna <> '{}'::jsonb) AS brand,
      EXISTS (SELECT 1 FROM public.workspace_products p
              WHERE p.workspace_id = s.id AND p.status = 'active') AS products,
      EXISTS (SELECT 1 FROM public.workspace_goals g
              WHERE g.workspace_id = s.id AND g.goals <> '{}'::jsonb) AS goal,
      EXISTS (SELECT 1 FROM public.workspace_marketing_strategy m
              WHERE m.workspace_id = s.id AND m.confirmed_at IS NOT NULL) AS strategy,
      EXISTS (SELECT 1 FROM public.social_accounts a WHERE a.workspace_id = s.id) AS social,
      EXISTS (SELECT 1 FROM jobs j
              WHERE j.workspace_id = s.id AND j.status = 'succeeded') AS piece,
      EXISTS (SELECT 1 FROM published p WHERE p.workspace_id = s.id) AS posted,
      EXISTS (SELECT 1 FROM public.autopilot_programs a WHERE a.workspace_id = s.id) AS autopilot,
      EXISTS (SELECT 1 FROM public.workspace_campaigns c
              WHERE c.workspace_id = s.id AND c.started_at IS NOT NULL) AS campaign
    FROM spaces s, win WHERE s.created_at >= win.since
  ),
  first_piece AS MATERIALIZED (
    SELECT c.id, min(j.done_at) AS at
    FROM cohort c JOIN jobs j ON j.created_by = c.id AND j.status = 'succeeded'
    GROUP BY c.id
  ),
  steps AS MATERIALIZED (
    SELECT c.id,
      count(m.workspace_id) > 0 AS workspace,
      coalesce(bool_or(EXISTS (SELECT 1 FROM public.workspace_brand_dna b
        WHERE b.workspace_id = m.workspace_id AND b.dna <> '{}'::jsonb)), false) AS brand,
      coalesce(bool_or(EXISTS (SELECT 1 FROM public.social_accounts a
        WHERE a.workspace_id = m.workspace_id)), false) AS social,
      coalesce(bool_or(EXISTS (SELECT 1 FROM published p
        WHERE p.workspace_id = m.workspace_id)), false) AS posted
    FROM cohort c LEFT JOIN public.workspace_members m ON m.user_id = c.id
    GROUP BY c.id
  ),
  -- Workspaces that finished setup in the period, and what happened next.
  ready AS MATERIALIZED (
    SELECT s.id, s.onboarded_at AS at FROM spaces s, win WHERE s.onboarded_at >= win.since
  ),
  after_acts AS MATERIALIZED (
    SELECT r.id, private.admin_usage_area(c.route) AS area, c.created_at AS at, r.at AS ready_at
    FROM ready r JOIN calls c ON c.workspace_id = r.id AND c.created_at > r.at
    WHERE c.user_id IS NOT NULL
    UNION ALL
    SELECT r.id, CASE WHEN j.type LIKE '%video%' THEN 'video' ELSE 'posts' END, j.created_at, r.at
    FROM ready r JOIN jobs j ON j.workspace_id = r.id AND j.created_at > r.at
    WHERE NOT j.by_autopilot
  ),
  weeks AS MATERIALIZED (
    SELECT p.id, (p.created_at AT TIME ZONE 'UTC')::date AS joined,
           date_trunc('week', p.created_at AT TIME ZONE 'UTC')::date AS week
    FROM people p, win
    WHERE p.created_at >= (date_trunc('week', win.today::timestamp) - interval '7 weeks') AT TIME ZONE 'UTC'
  )
  SELECT jsonb_build_object(
    'generated_at', now(),
    'days', (SELECT days FROM win),
    'totals', (
      SELECT jsonb_build_object(
        'signups', jsonb_build_object(
          'now',  (SELECT count(*) FROM people p WHERE p.created_at >= win.since),
          'before', (SELECT count(*) FROM people p WHERE p.created_at >= win.before AND p.created_at < win.since)),
        'active', jsonb_build_object(
          'now',  (SELECT count(DISTINCT user_id) FROM acts WHERE day >= (win.since AT TIME ZONE 'UTC')::date),
          'before', (SELECT count(DISTINCT user_id) FROM acts
                     WHERE day >= (win.before AT TIME ZONE 'UTC')::date AND day < (win.since AT TIME ZONE 'UTC')::date)),
        'pieces', jsonb_build_object(
          'now',  (SELECT count(*) FROM jobs j WHERE j.status = 'succeeded' AND j.done_at >= win.since),
          'before', (SELECT count(*) FROM jobs j WHERE j.status = 'succeeded' AND j.done_at >= win.before AND j.done_at < win.since)),
        'published', jsonb_build_object(
          'now',  (SELECT count(*) FROM published p WHERE p.at >= win.since),
          'before', (SELECT count(*) FROM published p WHERE p.at >= win.before AND p.at < win.since)),
        'new_paying', jsonb_build_object(
          'now',  (SELECT count(*) FROM first_payment f WHERE f.at >= win.since),
          'before', (SELECT count(*) FROM first_payment f WHERE f.at >= win.before AND f.at < win.since)))
      FROM win),
    'by_day', (
      SELECT jsonb_agg(jsonb_build_object(
        'day', days.day,
        'signups', coalesce(su.n, 0),
        'active', coalesce(ac.n, 0),
        'pieces', coalesce(pc.n, 0),
        'published', coalesce(pb.n, 0)) ORDER BY days.day)
      FROM days
      LEFT JOIN (SELECT (created_at AT TIME ZONE 'UTC')::date AS day, count(*) AS n FROM cohort GROUP BY 1) su USING (day)
      LEFT JOIN (SELECT day, count(*) AS n FROM acts GROUP BY day) ac USING (day)
      LEFT JOIN (SELECT (done_at AT TIME ZONE 'UTC')::date AS day, count(*) AS n
                 FROM jobs WHERE status = 'succeeded' GROUP BY 1) pc USING (day)
      LEFT JOIN (SELECT (at AT TIME ZONE 'UTC')::date AS day, count(*) AS n FROM published GROUP BY 1) pb USING (day)),
    'funnel', jsonb_build_object(
      'signed_up', (SELECT count(*) FROM cohort),
      'workspace', (SELECT count(*) FROM steps WHERE workspace),
      'brand',     (SELECT count(*) FROM steps WHERE brand),
      'piece',     (SELECT count(*) FROM first_piece),
      'social',    (SELECT count(*) FROM steps WHERE social),
      'published', (SELECT count(*) FROM steps WHERE posted),
      'paying',    (SELECT count(*) FROM cohort c WHERE EXISTS (
                      SELECT 1 FROM public.billing_accounts b
                      JOIN first_payment f ON f.account_id = b.id
                      WHERE b.owner_user_id = c.id))),
    'first_piece_hours', (
      SELECT round((percentile_cont(0.5) WITHIN GROUP (
        ORDER BY greatest(0, extract(epoch FROM f.at - c.created_at)) / 3600))::numeric, 1)
      FROM first_piece f JOIN cohort c ON c.id = f.id),
    'setup', (
      SELECT jsonb_build_object(
        'workspaces', count(*),
        'onboarded', count(*) FILTER (WHERE onboarded_at IS NOT NULL),
        'brand', count(*) FILTER (WHERE brand),
        'products', count(*) FILTER (WHERE products),
        'goal', count(*) FILTER (WHERE goal),
        'strategy', count(*) FILTER (WHERE strategy),
        'social', count(*) FILTER (WHERE social),
        'piece', count(*) FILTER (WHERE piece),
        'published', count(*) FILTER (WHERE posted),
        'autopilot', count(*) FILTER (WHERE autopilot),
        'campaign', count(*) FILTER (WHERE campaign))
      FROM setup),
    'after_setup', jsonb_build_object(
      'ready', (SELECT count(*) FROM ready),
      'did_something', (SELECT count(DISTINCT id) FROM after_acts),
      -- Came back: used Mellox again on a later day, within a week of setup.
      'week_old', (SELECT count(*) FROM ready WHERE at <= now() - interval '7 days'),
      'came_back', (SELECT count(DISTINCT id) FROM after_acts
                    WHERE ready_at <= now() - interval '7 days'
                      AND at < ready_at + interval '8 days'
                      AND (at AT TIME ZONE 'UTC')::date > (ready_at AT TIME ZONE 'UTC')::date),
      'areas', coalesce((
        SELECT jsonb_agg(jsonb_build_object('area', a.area, 'workspaces', a.spaces, 'actions', a.actions)
                         ORDER BY a.spaces DESC, a.actions DESC)
        FROM (SELECT area, count(DISTINCT id) AS spaces, count(*) AS actions
              FROM after_acts GROUP BY area) a), '[]'::jsonb)),
    'retention', coalesce((
      SELECT jsonb_agg(jsonb_build_object('week', r.week, 'people', r.people, 'active', r.active) ORDER BY r.week)
      FROM (
        SELECT w.week, count(DISTINCT w.id) AS people,
          (SELECT jsonb_agg((
              SELECT count(DISTINCT x.id) FROM weeks x JOIN acts a ON a.user_id = x.id
              WHERE x.week = w.week AND (a.day - x.joined) / 7 = k AND a.day >= x.joined) ORDER BY k)
           FROM win, generate_series(0, 7) k
           -- Only weeks everyone in the group has started.
           WHERE w.week + 6 + k * 7 <= win.today OR k = 0) AS active
        FROM weeks w GROUP BY w.week) r), '[]'::jsonb),
    'sources', coalesce((
      SELECT jsonb_agg(jsonb_build_object('source', s.source, 'people', s.n) ORDER BY s.n DESC)
      FROM (SELECT coalesce(p.signup_source, 'unknown') AS source, count(*) AS n
            FROM cohort c LEFT JOIN public.profiles p ON p.id = c.id GROUP BY 1) s), '[]'::jsonb)
  );
$$;

-- One person: what they did each day, their latest steps, and how far each of
-- their workspaces is set up.
CREATE OR REPLACE FUNCTION public.admin_user_activity(p_user uuid, p_days int)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH win AS (
    SELECT least(greatest(coalesce(p_days, 30), 7), 90) AS days, (now() AT TIME ZONE 'UTC')::date AS today
  ),
  mine AS MATERIALIZED (
    SELECT w.id, w.name, w.created_at, w.onboarded_at, w.owner_id = p_user AS owned
    FROM public.workspace_members m JOIN public.workspaces w ON w.id = m.workspace_id
    WHERE m.user_id = p_user AND w.duplicate_of IS NULL
    ORDER BY w.created_at DESC LIMIT 25
  ),
  calls AS MATERIALIZED (
    SELECT (e.created_at AT TIME ZONE 'UTC')::date AS day, e.route, e.status
    FROM public.ai_usage_events e, win
    WHERE e.user_id = p_user
      AND e.created_at >= (win.today - (win.days - 1))::timestamp AT TIME ZONE 'UTC'
  ),
  jobs AS MATERIALIZED (
    SELECT j.id, j.type, j.title, j.status, j.workspace_id, j.created_at,
           coalesce(j.completed_at, j.created_at) AS done_at,
           j.idempotency_key LIKE 'autopilot:%' AS by_autopilot
    FROM public.studio_jobs j
    WHERE j.created_by = p_user
  ),
  timeline AS (
    SELECT 'signed_up'::text AS kind, u.created_at AS at, NULL::text AS detail, NULL::uuid AS workspace_id
    FROM auth.users u WHERE u.id = p_user
    UNION ALL
    SELECT 'workspace_created', m.created_at, NULL, m.id FROM mine m WHERE m.owned
    UNION ALL
    SELECT 'setup_finished', m.onboarded_at, NULL, m.id FROM mine m WHERE m.owned AND m.onboarded_at IS NOT NULL
    UNION ALL
    SELECT 'strategy_confirmed', s.confirmed_at, NULL, s.workspace_id
    FROM public.workspace_marketing_strategy s WHERE s.confirmed_by = p_user AND s.confirmed_at IS NOT NULL
    UNION ALL
    SELECT 'social_connected', a.connected_at, a.platform, a.workspace_id
    FROM public.social_accounts a WHERE a.connected_by = p_user
    UNION ALL
    SELECT 'campaign_started', c.started_at, left(c.name, 120), c.workspace_id
    FROM public.workspace_campaigns c WHERE c.created_by = p_user AND c.started_at IS NOT NULL
    UNION ALL
    SELECT 'autopilot_started', a.created_at, NULL, a.workspace_id
    FROM public.autopilot_programs a WHERE a.created_by = p_user
    UNION ALL
    SELECT 'payment', r.created_at, r.catalog_key, NULL
    FROM public.billing_payment_records r
    JOIN public.billing_accounts b ON b.id = r.account_id WHERE b.owner_user_id = p_user
    UNION ALL
    (SELECT CASE j.status WHEN 'failed' THEN 'piece_failed' ELSE 'piece_made' END,
            j.done_at, left(coalesce(j.title, j.type), 120), j.workspace_id
     FROM jobs j WHERE j.status IN ('succeeded', 'failed') AND NOT j.by_autopilot
     ORDER BY j.done_at DESC LIMIT 60)
    UNION ALL
    (SELECT 'published', least(coalesce(c.scheduled_at, c.updated_at), now()),
            left(coalesce(c.title, c.channel, c.kind), 120), c.workspace_id
     FROM public.content_items c WHERE c.created_by = p_user AND c.status = 'published'
     ORDER BY coalesce(c.scheduled_at, c.updated_at) DESC LIMIT 40)
  )
  SELECT jsonb_build_object(
    'generated_at', now(),
    'days', (SELECT days FROM win),
    'by_day', (
      SELECT jsonb_agg(jsonb_build_object(
        'day', g::date,
        'actions', (SELECT count(*) FROM calls c WHERE c.day = g::date),
        'pieces', (SELECT count(*) FROM jobs j WHERE j.status = 'succeeded' AND NOT j.by_autopilot
                     AND (j.done_at AT TIME ZONE 'UTC')::date = g::date),
        'errors', (SELECT count(*) FROM calls c WHERE c.day = g::date AND c.status = 'error')
                + (SELECT count(*) FROM jobs j WHERE j.status = 'failed'
                     AND (j.done_at AT TIME ZONE 'UTC')::date = g::date)) ORDER BY g)
      FROM win, generate_series(win.today - (win.days - 1), win.today, interval '1 day') g),
    'areas', coalesce((
      SELECT jsonb_agg(jsonb_build_object('area', a.area, 'actions', a.n) ORDER BY a.n DESC)
      FROM (SELECT private.admin_usage_area(route) AS area, count(*) AS n FROM calls GROUP BY 1) a), '[]'::jsonb),
    'timeline', coalesce((
      SELECT jsonb_agg(jsonb_build_object('kind', t.kind, 'at', t.at, 'detail', t.detail,
                                          'workspace_id', t.workspace_id, 'workspace', t.workspace) ORDER BY t.at DESC)
      FROM (SELECT x.*, w.name AS workspace FROM timeline x
            LEFT JOIN public.workspaces w ON w.id = x.workspace_id
            ORDER BY x.at DESC LIMIT 80) t), '[]'::jsonb),
    'workspaces', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', m.id, 'name', m.name, 'owned', m.owned,
        'onboarded', m.onboarded_at IS NOT NULL,
        'brand', EXISTS (SELECT 1 FROM public.workspace_brand_dna b WHERE b.workspace_id = m.id AND b.dna <> '{}'::jsonb),
        'products', EXISTS (SELECT 1 FROM public.workspace_products p WHERE p.workspace_id = m.id AND p.status = 'active'),
        'goal', EXISTS (SELECT 1 FROM public.workspace_goals g WHERE g.workspace_id = m.id AND g.goals <> '{}'::jsonb),
        'strategy', EXISTS (SELECT 1 FROM public.workspace_marketing_strategy s
                            WHERE s.workspace_id = m.id AND s.confirmed_at IS NOT NULL),
        'social', EXISTS (SELECT 1 FROM public.social_accounts a WHERE a.workspace_id = m.id AND a.disconnected_at IS NULL),
        'piece', EXISTS (SELECT 1 FROM public.studio_jobs j WHERE j.workspace_id = m.id AND j.status = 'succeeded'),
        'published', EXISTS (SELECT 1 FROM public.content_items c WHERE c.workspace_id = m.id AND c.status = 'published')
      ) ORDER BY m.created_at DESC) FROM mine m), '[]'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION private.admin_usage_area(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION
  public.admin_growth(int),
  public.admin_user_activity(uuid, int)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.admin_growth(int),
  public.admin_user_activity(uuid, int)
  TO service_role;
