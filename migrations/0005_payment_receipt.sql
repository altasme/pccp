-- Payment receipt uploaded by the applicant with their payment report (replaces the typed bank reference).
-- JSON: { key, name, type, size, at }. The file itself is in the media bucket under receipts/, served only to the admin.
-- payment_reference stays for reports sent before this change.
ALTER TABLE membership_applications ADD COLUMN payment_receipt TEXT;
