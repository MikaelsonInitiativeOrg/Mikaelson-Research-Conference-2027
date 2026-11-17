import postgres from "postgres";

/**
 * The Neon database. The Vercel integration sets DATABASE_URL (the pooled address), so prepared
 * statements are off: the pooler does not keep them between queries. The tables are created the
 * first time they are needed, so a fresh database needs no setup step.
 */

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

let client: postgres.Sql | null = null;
let ready: Promise<unknown> | null = null;

export const hasDatabase = () => Boolean(url);

const SCHEMA = `
  create table if not exists submissions (
    reference    text primary key,
    name         text not null,
    email        text not null,
    capacity     text not null,
    organisation text not null default '',
    track        text not null,
    format       text not null,
    title        text not null,
    abstract     text not null,
    status       text not null default 'received',
    created_at   timestamptz not null default now()
  );
  create index if not exists submissions_email on submissions (lower(email));

  create table if not exists interest (
    email      text primary key,
    created_at timestamptz not null default now()
  );

  create table if not exists tickets (
    reference  text primary key,
    status     text not null,
    name       text not null,
    email      text not null,
    capacity   text not null default '',
    ticket     text not null,
    quantity   integer not null,
    amount     numeric,
    currency   text not null,
    created_at timestamptz not null default now(),
    paid_at    timestamptz
  );
  create index if not exists tickets_email on tickets (lower(email));

  -- Added for the admin area. "add column if not exists" brings older tables up to date.
  alter table submissions add column if not exists decided_at timestamptz;
  alter table submissions add column if not exists decided_by text;
  alter table tickets add column if not exists checked_in_at timestamptz;
  alter table tickets add column if not exists cancelled_at timestamptz;

  -- One-time sign-in links and signed-in sessions. Only hashes are stored, never the token itself.
  create table if not exists admin_tokens (
    token_hash text primary key,
    email      text not null,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null
  );
  create table if not exists admin_sessions (
    id_hash    text primary key,
    email      text not null,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null
  );

  -- Every change made in the admin area: who did what, to which record, and when.
  create table if not exists admin_log (
    id         bigint generated always as identity primary key,
    at         timestamptz not null default now(),
    email      text not null,
    action     text not null,
    reference  text not null default '',
    detail     text not null default ''
  );
`;

/** The connection, with the tables in place. Throws if DATABASE_URL is not set. */
export async function db() {
  if (!url) throw new Error("DATABASE_URL is not set");
  client ??= postgres(url, { prepare: false, max: 3, idle_timeout: 20, onnotice: () => {} });
  const sql = client;
  ready ??= sql.unsafe(SCHEMA).catch((error) => {
    ready = null; // try again on the next request
    throw error;
  });
  await ready;
  return sql;
}
