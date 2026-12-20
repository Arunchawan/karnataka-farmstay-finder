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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Farm stays, bookings, profiles and roles live in Lovable Cloud tables; the browser reads and writes them with the generated client under row-level security. Why: access rules stay in one place, the database.
- Host access is the `host` role in `user_roles`, checked with `has_role`; never a client-side flag. Why: prevents self-promotion.
- Rules the app enforces (booking validation, stay filtering) are pure functions in `src/lib/` with tests in `src/test/`. Why: they can be tested without a browser.
- AI calls go through `@lovable.dev/ai-gateway` in `src/lib/*.server.ts`, called from a server function; the model may only pick stays from the database list. Why: keeps the key server-side and recommendations real.
- Stay photos are bundled assets mapped by slug in `src/lib/stay-images.ts`. Why: the sample stays have no uploaded photos.
