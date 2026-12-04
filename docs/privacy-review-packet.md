# Privacy review packet for public V0.1

This is an engineering inventory for the product owner's Australian privacy/legal reviewer. It is not a public privacy notice or a conclusion about legal compliance. The [product specification](../Product_Specification_v1.0.md), Section 16, controls the product defaults. Verify this inventory against the deployed configuration before drafting the public notice.

| Area | Implemented behaviour to verify |
|---|---|
| Identity | A visitor can start without registration. When configured and online, Supabase anonymous Auth is used; email linking is optional. No name, gender or precise location field is requested by the product. |
| Learning records | First-party sessions, attempts, authored-task responses, assistance events, bounded execution summaries, selected code snapshots and derived skill evidence. No key-by-key history or LLM code transfer. |
| On-device continuity | Current work and a bounded sync queue use browser storage. Local work remains on that device until the learner deletes it, browser storage is cleared or the browser removes it. |
| Cloud access | Learner tables use ownership grants and RLS. The browser has a publishable key; an Auth administration key is used only in the server account-deletion route. Two-user hosted verification is pending. |
| Retention | Cloud code snapshots are scheduled for deletion after 90 days by `pg_cron`; verify the migration, job and run history in the hosted project. Derived evidence remains while the account exists, subject to learning-data or account deletion. Confirm provider backup and operational-log retention separately. |
| Learner controls | JSON export, learning-data deletion and linked-account deletion are available. Cloud deletion can remain pending while offline or after a remote failure; the interface does not claim complete deletion then. Verify the full hosted path and the provider's backup behaviour. |
| Providers and location | Confirm the actual Vercel and Supabase projects, selected regions, data transfer and subprocessors. These are deployment facts, not repository facts. |

Before public release, supply the operator's identity and contact route, confirm whether children will use the service, check the collection notice and full policy, access/correction/complaint route, overseas disclosures, provider logs/backups, and deletion procedure. The reviewer should decide the applicable obligations and approve final language. The [OAIC APP guidance](https://www.oaic.gov.au/privacy/australian-privacy-principles/read-the-australian-privacy-principles) and [privacy-policy guide](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/more-guidance/guide-to-developing-an-app-privacy-policy) are starting references.
