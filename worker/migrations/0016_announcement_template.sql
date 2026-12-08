-- Notices now come in templates (new feature, payment reminder, simple message). `extra` holds the poster parts of a designed one as JSON.
ALTER TABLE announcements ADD COLUMN template TEXT NOT NULL DEFAULT 'NOTE' CHECK (template IN ('FEATURE', 'REMINDER', 'NOTE'));
ALTER TABLE announcements ADD COLUMN extra TEXT;
