<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- AI calls live in `src/lib/analysis.server.ts` and are reached only through auth-protected server functions in `src/lib/analysis.functions.ts`. Why: keeps the gateway key and prompts off the browser.
- The model only sees sources retrieved from the `regulations` table, and its output always passes through `sanitizeAnalysis`/`sanitizeSolutions` in `src/lib/analysis-core.ts` before it is stored. Why: citations that were not retrieved must never reach the user.
- `src/lib/analysis-core.ts` stays pure (no browser, server or Supabase imports). Why: it is shared by server, UI and tests.
- Pages read data through `queryOptions` in `src/lib/queries.ts` with the browser client under `_authenticated/` (client-only, RLS as the user). Why: one place for query keys and row mapping.
- An analysis result is stored as a snapshot in `analyses.result` (including the sources it cited); `conflicts` rows are created from it and carry open/resolved state. Why: reports must show what the AI was given at the time.
- Seeded regulation rows are paraphrased summaries with `verification_status = 'unverified'`; never seed a row as verified. Why: nothing in the starter library has been checked against the official text.
- PDF reports are built in the browser by `src/lib/report-pdf.ts` with a dynamic `jspdf` import. Why: jsPDF is browser-only.
- The app is dark-only: colors are tokens in `src/styles.css` `:root`; there is no `.dark` block.
