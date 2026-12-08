# Mellox: what is remaining (checked 7 December 2026)

Checked: the code, the live site, the database, provider APIs, and your Chrome
(Gmail, Meta, Google Cloud, Canva, Supabase, GitHub, OpenRouter, Post for Me,
Slack, Cloudflare). Nothing was paid, submitted or changed.

**Not checked:** Railway production variables (your Chrome account there has no
projects), Resend, Composio, KIE and Stripe dashboards (not signed in; KIE and
Stripe were checked by API), and the Canva feedback text.

---

## A. Do today (things are broken or at risk now)

### A1. AI money is finished
- OpenRouter balance: **$0.13**. Auto top-up is off.
- KIE balance: **-1.15 credits**.
- Pictures and video failed for users on 4 and 5 December.
- The live site still uses **KIE** for text and pictures, which was 4-5x slower.

To do:
- [ ] Add credit on OpenRouter and turn on Auto Top-Up.
- [ ] Add credit on KIE (video and sound need it).
- [ ] On Railway set `AI_PROVIDER=openrouter` and `IMAGE_PROVIDER=openrouter`.
- [ ] Raise the OpenRouter key limit (now $10).

### A2. Post for Me is not paid
- Card payments failed again and again (29 Oct to 12 Nov).
- Dashboard says "Set up billing to get started". Your API key is rejected.
- 11 connected social accounts depend on it (6 LinkedIn, 3 Instagram, 1 Facebook, 1 X).
- X, Threads and TikTok have no backup.

To do:
- [ ] Set up billing again.
- [ ] Create a new API key and put it on Railway (and in your local `.env`).
- [ ] Check the webhook secret and press Connect again on one account.
- [ ] Publish one test post on each network.

### A3. Rotate keys: Railway had a security attack
- Railway emailed on 23 October: your variables **match what the attacker searched
  for** (AI and cloud keys). Two workspaces were named: yours and
  `forlonglivepakistan-rgb`.
- I cannot see which keys you changed since then.

To do, if not done already:
- [ ] Rotate: OpenRouter, KIE, Supabase service key and database password, Stripe
  secret and webhook secret, GitHub App key, Composio, Meta app secret, Google
  client secrets, R2 keys, Tavily, Slack, Notion, Canva, `CRON_SECRET`.
- [ ] Update Railway and Supabase Vault (`mellox_cron_secret`), then redeploy.
- [ ] Do **not** change token encryption keys without a plan: stored logins would stop working.
  Connector tokens (Canva and others) are also tied to the Supabase service key.
- [ ] Check usage logs on OpenRouter, KIE and Stripe for strange activity.

### A4. Canva: Version 3 is in review (submitted 7 December, 5-15 days)
The login was **not** sent: the form says it will follow on the review ticket. Without
it, Canva will send the app back again.

To do, within 1-2 days:
- [ ] mellox.ai/signup (private window): create a review account (your email, no 2FA).
- [ ] Invite it as **editor** to the "Raval" workspace with 7 picture posts.
- [ ] Railway → Mellox AI → Variables: add
  `FEATURE_FLAG_CANVA_OWN_APP_ENABLED_WS_e23250ce-df48-480a-8425-76a233514ed9` = `true`, then Deploy.
- [ ] Sign in as it: Settings → Connectors → Canva → Connect, then Library → Edit in Canva.
- [ ] Reply on Canva's new review ticket (watch your email) with that email and password.
- [ ] **Change the password of `zainmudassariqbal`.** Canva had it before and it is a super admin.

### A5. Google payments profile suspended
- Google Payments emailed `threereachai` four times; deadline was **5 December**.
- The profile is in the name of "Hafiz Muhammad Suleman".

To do:
- [ ] Open pay.google.com yourself (not the email link) and check it.
- [ ] Check if any Mellox service (Google Cloud, ads, domain) pays with this profile.

### A6. GitHub 2FA deadline: 13 December
- [ ] Turn on 2FA for the account `forlonglivepakistan-rgb`. (`ZainIqbal-01` already has it.)

---

## B. Approvals (needed before many people can use features)

### B1. Meta (Inbox auto-reply): **not submitted**
Today only you can use it. The app is "Unpublished".
- Done: business verification, privacy, terms, data deletion pages.
- [ ] Link an Instagram professional account to the Facebook Page. Meta refused
  before ("Business account not allowed to advertise"), so this may need an appeal.
- [ ] Confirm identity on your Facebook profile (needed to test messages).
- [ ] Record the screencast (script in `docs/meta/app-review.md`); 11 items need it.
- [ ] Create a reviewer test login with an active plan, add it to the form.
- [ ] Submit, wait, switch the app to Live, reconnect once.

### B2. Google Analytics and Search Console: ready except the video
It works today (4 active connections, syncs succeeding). Not yet verified, so
users see a warning and there is a 100 user limit.

Done: both read-only scopes and the reason added in Data Access, APIs enabled,
redirect address correct, privacy text corrected in code (not deployed).

To do:
- [ ] Commit and deploy (existing Google connections will be asked to agree again).
- [ ] Record the video: sign in to mellox.ai with Google; Analytics → Connect; show
  the warning screen, the consent screen with both permissions and the address bar
  with the client id; pick the property and site; show Website and Search numbers
  and an insight; Disconnect. Upload to YouTube as Unlisted.
- [ ] Google Cloud → Data Access → paste the link → Save → Verification Center → submit.

