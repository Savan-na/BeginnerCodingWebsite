# Turning on optional cloud saving: owner's guide

Follow this guide only if you decide that learners should be able to save progress across devices (specification §4.2, "optional account persistence"). Without it, the site keeps working exactly as it does now, with data saved on the device only.

It takes about 30 minutes. Everything here is free on Supabase's Free plan.

**Safety rules:**
- **Never paste the database password or the *secret* key into chat, email, Git or a document.** They go only into the Supabase and Vercel settings pages and a password manager.
- The *publishable* key is designed to be public (the browser uses it), so it is safe to show.

## 1. Create the Supabase project (10 minutes)

1. Go to https://supabase.com and sign up. "Continue with GitHub" is easiest; use the same GitHub account as the code (Savan-na).
2. Click **New project** and fill in:
   - **Name:** `beginner-python-test`. The owner chose to start with a test project (PROMPTS 68); it can become the production project once my checks pass.
   - **Database password:** click **Generate a password**, then save it in your password manager. You will rarely need it.
   - **Region:** **Asia-Pacific (Sydney)**, which keeps Australian learners' data in Australia.
   - **Plan:** Free.
3. Wait until the project says it is ready (1–2 minutes).

## 2. Create the database tables (5 minutes)

The repository folder `supabase/migrations/` holds four SQL files. Run them **in this order**:

1. `202610070001_private_learning_records.sql`
2. `202610070002_sync_and_deletion.sql`
3. `202612040001_snapshot_retention.sql`
4. `202612040002_schedule_snapshot_retention.sql`

For each file:
1. In Supabase, open **SQL Editor** → **New query**.
2. In VS Code, open the file, select all (Ctrl+A), copy, and paste it into the editor.
3. Click **Run**. It should say "Success. No rows returned."

If a file shows an error, stop and send me the error message. It contains no secrets.

Then open **Database** → **Extensions** and check that **pg_cron** is enabled. The fourth file turns it on; it deletes saved code copies after 90 days.

## 3. Switch on sign-in (5 minutes)

1. **Authentication** → **Sign In / Providers**:
   - Turn on **Allow anonymous sign-ins**. Learners get an account without typing anything.
   - Make sure **Email** is enabled, so learners can later add an email to keep their progress.
2. **Authentication** → **URL Configuration**:
   - **Site URL:** `https://beginner-coding-website.vercel.app`
   - **Redirect URLs**, add:
     - `https://beginner-coding-website.vercel.app/**`
     - `https://beginner-coding-website-*-savannah15.vercel.app/**` (preview links)
     - `http://localhost:3200/**` (local testing)

## 4. Give the keys to Vercel (5 minutes)

1. In Supabase, open **Project Settings** → **API Keys**. You will need three values:
   - **Project URL**, which looks like `https://abcd1234.supabase.co`. It may be on the **Data API** page.
   - **Publishable key**, which starts with `sb_publishable_`.
   - **Secret key**, which starts with `sb_secret_`. Click to reveal; **this one is private**.
2. In Vercel, open the `beginner-coding-website` project → **Settings** → **Environment Variables**. Add:

| Name | Value | Environments |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | the Project URL | Production, Preview |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the publishable key | Production, Preview |
| `SUPABASE_SECRET_KEY` | the secret key | Production, Preview; tick **Sensitive** |

3. **Don't redeploy yet.** The new settings take effect on the next deployment, and that should happen only after the checks below pass on a preview link.

## 5. Let me test it before it goes live

1. In the project folder, create a file named `.env.local`. Git ignores it, so it is never uploaded. Put two lines in it:

   ```
   NEXT_PUBLIC_SUPABASE_URL=the Project URL
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=the publishable key
   ```

   Don't put the secret key in this file.
2. Tell me "Supabase is ready". I will then:
   - check that the tables, security rules and the 90-day clean-up job exist;
   - test, with two separate test accounts, that neither can read or change the other's records;
   - test guest learning, cloud saving, reload, export and deletion on a preview link, before anything changes on the public site.
3. **Your part of the test:** on the preview link, add **your own email** to a test account, then click the link in the email you receive. This checks that "keep my progress" works with a real inbox. I'll tell you when.

## 6. Afterwards

- Supabase pauses free projects after a week without use. Once real learners use the site this won't happen, but check the dashboard now and then.
- Update the [privacy notice draft](privacy-notice-draft.md), Version B, with the region (Sydney) and the provider retention periods. It must be reviewed before public launch.
