-- Plans are free, go and pro. The old paid plan 'managed' becomes 'go'.
ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_plan_check;
UPDATE subscriptions SET plan = 'go' WHERE plan = 'managed';
ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_plan_check
    CHECK (plan IN ('free', 'go', 'pro'));

-- How often the user pays. Credits still come monthly on every period.
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS billing_period TEXT NOT NULL DEFAULT 'monthly'
    CHECK (billing_period IN ('monthly', 'quarterly', 'yearly'));
