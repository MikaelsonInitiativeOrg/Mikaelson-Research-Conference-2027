import { createHash } from "node:crypto";
import postgres from "postgres";
import {
  DISCONTINUED_POSITION_SLUGS,
  SEED_POSITIONS,
} from "./recruitment/positions";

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
  -- Which version of this script the database already has, so it only runs when it changes.
  create table if not exists app_meta (key text primary key, value text not null);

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
  -- The full paper, uploaded as a PDF after acceptance. The upload link's key is stored only as a hash.
  alter table submissions add column if not exists paper_key_hash text;
  alter table submissions add column if not exists paper_pathname text;
  alter table submissions add column if not exists paper_filename text;
  alter table submissions add column if not exists paper_size integer;
  alter table submissions add column if not exists paper_uploaded_at timestamptz;
  -- The review workflow: screening, track reassignment, the track's consolidated recommendation,
  -- revisions, post-acceptance instructions and the final presentation confirmation.
  alter table submissions add column if not exists country text not null default '';
  alter table submissions add column if not exists keywords text not null default '';
  alter table submissions add column if not exists coauthors text not null default '';
  alter table submissions add column if not exists bio text not null default '';
  alter table submissions add column if not exists screening text not null default 'pending';
  alter table submissions add column if not exists screening_note text not null default '';
  alter table submissions add column if not exists assigned_track text;
  alter table submissions add column if not exists recommendation text not null default '';
  alter table submissions add column if not exists recommendation_note text not null default '';
  alter table submissions add column if not exists recommended_at timestamptz;
  alter table submissions add column if not exists recommended_by text;
  alter table submissions add column if not exists revision_note text not null default '';
  alter table submissions add column if not exists revision_due date;
  alter table submissions add column if not exists revision_requested_at timestamptz;
  alter table submissions add column if not exists revision_received_at timestamptz;
  alter table submissions add column if not exists instructions_sent_at timestamptz;
  alter table submissions add column if not exists confirmed_at timestamptz;

  -- Two reviewers per submission: slot 1 is the specialist, slot 2 the interdisciplinary reader.
  -- A declared conflict of interest is kept on the assignment, which makes the conflict register.
  create table if not exists reviews (
    reference      text not null references submissions (reference) on delete cascade,
    slot           smallint not null check (slot in (1, 2)),
    reviewer_name  text not null,
    reviewer_email text not null default '',
    status         text not null default 'pending',
    recommendation text not null default '',
    comments       text not null default '',
    conflict       boolean not null default false,
    conflict_note  text not null default '',
    assigned_at    timestamptz not null default now(),
    assigned_by    text not null,
    updated_at     timestamptz not null default now(),
    primary key (reference, slot)
  );

  -- Every email sent to a contributor about their submission, for the communication tracker.
  create table if not exists messages (
    id        bigint generated always as identity primary key,
    reference text not null,
    kind      text not null,
    subject   text not null,
    body      text not null default '',
    sent_to   text not null,
    sent_by   text not null,
    sent_at   timestamptz not null default now()
  );
  create index if not exists messages_reference on messages (reference);

  alter table tickets add column if not exists checked_in_at timestamptz;
  alter table tickets add column if not exists cancelled_at timestamptz;

  -- Volunteer applications from /volunteer. The CV, if one was sent, is in the private Blob store.
  create table if not exists volunteers (
    reference          text primary key,
    name               text not null,
    email              text not null,
    phone              text not null,
    location           text not null,
    role               text not null,
    custom_role        text not null default '',
    availability       text not null,
    hours_per_week     integer not null,
    volunteered_before boolean not null,
    experience         text not null,
    linkedin           text not null default '',
    motivation         text not null,
    cv_pathname        text,
    cv_filename        text,
    cv_size            integer,
    status             text not null default 'received',
    decided_at         timestamptz,
    decided_by         text,
    created_at         timestamptz not null default now()
  );
  create index if not exists volunteers_email on volunteers (lower(email));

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

  -- Organising team recruitment positions (seeded from defaults, managed in admin).
  create table if not exists recruitment_positions (
    id                text primary key,
    slug              text unique not null,
    title             text not null,
    department        text not null,
    reports_to        text not null default '',
    short_description text not null,
    summary           text not null,
    responsibilities  jsonb not null default '[]',
    qualifications    jsonb not null default '[]',
    deadline          text not null,
    status            text not null default 'open',
    published         boolean not null default true,
    sort_order        integer not null default 0,
    created_at        timestamptz not null default now(),
    updated_at        timestamptz not null default now()
  );
  create index if not exists recruitment_positions_order on recruitment_positions (sort_order, created_at);

  -- Organising team recruitment applications (native replacement for Google Form).
  create table if not exists recruitment_applications (
    reference              text primary key,
    position_slug          text not null,
    second_choice_slug     text not null default 'none',
    full_name              text not null,
    email                  text not null,
    city_state             text not null default '',
    profession             text not null,
    portfolio_url          text not null default '',
    weekly_hours           text not null,
    relevant_experience    text not null,
    deadline_example       text not null,
    tools                  jsonb not null default '[]',
    expectations_confirmed jsonb not null default '[]',
    ndpa_consent           boolean not null default false,
    cv_url                 text not null default '',
    cv_filename            text not null default '',
    cv_size                integer not null default 0,
    status                 text not null default 'received',
    notification_status    text not null default 'pending',
    notification_error     text not null default '',
    notification_attempts  integer not null default 0,
    notification_sent_at   timestamptz,
    decided_at             timestamptz,
    decided_by             text,
    decision_note          text not null default '',
    created_at             timestamptz not null default now()
  );
  alter table recruitment_applications add column if not exists notification_status text not null default 'pending';
  alter table recruitment_applications add column if not exists notification_error text not null default '';
  alter table recruitment_applications add column if not exists notification_attempts integer not null default 0;
  alter table recruitment_applications add column if not exists notification_sent_at timestamptz;
  create index if not exists recruitment_apps_email_role on recruitment_applications (lower(email), position_slug);
  create index if not exists recruitment_apps_status on recruitment_applications (status, created_at desc);

  -- Delivery log for outgoing transactional emails (auditability and retry diagnostics).
  create table if not exists email_log (
    id         bigint generated always as identity primary key,
    at         timestamptz not null default now(),
    recipient  text not null,
    subject    text not null,
    kind       text not null default 'general',
    reference  text not null default '',
    status     text not null,
    error      text not null default '',
    payload    jsonb,
    attempts   integer not null default 1,
    next_retry_at timestamptz
  );
  alter table email_log add column if not exists payload jsonb;
  alter table email_log add column if not exists attempts integer not null default 1;
  alter table email_log add column if not exists next_retry_at timestamptz;
