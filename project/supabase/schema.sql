-- ==============================================================================
-- Flowstate Supabase Schema (Gmail, Calendar, Meet, Docs, Settings & History)
-- ==============================================================================
-- Paste and run this file in Supabase Dashboard -> SQL Editor -> New query.
-- All tables enable Row Level Security (RLS). Your Next.js server routes use
-- SUPABASE_SERVICE_ROLE_KEY (server-only), which bypasses RLS safely.
-- ==============================================================================

create table if not exists email_threads (
  id text primary key,
  to_email text not null default '',
  sender text not null default '',
  subject text not null default '',
  snippet text not null default '',
  time_label text not null default '',
  status text not null check (status in ('Needs Review', 'Auto-Replied')),
  draft text not null default '',
  gmail_draft_id text,
  gmail_message_id text,
  sync_state text not null default 'local-only' check (sync_state in ('gws-synced', 'local-only')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table if not exists calendar_events (
  id text primary key,
  time_label text not null default '',
  title text not null default '',
  platform text not null default '',
  notes text not null default '',
  status text not null default 'Upcoming',
  meet_link text,
  html_link text,
  start_iso text,
  end_iso text,
  attendees text[] not null default '{}',
  booked boolean not null default false,
  booked_at timestamptz,
  sync_state text not null default 'local-only' check (sync_state in ('gws-synced', 'local-only'))
);

create table if not exists workspace_docs (
  id text primary key,
  name text not null default '',
  folder text not null default 'Google Docs',
  updated_label text not null default '',
  summary text not null default '',
  web_view_link text,
  sync_state text not null default 'local-only' check (sync_state in ('gws-synced', 'local-only'))
);

create table if not exists meet_spaces (
  id text primary key,
  meeting_uri text not null,
  meeting_code text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists workspace_settings (
  id text primary key default 'default',
  autonomy text not null default 'review' check (autonomy in ('review', 'balanced', 'auto')),
  daily_digest boolean not null default true,
  meeting_notes boolean not null default true,
  paused_integrations text[] not null default '{}'
);

-- Unified chronological history of emails, Calendar bookings, Meet rooms, Docs & settings
create table if not exists activity_history (
  id text primary key,
  service text not null check (service in ('gmail', 'calendar', 'meet', 'docs', 'agent', 'settings')),
  action text not null,
  title text not null,
  detail text not null default '',
  status text not null default 'completed',
  link_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_history_created_at
  on activity_history (created_at desc);

create index if not exists idx_activity_history_service_created_at
  on activity_history (service, created_at desc);

create index if not exists idx_email_threads_created_at
  on email_threads (created_at desc);

create index if not exists idx_calendar_events_booked_at
  on calendar_events (booked_at desc);

create index if not exists idx_meet_spaces_created_at
  on meet_spaces (created_at desc);

insert into workspace_settings (id, autonomy, daily_digest, meeting_notes, paused_integrations)
values ('default', 'review', true, true, array[]::text[])
on conflict (id) do nothing;

-- Keep tables private (server-side service role / secret key bypasses RLS)
alter table email_threads enable row level security;
alter table calendar_events enable row level security;
alter table workspace_docs enable row level security;
alter table meet_spaces enable row level security;
alter table workspace_settings enable row level security;
alter table activity_history enable row level security;

-- Ensure the server-side service_role has table privileges
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  email_threads,
  calendar_events,
  workspace_docs,
  meet_spaces,
  workspace_settings,
  activity_history
to service_role;
