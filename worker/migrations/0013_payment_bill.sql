-- A photo of the paper bill or UPI screenshot behind a payment, kept small (shared/bills.ts). The file lives in R2 at
-- gyms/<gym_id>/bills/<payment_id>.webp (or .jpg); this column holds that key. NULL: no bill was attached.
ALTER TABLE payments ADD COLUMN bill_key TEXT;
