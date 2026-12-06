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
   - **Region:** **Oceania (Sydney)**, the specific Sydney region. Do not choose Auto or the general Asia-Pacific region.
   - **Plan:** Free.
3. Wait until the project says it is ready (1–2 minutes).

## 2. Create the database tables (5 minutes)

The repository folder `supabase/migrations/` holds six SQL files. Run them **in this order**:

1. `202610070001_private_learning_records.sql`
2. `202610070002_sync_and_deletion.sql`
3. `202612040001_snapshot_retention.sql`
4. `202612040002_schedule_snapshot_retention.sql`
5. `202612060001_quick_practice_v2.sql` (lets the new Quick Practice records save; decision 0013)
6. `202612060002_quick_practice_v3.sql` (accepts the twelve-scene Quick Practice records; decision 0017)

For each file:
1. In Supabase, open **SQL Editor** → **New query**.
2. In VS Code, open the file, select all (Ctrl+A), copy, and paste it into the editor.
3. Click **Run**. The first three files should say "Success. No rows returned." The fourth returns one `schedule` row with a job ID.

If a file shows an error, stop and send me the error message. It contains no secrets.

Then open **Database** → **Extensions** and check that **pg_cron** is enabled. The fourth file turns it on; it deletes saved code copies after 90 days.

## 3. Switch on sign-in (5 minutes)

1. **Authentication** → **Sign In / Providers**:
   - Turn on **Allow anonymous sign-ins**. Learners get an account without typing anything.
   - Turn on **Allow manual linking**. Supabase requires it to convert an anonymous learner to an email account.
   - Make sure **Email** is enabled, so learners can later add an email to keep their progress.
   - The default confirmation-link email is sufficient. Do not set up custom SMTP or an email hook just to edit its template.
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
| `SUPABASE_SECRET_KEY` | the secret key | Production, Preview; choose **Secret** |

3. **Don't redeploy Production yet.** New settings take effect only on a new deployment. After the database and local checks pass, redeploy a **Preview** deployment for the hosted checks.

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
3. **Your part of the test:** on the preview link, add **your own email** to a test account, then open the confirmation link from the email in the same browser. It returns to the preview's `/data` page. This checks that "keep my progress" works with a real inbox. I'll tell you when. Never send the link or a verification code to me.

## 6. Afterwards

- Supabase pauses free projects after a week without use. Once real learners use the site this won't happen, but check the dashboard now and then.
- Update the [privacy notice draft](privacy-notice-draft.md), Version B, with the region (Sydney) and the provider retention periods. It must be reviewed before public launch.