`;

const SCHEMA_VERSION = createHash("sha256")
  .update(`${SCHEMA}\n${DISCONTINUED_POSITION_SLUGS.join(",")}\njsonb-array-fix-v1`)
  .digest("hex")
  .slice(0, 16);

async function seedPositions(sql: postgres.Sql) {
  for (const pos of SEED_POSITIONS) {
    await sql`
      insert into recruitment_positions (
        id, slug, title, department, reports_to, short_description, summary,
        responsibilities, qualifications, deadline, status, published, sort_order
      ) values (
        ${pos.slug}, ${pos.slug}, ${pos.title}, ${pos.department}, ${pos.reportsTo},
        ${pos.shortDescription}, ${pos.summary},
        ${sql.json(pos.responsibilities)},
        ${sql.json(pos.qualifications)},
        ${pos.deadline}, ${pos.status}, ${pos.published}, ${pos.sortOrder}
      )
      on conflict (slug) do update set
        sort_order = excluded.sort_order,
        responsibilities = case
          when jsonb_typeof(recruitment_positions.responsibilities) <> 'array'
            or jsonb_array_length(recruitment_positions.responsibilities) = 0
          then excluded.responsibilities
          else recruitment_positions.responsibilities
        end,
        qualifications = case
          when jsonb_typeof(recruitment_positions.qualifications) <> 'array'
            or jsonb_array_length(recruitment_positions.qualifications) = 0
          then excluded.qualifications
          else recruitment_positions.qualifications
        end
    `;
  }

  for (const discontinuedSlug of DISCONTINUED_POSITION_SLUGS) {
    await sql`
      update recruitment_positions
      set status = 'closed', published = false, updated_at = now()
      where slug = ${discontinuedSlug}
        and (status <> 'closed' or published <> false)
    `;
  }
}

/**
 * Brings the tables up to date, once per server instance. A single quick read finds out whether the
 * database already has this version of the script; only when it does not does the script run.
 */
async function prepare(sql: postgres.Sql) {
  const current = await sql<{ value: string }[]>`select value from app_meta where key = 'schema'`.catch(() => []);
  if (current[0]?.value === SCHEMA_VERSION) return;
  await sql.unsafe(SCHEMA);
  await seedPositions(sql);
  await sql`insert into app_meta (key, value) values ('schema', ${SCHEMA_VERSION}) on conflict (key) do update set value = excluded.value`;
}

/** The connection, with the tables in place. Throws if DATABASE_URL is not set. */
export async function db() {
  if (!url) throw new Error("DATABASE_URL is not set");
  client ??= postgres(url, { prepare: false, max: 3, idle_timeout: 20, onnotice: () => {} });
  const sql = client;
  ready ??= prepare(sql).catch((error) => {
    ready = null; // try again on the next request
    throw error;
  });
  await ready;
  return sql;
}
