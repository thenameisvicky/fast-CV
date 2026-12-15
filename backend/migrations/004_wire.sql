CREATE TABLE IF NOT EXISTS models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT NOT NULL CHECK (provider IN ('anthropic', 'openai')),
    model_id TEXT NOT NULL,
    label TEXT NOT NULL,
    price_in_per_mtok NUMERIC(10, 4) NOT NULL,
    price_out_per_mtok NUMERIC(10, 4) NOT NULL,
    credit_multiplier INTEGER NOT NULL DEFAULT 1,
    enabled BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (provider, model_id)
);

-- Prices checked on the providers' own pages, 2026-12-12.
INSERT INTO models (provider, model_id, label, price_in_per_mtok, price_out_per_mtok)
VALUES
    ('anthropic', 'claude-haiku-5-5', 'Claude Haiku 5.5', 0.10, 0.50),
    ('openai', 'gpt-6-luna', 'GPT-6 Luna', 0.10, 0.50)
ON CONFLICT (provider, model_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS wires (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES userdetails (id) ON DELETE CASCADE,
    resume_id UUID REFERENCES userresumedetails (id),
    result JSONB NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS llmproviderdetails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wire_id UUID NOT NULL REFERENCES wires (id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('managed', 'byo', 'local')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pointcontactemaildetails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wire_id UUID NOT NULL REFERENCES wires (id) ON DELETE CASCADE,
    resume_id UUID REFERENCES userresumedetails (id),
    contact TEXT,
    job_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
