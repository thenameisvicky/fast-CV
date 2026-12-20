-- One row per cron. The timetable lives here, so a restart does not change it.
CREATE TABLE IF NOT EXISTS cron (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    is_enabled BOOLEAN NOT NULL DEFAULT true,
    next_run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_started_at TIMESTAMPTZ,
    last_finished_at TIMESTAMPTZ,
    last_status TEXT CHECK (last_status IN ('running', 'success', 'failed')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Written by the plan_reminder cron, for the plan banner. NULL means nothing to say.
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS plan_notice TEXT
    CHECK (plan_notice IN ('ending_soon', 'ended'));
