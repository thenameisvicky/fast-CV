-- Where the user is with the application a result was made for.
ALTER TABLE wires ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'saved'
    CHECK (status IN ('saved', 'applied', 'interview', 'offer', 'rejected'));
