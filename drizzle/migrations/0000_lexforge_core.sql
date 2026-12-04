CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  company text NOT NULL DEFAULT '',
  job_title text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own profile read" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.regulations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country text NOT NULL,
  authority text NOT NULL DEFAULT '',
  section text NOT NULL DEFAULT '',
  legal_text text NOT NULL DEFAULT '',
  text_type text NOT NULL DEFAULT 'summary' CHECK (text_type IN ('summary','verbatim')),
  effective_date date,
  source_url text NOT NULL DEFAULT '',
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified','unverified','outdated')),
  last_verified_at timestamptz,
  is_demo boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX regulations_country_idx ON public.regulations (country);
CREATE INDEX regulations_created_by_idx ON public.regulations (created_by);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.regulations TO authenticated;
GRANT ALL ON public.regulations TO service_role;
ALTER TABLE public.regulations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read shared and own regulations" ON public.regulations FOR SELECT TO authenticated USING (created_by IS NULL OR created_by = auth.uid());
CREATE POLICY "Add own regulations" ON public.regulations FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "Edit own regulations" ON public.regulations FOR UPDATE TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "Delete own regulations" ON public.regulations FOR DELETE TO authenticated USING (created_by = auth.uid());

CREATE TABLE public.analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_name text NOT NULL,
  product_description text NOT NULL DEFAULT '',
  proposed_feature text NOT NULL DEFAULT '',
  sector text NOT NULL DEFAULT '',
  countries text[] NOT NULL DEFAULT '{}',
  jurisdictions text NOT NULL DEFAULT '',
  data_processing text NOT NULL DEFAULT '',
  overall_risk text NOT NULL DEFAULT 'low' CHECK (overall_risk IN ('high','medium','low')),
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX analyses_user_id_idx ON public.analyses (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.analyses TO authenticated;
GRANT ALL ON public.analyses TO service_role;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own analyses read" ON public.analyses FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own analyses insert" ON public.analyses FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own analyses update" ON public.analyses FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own analyses delete" ON public.analyses FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.conflicts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id uuid NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  conflict_code text NOT NULL,
  title text NOT NULL DEFAULT '',
  regulation_name text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  legal_section text NOT NULL DEFAULT '',
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  description text NOT NULL DEFAULT '',
  risk_level text NOT NULL DEFAULT 'medium' CHECK (risk_level IN ('high','medium','low')),
  suggested_resolution text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX conflicts_analysis_id_idx ON public.conflicts (analysis_id);
CREATE INDEX conflicts_user_id_idx ON public.conflicts (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conflicts TO authenticated;
GRANT ALL ON public.conflicts TO service_role;
ALTER TABLE public.conflicts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own conflicts read" ON public.conflicts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own conflicts insert" ON public.conflicts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own conflicts update" ON public.conflicts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own conflicts delete" ON public.conflicts FOR DELETE TO authenticated USING (auth.uid() = user_id);

INSERT INTO public.regulations (name, country, authority, section, legal_text, effective_date, source_url) VALUES
('General Data Protection Regulation (EU) 2016/679', 'European Union', 'European Data Protection Board and national supervisory authorities', 'Article 44 – General principle for transfers', 'Personal data may be transferred to a third country or international organisation only when the conditions of Chapter V are met, so that the level of protection the Regulation guarantees is not undermined.', '2018-05-25', 'https://eur-lex.europa.eu/eli/reg/2016/679/oj'),
('General Data Protection Regulation (EU) 2016/679', 'European Union', 'European Data Protection Board and national supervisory authorities', 'Article 48 – Transfers or disclosures not authorised by Union law', 'A court judgment or administrative decision of a third country requiring transfer or disclosure of personal data is recognised or enforceable only if based on an international agreement, such as a mutual legal assistance treaty.', '2018-05-25', 'https://eur-lex.europa.eu/eli/reg/2016/679/oj'),
('General Data Protection Regulation (EU) 2016/679', 'European Union', 'European Data Protection Board and national supervisory authorities', 'Article 17 – Right to erasure', 'Data subjects can obtain erasure of their personal data without undue delay on listed grounds, subject to exceptions such as compliance with a legal obligation.', '2018-05-25', 'https://eur-lex.europa.eu/eli/reg/2016/679/oj'),
('General Data Protection Regulation (EU) 2016/679', 'European Union', 'European Data Protection Board and national supervisory authorities', 'Article 32 – Security of processing', 'Controllers and processors must implement appropriate technical and organisational measures for a level of security appropriate to the risk, including pseudonymisation and encryption where appropriate.', '2018-05-25', 'https://eur-lex.europa.eu/eli/reg/2016/679/oj'),
('Artificial Intelligence Act (EU) 2024/1689', 'European Union', 'European AI Office and national market surveillance authorities', 'Article 5 – Prohibited AI practices', 'Lists AI practices that may not be placed on the market, put into service or used in the Union.', '2024-08-01', 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj'),
('Clarifying Lawful Overseas Use of Data (CLOUD) Act', 'United States', 'U.S. Department of Justice', '18 U.S.C. § 2713', 'Covered service providers must preserve, back up or disclose communications and records in their possession, custody or control under the Stored Communications Act, regardless of whether the data is located inside or outside the United States.', '2018-03-23', 'https://www.congress.gov/bill/115th-congress/house-bill/1625'),
('California Consumer Privacy Act (as amended by the CPRA)', 'United States', 'California Privacy Protection Agency', 'Cal. Civ. Code § 1798.105 – Right to delete', 'Consumers may request that a business delete personal information collected from them, subject to listed exceptions.', '2020-01-01', 'https://cppa.ca.gov/regulations/'),
('HIPAA Security Rule', 'United States', 'U.S. Department of Health and Human Services, Office for Civil Rights', '45 CFR § 164.312 – Technical safeguards', 'Covered entities and business associates must implement technical safeguards for electronic protected health information, covering access control, audit controls, integrity, authentication and transmission security.', NULL, 'https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164'),
('Personal Information Protection Law (PIPL)', 'China', 'Cyberspace Administration of China', 'Article 38 – Conditions for providing personal information abroad', 'Providing personal information outside China requires meeting one of the listed conditions, such as passing a security assessment, obtaining certification or concluding the standard contract.', '2021-11-01', 'http://www.npc.gov.cn/'),
('Personal Information Protection Law (PIPL)', 'China', 'Cyberspace Administration of China', 'Article 40 – Domestic storage', 'Critical information infrastructure operators and handlers processing personal information above the volume set by the authority must store personal information collected in China domestically; providing it abroad requires a security assessment.', '2021-11-01', 'http://www.npc.gov.cn/'),
('Federal Law No. 152-FZ on Personal Data (as amended by No. 242-FZ)', 'Russia', 'Roskomnadzor', 'Article 18(5) – Localisation', 'When collecting personal data of Russian citizens, operators must ensure it is recorded, systematised, stored and updated using databases located in Russia, subject to listed exceptions.', '2015-09-01', 'http://pravo.gov.ru/'),
('Digital Personal Data Protection Act, 2023', 'India', 'Data Protection Board of India; Ministry of Electronics and Information Technology', 'Section 16 – Processing of personal data outside India', 'The Central Government may, by notification, restrict the transfer of personal data to notified countries or territories; laws providing a higher degree of protection continue to apply.', NULL, 'https://www.meity.gov.in/'),
('Lei Geral de Proteção de Dados (Law No. 13,709/2018)', 'Brazil', 'Autoridade Nacional de Proteção de Dados (ANPD)', 'Article 33 – International transfer', 'International transfer of personal data is permitted only in the listed cases, such as adequacy, specific safeguards like standard contractual clauses, or specific consent.', '2020-09-18', 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm'),
('Personal Data Protection Act 2012', 'Singapore', 'Personal Data Protection Commission', 'Section 26 – Transfer limitation obligation', 'An organisation must not transfer personal data outside Singapore except in accordance with prescribed requirements that ensure a comparable standard of protection.', '2014-07-02', 'https://sso.agc.gov.sg/Act/PDPA2012'),
('Privacy Act 1988 – Australian Privacy Principles', 'Australia', 'Office of the Australian Information Commissioner', 'APP 8 – Cross-border disclosure of personal information', 'Before disclosing personal information to an overseas recipient, an entity must take reasonable steps to ensure the recipient does not breach the Australian Privacy Principles, subject to exceptions.', '2014-03-12', 'https://www.oaic.gov.au/privacy/australian-privacy-principles'),
('Act on the Protection of Personal Information (APPI)', 'Japan', 'Personal Information Protection Commission', 'Article 28 – Provision to a third party in a foreign country', 'Providing personal data to a third party in a foreign country generally requires the individual''s prior consent, with exceptions for countries or recipients meeting equivalent standards.', NULL, 'https://www.ppc.go.jp/en/legal/'),
('UK GDPR and Data Protection Act 2018', 'United Kingdom', 'Information Commissioner''s Office', 'UK GDPR Article 44 – General principle for transfers', 'Personal data may be transferred outside the United Kingdom only when the conditions of Chapter V of the UK GDPR are met.', '2018-05-25', 'https://www.legislation.gov.uk/ukpga/2018/12/contents');