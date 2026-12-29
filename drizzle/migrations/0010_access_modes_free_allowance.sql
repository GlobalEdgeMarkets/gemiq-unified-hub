ALTER TABLE public.hub_iq_apps ADD COLUMN IF NOT EXISTS access_mode text NOT NULL DEFAULT 'card_trial';
ALTER TABLE public.hub_iq_apps ADD CONSTRAINT hub_iq_apps_access_mode_check CHECK (access_mode IN ('free_score','card_trial','paid_only'));
ALTER TABLE public.hub_global_settings ADD COLUMN IF NOT EXISTS access_modes_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE public.hub_free_access (
  user_id uuid PRIMARY KEY,
  email text NOT NULL,
  email_key text NOT NULL,
  email_verified_at timestamptz,
  verify_token_hash text,
  verify_sent_at timestamptz,
  used_at timestamptz,
  submission_id uuid REFERENCES public.submissions(id) ON DELETE SET NULL,
  assessment_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX hub_free_access_one_use_per_email ON public.hub_free_access (email_key) WHERE used_at IS NOT NULL;
CREATE INDEX hub_free_access_token_idx ON public.hub_free_access (verify_token_hash);
CREATE INDEX hub_free_access_submission_idx ON public.hub_free_access (submission_id);
GRANT ALL ON public.hub_free_access TO service_role;
ALTER TABLE public.hub_free_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "no client access to hub_free_access" ON public.hub_free_access AS RESTRICTIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);