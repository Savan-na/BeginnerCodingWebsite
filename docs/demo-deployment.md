# Portfolio demo deployment check

Authority: [portfolio-demo decision](decisions/0005-portfolio-demo-scope.md) and the [product specification](../Product_Specification_v1.0.md). This is a Vercel preview from the private repository, not a public V0.1 sign-off.

1. Confirm the Vercel project and import `Savan-na/BeginnerCodingWebsite` from the private GitHub repository. Use the reviewed release branch or its merged commit, Node 24, `npm ci` and `npm run build`. Leave all `NEXT_PUBLIC_SUPABASE_*` and `SUPABASE_SECRET_KEY` variables unset for the guest-only preview.
2. Open the preview URL in a fresh browser profile. Start Quick Practice without registration; complete a short task, then open a workspace. Verify visible structure, authored help, source preservation, real Python output, infinite-loop Stop and a clean following Run. Reload to check local continuity and save status. Export and delete data, then confirm the old record does not return.
3. Run the automated production smoke against the preview URL: set `SMOKE_BASE_URL` to that exact HTTPS preview URL and run `npm run test:smoke -- --project=chromium`. Check Monaco, parser/Tree-sitter Wasm, Pyodide worker, Run, Stop and trace. Record the URL, commit, browser and result in [release readiness](release-readiness.md). Repeat in other target browsers if the portfolio will claim their support.
4. Inspect the preview for broken assets, runtime errors, misleading account/cloud copy and accessibility of the main keyboard path. Keep the deployment scoped as a demo until the public V0.1 gates are complete.

Do not paste deployment credentials or private keys into the repository or chat. The owner still needs to confirm the Vercel project/access before step 1 can be executed.
