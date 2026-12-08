-- 20261207120000_viewer_write_guard.sql
-- A viewer reads. Several early tables let any member write, so a viewer could
-- change them straight through the database API even though every app screen
-- and server function asks for the editor role: make or change a client share
-- link, add scheduled jobs and competitor watches, delete posts and files.
--
-- RESTRICTIVE policies: they only narrow what the existing member policies
-- allow, and never touch the service role (workers, cron, the client portal).
--
-- Left open on purpose, because polling a running Studio job writes with the
-- reader's own client: inserting drafts, inserting and updating assets, and
-- uploading files.

-- Writes that need editor, on tables that carry workspace_id.
DO $$
DECLARE
  rule record;
  editor constant text :=
    'private.workspace_role(workspace_id, auth.uid())::text IN (''owner'', ''admin'', ''editor'')';
BEGIN
  FOR rule IN
    SELECT * FROM (VALUES
      ('content_items', 'DELETE'),
      ('assets', 'DELETE'),
      ('client_shares', 'INSERT'),
      ('client_shares', 'UPDATE'),
      ('client_shares', 'DELETE'),
      ('scheduled_jobs', 'INSERT'),
      ('scheduled_jobs', 'UPDATE'),
      ('scheduled_jobs', 'DELETE'),
      ('competitor_watches', 'INSERT'),
      ('competitor_watches', 'UPDATE'),
      ('competitor_watches', 'DELETE'),
      ('ugc_projects', 'INSERT'),
      ('approvals', 'INSERT'),
      ('geo_finding_states', 'INSERT'),
      ('geo_finding_states', 'UPDATE'),
      ('geo_finding_states', 'DELETE'),
      ('memory_insights', 'INSERT'),
      ('memory_insights', 'UPDATE'),
      ('memory_insights', 'DELETE')
    ) AS r(tbl, cmd)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
      'editor_only_' || lower(rule.cmd), rule.tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR %s TO authenticated %s (%s)',
      'editor_only_' || lower(rule.cmd), rule.tbl, rule.cmd,
      CASE WHEN rule.cmd = 'INSERT' THEN 'WITH CHECK' ELSE 'USING' END, editor);
  END LOOP;
END $$;

-- A viewer may never put a post in already approved, scheduled or published.
DROP POLICY IF EXISTS viewer_insert_drafts_only ON public.content_items;
CREATE POLICY viewer_insert_drafts_only ON public.content_items
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (
    status IN ('draft', 'pending')
    OR private.workspace_role(workspace_id, auth.uid())::text IN ('owner', 'admin', 'editor')
  );

-- The two child tables of a client share take the role from their share.
DO $$
DECLARE
  rule record;
BEGIN
  FOR rule IN
    SELECT t.tbl, c.cmd
      FROM (VALUES ('client_share_items'), ('client_events')) AS t(tbl),
           (VALUES ('INSERT'), ('UPDATE'), ('DELETE')) AS c(cmd)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
      'editor_only_' || lower(rule.cmd), rule.tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR %s TO authenticated %s (
         EXISTS (SELECT 1 FROM public.client_shares s
                  WHERE s.id = %I.share_id
                    AND private.workspace_role(s.workspace_id, auth.uid())::text
                        IN (''owner'', ''admin'', ''editor'')))',
      'editor_only_' || lower(rule.cmd), rule.tbl, rule.cmd,
      CASE WHEN rule.cmd = 'INSERT' THEN 'WITH CHECK' ELSE 'USING' END, rule.tbl);
  END LOOP;
END $$;

-- Stored files: a viewer cannot overwrite or delete them. Other buckets are
-- not affected.
DROP POLICY IF EXISTS generated_assets_editor_only_update ON storage.objects;
CREATE POLICY generated_assets_editor_only_update ON storage.objects
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (
    bucket_id <> 'generated-assets'
    OR private.workspace_role(private.storage_workspace_id(name), auth.uid())::text
       IN ('owner', 'admin', 'editor')
  );

DROP POLICY IF EXISTS generated_assets_editor_only_delete ON storage.objects;
CREATE POLICY generated_assets_editor_only_delete ON storage.objects
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (
    bucket_id <> 'generated-assets'
    OR private.workspace_role(private.storage_workspace_id(name), auth.uid())::text
       IN ('owner', 'admin', 'editor')
  );
