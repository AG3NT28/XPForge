create table life_os_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  schema_version integer not null,
  updated_at timestamptz not null default now()
);

alter table life_os_state enable row level security;

create policy "Users manage their own state"
  on life_os_state for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
