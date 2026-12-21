# Example Prompts (Recipes)

Copy any prompt below, swap in your details, and send it to your agent. You do not need to name a playbook — `creek-mode` selects the right one automatically.

## Clarify a fuzzy idea (`discover`)

- > I want to make a website or small tool for my studio, but I am not sure what features to include yet. Walk me through it one simple question at a time before building anything.

## Build a first version (`start`)

- **Check feasibility first (no files created):**
  > Can Creek run a daily reminder app that sends emails through an external API? Tell me whether it works unregistered or needs `creek login`. Do not build anything yet.
- **Landing page:**
  > Build a clean landing page for a neighborhood ceramic studio with workshop dates, pricing, and a contact email. Deploy it to Creek and verify it loads on mobile.
- **Sign-up form (persisted):**
  > Build an event sign-up form that saves name, email, and dietary notes in a database and shows the count of registered guests. Deploy it and verify a real submission survives reload. I am fine starting unregistered if it works.
- **Voting wall:**
  > Build a live question wall where visitors can post a short question and upvote existing ones, sorted by votes. Deploy it and confirm a new post and upvote persist after refreshing.
- **Interactive tool:**
  > Build a simple split-bill calculator with tip percentage and rounding options that runs entirely in the browser. Deploy it and verify the calculation UI loads on mobile.
- **Portfolio / link hub:**
  > Build a minimalist personal portfolio page with 4 project cards, short bios, and social links. Deploy it and check there are no horizontal scrollbars on a 375px screen.

## Compare directions first (`prototype`)

- > I am unsure whether my book club page should feel like a magazine editorial grid or a simple card list. Make 3 throwaway layout variants behind a switcher locally so I can pick one before we build the real app.

## Migrate an existing project (`migrate-to-creek`)

- > I already have a local Next.js + SQLite app with a `.env` file and want to move it to Creek. Audit the framework version, config, database adapter, env keys, and login requirements first before editing any files.

## Graduate from sandbox to production (`promote`)

- > I liked the sign-up app in my anonymous sandbox and just signed in with `creek login`. Claim the project name, align `creek.toml`, provision and migrate a persistent D1 database, deploy to production, and verify the permanent URL.

## Deploy & verify (`ship` / `verify`)

- > Check my login state, dry-run the deploy, ship this app to Creek, and report the live URL with its deploy proof.
- > Verify my deployed URL end to end: check expected headings, run a real write-then-read on the API, save a re-runnable check script, check mobile width, and make sure no secrets or private data leak before I share the link.

## Change safely (`change`)

- > Add a CSV export button and a "notes" column to my existing RSVP app without breaking current behavior or losing existing production data. Pin the current live check first, run any needed migration safely, redeploy, and rerun checks.

## Debug & fix (`bug-fix`)

- > My deploy failed with this error: [paste error]. Classify whether it is a code error, config error, or rate/egress limit, reproduce what you can, fix only what evidence supports, and verify on the deployed URL.
- > Someone reported the voting wall still shows old counts after clicking upvote. Reproduce it on the live URL, inspect caching headers and logs, add a failing check first, fix it, and re-verify live.

## Tune speed (`perf`)

- > My deployed list page feels sluggish. Measure a baseline on the live URL first (and check `creek metrics` if logged in), apply the cheapest fix that gets TTFB under 250ms, re-measure, and revert anything that does not help.

## Recover quickly (`rollback`)

- > The latest production deploy broke checkout on my site. Roll back to the previous active deployment first, verify the live URL recovers, then investigate the broken deployment ID.

## Operate a live project (`operate`)

- > Add `RESEND_API_KEY` as a production env var (I will provide the value), never commit it, confirm which deploy picks it up, and verify it appears in `creek env ls`.
- > Query my production database to count duplicate sign-ups and export the full list to a local CSV file. Show me the count before changing any rows.
- > Attach the custom domain `app.example.com` to this project, show me the DNS records to add, and verify once it activates.
- > Delete the unused test project `old-demo` after confirming the slug with me, and tell me which team-owned databases or buckets remain.
