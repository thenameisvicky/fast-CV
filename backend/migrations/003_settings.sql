CREATE TABLE IF NOT EXISTS usersettingsdetails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES userdetails (id) ON DELETE CASCADE,
    default_provider TEXT,
    default_model TEXT,
    local_llm_url TEXT,
    api_keys JSONB NOT NULL DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- user_id is null for seeded templates.
CREATE TABLE IF NOT EXISTS userresumedetails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES userdetails (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    content JSONB NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO userresumedetails (id, user_id, name, content)
VALUES (
    '00000000-0000-4000-8000-000000000001', NULL, 'Software engineer template',
    '{"name":"Your Name","contacts":[{"label":"you@example.com","url":"mailto:you@example.com"}],
      "summary":{"id":"s-1","text":"Software engineer with experience building web services."},
      "experience":[{"id":"e-1","org":"Company","role":"Software Engineer","dates":"2024 - Present","location":"City",
        "bullets":[{"id":"b-1","text":"Built and maintained REST APIs used by the product team."}]}],
      "projects":[],"skills":[{"id":"k-1","label":"Languages","items":["JavaScript","SQL"]}],
      "education":[{"id":"d-1","school":"University","degree":"B.E. Computer Science","dates":"2020 - 2024","location":"City"}]}'
)
ON CONFLICT (id) DO NOTHING;
