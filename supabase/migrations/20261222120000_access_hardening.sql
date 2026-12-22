-- 20261222120000_access_hardening.sql
-- Findings of the December 2026 security review. Safe to run again.

-- 1. Inviting a teammate as an admin. The app has offered Admin since the
--    canonical workspaces change, but this check still refused it, so the
--    invite failed. "owner" stays impossible.
ALTER TABLE public.workspace_invites DROP CONSTRAINT IF EXISTS workspace_invites_role_check;
ALTER TABLE public.workspace_invites
  ADD CONSTRAINT workspace_invites_role_check CHECK (role IN ('admin', 'editor', 'viewer'));

-- 2. Rights nobody signed in needs. TRUNCATE ignores row-level security; the
--    API can't reach it today, and now it could not be used if that changed.
DO $$
DECLARE
  t record;
BEGIN
  FOR t IN
    SELECT c.oid::regclass AS name
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
  LOOP
    EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE %s FROM anon, authenticated', t.name);
  END LOOP;
END $$;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM anon, authenticated;

-- 3. Tables only the server writes. No policy allows a write, so this changes
--    nothing today; a policy added by mistake would no longer open them.
REVOKE INSERT, UPDATE, DELETE ON
  public.market_intelligence_cache,
  public.market_trend_collections,
  public.workspace_sdr
FROM anon, authenticated;

-- 4. Signed-out visitors could ask whether a person belongs to a workspace.
REVOKE EXECUTE ON FUNCTION public.is_workspace_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_workspace_member(uuid, uuid) TO authenticated, service_role;

-- 5. Two writes the viewer guard (20261207120000) missed: changing a creator
--    video project and deleting a competitor alert. Marking alerts read stays
--    open to viewers. RESTRICTIVE: these only narrow the member policies.
DROP POLICY IF EXISTS editor_only_update ON public.ugc_projects;
CREATE POLICY editor_only_update ON public.ugc_projects
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (private.workspace_role(workspace_id, auth.uid())::text IN ('owner', 'admin', 'editor'));

DROP POLICY IF EXISTS editor_only_delete ON public.competitor_alerts;
CREATE POLICY editor_only_delete ON public.competitor_alerts
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (private.workspace_role(workspace_id, auth.uid())::text IN ('owner', 'admin', 'editor'));
