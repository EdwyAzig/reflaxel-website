CREATE TABLE public.reflaxel_client_portal (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id uuid NOT NULL,
  client_name text NOT NULL CHECK (char_length(btrim(client_name)) BETWEEN 1 AND 160),
  project_name text NOT NULL DEFAULT '' CHECK (char_length(project_name) <= 200),
  project_update text NOT NULL DEFAULT '' CHECK (char_length(project_update) <= 4000),
  enabled boolean NOT NULL DEFAULT false
);

ALTER TABLE public.reflaxel_client_portal ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reflaxel_client_portal FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.reflaxel_client_portal TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reflaxel_client_portal TO service_role;

CREATE POLICY client_reads_own_portal
  ON public.reflaxel_client_portal
  FOR SELECT
  TO authenticated
  USING (enabled AND user_id = (SELECT auth.uid()));
