-- The membership plan a person picked on the gym's QR sign-up form (optional). The desk sees it and the Start membership sheet
-- opens with it chosen; nothing starts until the desk takes the payment. NULL: they didn't pick one (or the member was added at the desk).
ALTER TABLE members ADD COLUMN interested_plan_id TEXT;
