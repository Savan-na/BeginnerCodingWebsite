# Privacy notice: draft for review

**Status: draft, not published.** Written 6 December 2026 and updated 7 December for the product owner and their Australian privacy/legal reviewer. Optional Supabase guest cloud saving is now enabled on the public testing site; the earlier guest-only description below is historical. This is not legal advice or a conclusion that the service complies with the Privacy Act 1988 (Cth). Only the reviewer can approve the final wording.

It is based on the [privacy review packet](privacy-review-packet.md) and on what the deployed site does today. Text in **[square brackets]** is for the owner to fill in. Text in *italics* explains a choice and is not part of the notice.

- **Version A** records the earlier guest-only site, when cloud saving was off.
- **Version B** is the draft that needs review for the current public beta with optional Supabase saving.

---

## Version A: earlier guest-only site

### Who we are

Beginner Python (https://beginner-coding-website.vercel.app) is run by **Savannah Gong**. Contact: **savannah.gong@student.uq.edu.au**.

### What this site stores, and where

- **Your learning stays in your browser.** Answers, code, the results of your runs, the help you used and your progress are saved in your browser's own storage on this device. They are not sent to us.
- **We do not ask for your name, email, age or location,** and there is no account to create.
- **We do not record every key you press.** Your current code is kept, and a copy is saved when you run it or use help, but never as a keystroke history.
- **Your code is never sent to an AI service.** Python runs inside your own browser.

### What our hosting provider sees

The site is hosted by Vercel Inc. Like any website host, Vercel receives standard request information when your browser loads a page, such as your IP address, browser type and the page requested. It uses this to deliver the site and keep it secure. This information may be processed outside Australia, including in the United States. See [Vercel's privacy policy](https://vercel.com/legal/privacy-policy). *Confirm the project region and Vercel's log retention in the Vercel dashboard.*

We do not use analytics, advertising or tracking cookies, and the site loads no third-party scripts.

### Your choices

- **See your data:** "Your data" → "Export learning data" downloads everything this site has saved on this device as a file.
- **Delete your data:** "Your data" → "Delete learning data" removes it from this device. Clearing your browser's site data also removes it.
- Data on one device does not move to another device.

### Feedback form

The "Feedback" link at the bottom of each page opens a Google Form. It is optional, and the site sends nothing to it: only what you type into the form is sent, to Google, and Google's privacy policy applies. Please don't include personal details or your code. We use the answers only to improve the site. *Confirm with the reviewer how long form answers are kept.*

### Children

*Decide with the reviewer:* **[Is the site intended for people under 18? If yes, the reviewer should advise on extra requirements.]**

### Questions and complaints

Email **[email address]**. If you are not satisfied with our response, you can contact the Office of the Australian Information Commissioner (oaic.gov.au).

### Changes

We will update this notice if what the site stores changes. Last updated: **[date]**.

---

## Version B: additions when optional cloud saving is on

*Use Version A, then replace "What this site stores" and add the sections below. Every statement here must first be checked on the hosted Supabase project (see `docs/release-readiness.md`, Stage 4).*

### Optional cloud saving

- You can still learn without an account. If you choose to save to the cloud, your browser gets an anonymous account from our database provider, Supabase. You may later link an email address to keep your progress across devices.
- **What is saved to the cloud:** your practice sessions, problem attempts, your answers to short tasks, which help you used (Hint, Next Step), short summaries of your runs (output excerpts, error type, not full execution traces), copies of your code saved when you run, debug or use help, and the learning-progress records derived from them.
- **Who can see it:** only your own account can read or change your records. The database enforces this, and it was tested with two separate accounts. We do not sell or share your learning data.
- **Where:** Supabase stores it in **[region, e.g. Sydney (ap-southeast-2)]**. *Confirm the region, subprocessors and backups in the Supabase dashboard.*

### How long we keep it

- Saved copies of your code are deleted automatically after 90 days.
- Other learning records are kept while your account exists, until you delete them.
- Our providers keep backups and operational logs for a limited time. **[Insert the retention periods confirmed with Vercel and Supabase.]**

### Deleting your account and data

"Your data" → "Delete learning data" removes your learning records from this device and from the cloud. If you linked an email, you can also delete the account. If you are offline, the site tells you that cloud deletion is still pending; it does not claim it is finished. Provider backups expire on their normal schedule.

### Email

If you link an email address, we use it only to sign you in and to send account messages. **[Name the email sender if it is not Supabase's default.]**
