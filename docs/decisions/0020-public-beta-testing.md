# 0020 · Public beta testing, not V0.1 completion

**Date:** 7 December 2026  
**Owner direction:** Open the current site for people to use on their own computers and send feedback. Continue improving it; do not call the project complete.

## Decision

The production Vercel domain, `https://beginner-coding-website.vercel.app/`, is the public testing URL. Visitors can start Quick Practice without an account and can use the existing Feedback link to the owner's Google Form. This is a **public beta**. It does not mean the Section 25 V0.1 acceptance gates are complete. The [root specification](../../Product_Specification_v1.0.md) and approved learner-behaviour decisions still apply.

The homepage's unfinished-work list and the [open-items register](../open-items.md) must describe the current deployed state accurately: guest cloud saving has a deployed-browser pass, while account linking, cross-device recovery, two-account isolation, deletion/retention, ordinary-device speed, the full screen-reader pass, the novice trial and the privacy/legal review remain open.

## Release evidence and limits

- The owner reported that the v2, v3 and v4 Quick Practice migrations returned `Success. No rows returned` in the website's Supabase project. This is an owner report of SQL execution, not an independent RLS or retention audit.
- The 7 December local release candidate passed typecheck, lint, content validation, 1,747 unit tests, production build and 413 Chromium browser tests. The public production site passed Run/Stop/replay and the new Quick Practice/cloud-save smoke in Chromium, Chrome, Edge, Firefox and WebKit without a Vercel protection bypass in one run. Later rapid anonymous registrations from the same test IP received Supabase Auth HTTP 429, so the site honestly retained progress on the device. Group testing on one shared network needs rate-limit verification; one passing smoke is not a capacity claim.
- An unauthenticated HTTP request to `/` and `/session?new=1` returned 200. The Feedback form returned 200. These checks establish reachability; they do not replace a human review of the form's sharing settings or the site on ordinary devices.
- The privacy notice remains a [draft](../privacy-notice-draft.md). The specification requires privacy review for public launch. Technical public access and a limited beta invitation do not waive that gate. The owner should complete the [review packet](../privacy-review-packet.md) before broad promotion or a full V0.1 sign-off.

## Sharing

Send testers the production URL with a short request to try Quick Practice and the staged lessons, then use the Feedback link. Describe the site as a beta and ask them not to include personal information or private code in the form. Keep the direct Google Form URL available if someone cannot reach the footer.
