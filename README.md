# Mikaelson Institute Research Conference 2027

The conference site, live at https://conference.mikaelsongroup.com. Next.js 16 (App Router), Tailwind v4.

```bash
npm run dev
```

All conference copy (dates, venue, tracks, tickets, sponsor tiers) lives in `src/lib/content.ts`.

## Environment variables

Set these in the Vercel project, then redeploy. For local development, `vercel env pull` writes them to `.env.local`.

| Variable | What it does |
| --- | --- |
| `DATABASE_URL` | Neon Postgres, set by the Neon integration. Stores submissions, ticket orders and the interest list. Tables are created on first use. |
| `RESEND_API_KEY` | Resend, set by the Resend integration. Sends every email. |
| `EMAIL_FROM` | The sender, on a domain verified in Resend, e.g. `Research Conference 2027 <conference@mikaelsongroup.com>`. |
| `NOTIFY_EMAIL` | Optional. Where the Institute's copies go. Defaults to the address in `content.ts`. |
| `PAYSTACK_SECRET_KEY` | Paystack. Only needed once ticket prices are set in `content.ts`. |

Without `DATABASE_URL`, local development saves to `.data/*.jsonl`; production tells people to email instead.
Without `RESEND_API_KEY` and `EMAIL_FROM`, local development writes each email to `.data/outbox/` so it can be opened in a browser; production skips email and logs it.

## Emails

| When | To the person | To the Institute |
| --- | --- | --- |
| An abstract is submitted | Confirmation with the reference and details | The full submission, including the abstract |
| A ticket is reserved (no price yet) | Ticket details and reference; nothing charged | The reservation |
| A ticket is paid | Confirmed ticket with amount paid | The payment |
| Someone registers interest | Confirmation they are on the list | The sign-up |

Replies to any of these go to the Institute.

## Paystack

Set the webhook URL in the Paystack dashboard to `https://conference.mikaelsongroup.com/api/paystack/webhook`, so a payment is confirmed even if the buyer closes the tab before returning to the site.
