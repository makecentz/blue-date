-- Staff can moderate without creating a discoverable member profile.
alter table public.trade_verifications
  drop constraint trade_verifications_reviewed_by_fkey,
  add constraint trade_verifications_reviewed_by_fkey foreign key (reviewed_by)
    references auth.users(id) on delete set null;

alter table public.reports
  drop constraint reports_reviewer_fkey,
  add constraint reports_reviewer_fkey foreign key (reviewer)
    references auth.users(id) on delete set null;
