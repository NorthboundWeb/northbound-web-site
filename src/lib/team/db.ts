/**
 * The team Sales Kit's database: Postgres (Supabase), reached from the server
 * only. The address comes from an environment variable and never reaches the
 * browser. Tables live in their own `nb_team` schema, which Supabase's public
 * API does not expose, with Row Level Security switched on and no policies, so
 * nothing but this server can read or write them.
 *
 * The schema creates itself the first time the kit is opened, so there is no
 * SQL to run by hand. To change it later: add statements that are safe to run
 * twice (`add column if not exists` and the like) to the end of DDL and raise
 * SCHEMA_VERSION; every server then applies them once, the next time it starts.
 */
import postgres from 'postgres'

export class TeamSetupError extends Error {}

/** POSTGRES_URL is what the Supabase–Vercel integration sets; the others are for doing it by hand. */
function rawUrl() {
  return (process.env.TEAM_DATABASE_URL || process.env.POSTGRES_URL || process.env.DATABASE_URL || '').trim()
}

export const dbConfigured = () => rawUrl() !== ''

type Sql = ReturnType<typeof postgres>

/** Kept in nb_team.meta, so a cheap check says whether the tables are up to date. */
const SCHEMA_VERSION = 'nb-team-2'

const DDL = `
-- One server at a time: the lock is released when this batch finishes.
select pg_advisory_xact_lock(724200115);

-- Written this way (rather than "create schema if not exists") so it also works for a
-- database login that is only allowed inside a schema someone else made for it.
do $$ begin
  if to_regnamespace('nb_team') is null then create schema nb_team; end if;
end $$;

create table if not exists nb_team.meta (
  key text primary key,
  value text not null
);

create table if not exists nb_team.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_key text not null unique,
  role text not null default 'seller' check (role in ('admin', 'seller')),
  code_hash text not null,
  first_code boolean not null default true,
  starter_code text,
  active boolean not null default true,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists nb_team.sessions (
  token_hash text primary key,
  member_id uuid not null references nb_team.members (id) on delete cascade,
  acting_as uuid references nb_team.members (id) on delete set null,
  via_setup boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists nb_team.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references nb_team.members (id) on delete restrict,
  business text not null,
  contact text not null default '',
  phone text not null default '',
  town text not null default '',
  website text not null default '',
  notes text not null default '',
  status text not null default 'talked' check (status in ('talked', 'model', 'sold', 'no')),
  scan jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Chat. One conversation per team member, between them and the owner: thread_id is
-- that member. A request is about one saved client; if the client is deleted the
-- message stays but no longer points at anyone.
create table if not exists nb_team.messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references nb_team.members (id) on delete cascade,
  from_owner boolean not null,
  kind text not null default 'text' check (kind in ('text', 'build', 'sold', 'price', 'change', 'update')),
  body text not null default '',
  client_id uuid references nb_team.clients (id) on delete set null,
  nonce text,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);

create index if not exists messages_thread_idx on nb_team.messages (thread_id, id desc);
create index if not exists messages_unseen_idx on nb_team.messages (thread_id) where seen_at is null;
create index if not exists messages_client_idx on nb_team.messages (client_id) where client_id is not null;
-- A message sent twice (a retry on a bad signal) is stored once.
create unique index if not exists messages_nonce_idx on nb_team.messages (thread_id, nonce) where nonce is not null;

create index if not exists clients_owner_idx on nb_team.clients (owner_id, updated_at desc);
create index if not exists sessions_member_idx on nb_team.sessions (member_id);
-- There is one owner. The database refuses a second, whatever the code above it does.
create unique index if not exists members_one_owner on nb_team.members (role) where role = 'admin';

alter table nb_team.meta enable row level security;
alter table nb_team.members enable row level security;
alter table nb_team.sessions enable row level security;
alter table nb_team.clients enable row level security;
alter table nb_team.messages enable row level security;

insert into nb_team.meta (key, value) values ('schema', '${SCHEMA_VERSION}')
on conflict (key) do update set value = excluded.value;
`

function connect(): Sql {
  let u: URL
  try {
    u = new URL(rawUrl())
  } catch {
    throw new TeamSetupError('The database address is not a valid URL.')
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
  // Only the parts we need are taken from the URL: extra query parameters that
  // some dashboards add are not passed on to the database.
  return postgres({
    host: u.hostname,
    port: Number(u.port || 5432),
    database: decodeURIComponent(u.pathname.replace(/^\//, '')) || 'postgres',
    username: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    ssl: local ? false : 'require',
    // Supabase's pooler (port 6543) shares connections between requests, which
    // rules out named prepared statements.
    prepare: false,
    max: 3,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  })
}

async function ensureSchema(sql: Sql) {
  const [t] = await sql`select to_regclass('nb_team.meta') is not null as there`
  const [row] = t?.there ? await sql`select value from nb_team.meta where key = 'schema'` : []
  if (row?.value !== SCHEMA_VERSION) await sql.unsafe(DDL)
}

const g = globalThis as unknown as { __nbTeamDb?: { sql: Sql; ready?: Promise<void> } }

/** The connection, with the tables guaranteed to exist. */
export async function db(): Promise<Sql> {
  if (!dbConfigured()) throw new TeamSetupError('No database is connected yet.')
  const s = (g.__nbTeamDb ??= { sql: connect() })
  s.ready ??= ensureSchema(s.sql).catch((e) => {
    s.ready = undefined
    throw e
  })
  await s.ready
  return s.sql
}
