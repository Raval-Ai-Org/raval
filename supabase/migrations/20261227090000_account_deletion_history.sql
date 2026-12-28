-- Delete my account (ADR-0054). Two append-only histories refused the
-- "ON DELETE SET NULL" that clears who did something, so a person who had ever
-- acted in a teammate's Autopilot or Experiments could not be deleted.
--
-- Allowed now, and only as a cascade (depth > 1), like mcp_tool_calls already
-- does: a delete with its parent, or an update that changes nothing but the
-- reference being cleared. A direct UPDATE or DELETE is still refused.
CREATE OR REPLACE FUNCTION private.autopilot_events_append_only()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF pg_trigger_depth() > 1 THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    IF NEW.actor_id IS NULL
       AND to_jsonb(NEW) - 'actor_id' = to_jsonb(OLD) - 'actor_id' THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'autopilot_events is append-only' USING ERRCODE = '42501';
END;
$$;

REVOKE ALL ON FUNCTION private.autopilot_events_append_only() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.experiment_events_append_only()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF pg_trigger_depth() > 1 THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    IF NEW.actor_id IS NULL
       AND to_jsonb(NEW) - 'actor_id' = to_jsonb(OLD) - 'actor_id' THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'experiment_events is append-only' USING ERRCODE = '42501';
END;
$$;

REVOKE ALL ON FUNCTION private.experiment_events_append_only() FROM PUBLIC, anon, authenticated;