### B3. Other platforms
- [ ] Pinterest: needs "Standard access" before Pins can be created.
- [ ] Reddit: commercial use not approved; the app stays off.
- [ ] Instagram, Facebook, LinkedIn, YouTube, Gmail, Drive, Google Ads, HubSpot,
  Mailchimp, Sheets, Canva are marked "testing". Users see them only if
  `FEATURE_FLAG_INTEGRATIONS_TESTING=true` on Railway. Publish tests with real
  accounts were never recorded.
- [ ] Webflow and GitHub apps: check that other people can install them (not checked).
- Slack: publicly distributed. Done.

---

## C. Money and billing
- [ ] **No active paying subscriber right now.** Stripe has 1 canceled and 1 past due.
- [ ] Contact the past-due Starter customer (a real user, grace ended 4 December).
- [ ] Stripe still says **Antrosys** (name, card statement, website). Change to
  Mellox, or customers may dispute the charge.
- [ ] Add a Stripe support email.
- [ ] Add `mellox.ai` under Payment method domains (for Apple Pay / Google Pay).
- [ ] Make one real test purchase and refund it (`docs/billing/STRIPE-FOR-UMAR.md`).
- [ ] 3 manual purchase requests are waiting in `/admin` since October.
- [ ] Supabase Pro: confirm the $25 invoice (3 Dec) is paid.
- [ ] Several services failed because the card or wallet had no money (Post for Me,
  Railway, Hostinger). Use one funded card for company services.
- Stripe readiness check passes (21 of 21 prices).

## D. Hosting and email
- [ ] Railway: accept the invite to **invigorating-mercy** (sent 6 December) so you
  can see production.
- [ ] Railway: in November a card failed and deployments were stopped in one
  workspace. Check that billing is fine on the production one.
- [ ] **Email may be getting lost:** `mellox.ai` has mail records for both Zoho and
  ImprovMX at the same priority. Keep only one. This affects `support@` and
  `privacy@`, which reviewers write to.
- [ ] Add Zoho to the SPF record if you keep Zoho; later make DMARC stricter than `p=none`.
- [ ] Check `RESEND_API_KEY` and `BILLING_EMAIL_FROM` are on Railway (not in local
  `.env`). Without them, no notification emails go out.
- [ ] Check these are on Railway, they are only in `.env.local` here:
  `NOTION_TOKEN_ENCRYPTION_KEY`, `CANVA_TOKEN_ENCRYPTION_KEY`,
  `BILLING_ADMIN_USER_IDS`, `META_WEBHOOK_VERIFY_TOKEN`.
- Domain `mellox.ai` is fine until August 2028.
- Another project: `cobaltcowork.com` / `.online` need email verification at
  Hostinger or they can be suspended.

## E. Limits
| Service | Now | Warning |
|---|---|---|
| Supabase | Pro, 2 GB disk of 8 | Spend cap is on: over the limit it can become read-only. "Disk IO budget" warnings in November. |
| Tavily | 210 of 1,000 this month | Free plan. |
| Cloudflare R2 | 738 MB | Free up to 10 GB. |
| OpenRouter | $0.13 | See A1. |
| KIE | below 0 | See A1. |
| Your PC | G: 116 MB free, C: 2.2 GB | Builds and git can fail or break. Free space. |

## F. Security and code
Good: every database table has row security, 0 Supabase errors, daily backups,
cron jobs healthy, old committed keys were changed since, repository is private.

- [ ] **CI, SAST and SEO tests fail on every commit**, so a real bug would not be noticed.
- [ ] GitHub shows **141 dependency alerts** (9 critical: Pillow and PyTorch in
  `services/local-ai`, tinypool in the old `mellox/` folder, tar).
- [ ] `npm audit`: 19 (1 critical, 8 high).
- [ ] Secret scan fails on 8 lines in `vendor/motionmox` (they look like false alarms; mark them).
- [ ] Supabase: 20 small warnings (functions without a fixed `search_path`), and
  turn on leaked-password protection and captcha (no captcha key is set up).
- [ ] Old keys are still in git history (August-September). They were replaced; never reuse them.
- [ ] No error alerts: set `SENTRY_DSN` and `ALERT_WEBHOOK_URL`. Set `REDIS_URL` too.
- [ ] Storage files are not in Supabase backups.
- [ ] Vercel previews fail on every commit: disconnect Vercel.

## G. Remove things you may still pay for
- [ ] DataForSEO (removed from the product), SocialAPI, the old Anthropic key.
- [ ] The old Supabase project (`OLD_SUPABASE_*`).
- [ ] The old SDR server on AWS (its domain no longer exists; check it is not still billing).
- [ ] Rixot, if backlinks stay paused.

## H. Built but not switched on
- [ ] Creative skill packs (Round 9 and 10) are off until a paid blind test (about $13-18).
- [ ] Proof Engine (Experiments), AI answer probes, tracked links: off.
- [ ] Speed checks need `GOOGLE_PAGESPEED_API_KEY` (not in local `.env`).
- [ ] Backlinks: "coming soon".
- [ ] Pricing leftovers: image redo rate, KIE cost rows, UGC cost metering.

## Suggested order
1. A1 and A2 (product works again). 2. A3 (keys). 3. A5, A6. 4. Email records and
Stripe name. 5. Canva resubmit. 6. Meta submit. 7. Google verification.
8. Fix CI and dependencies.
