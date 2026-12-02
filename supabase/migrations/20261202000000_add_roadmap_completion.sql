alter table public.roadmap_status
  add column if not exists completed boolean not null default false;
