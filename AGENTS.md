<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep accounts optional on public library routes; the existing external auth store owns the single identity-change subscriber and is initialised from the root so account state and saved work stay consistent.
- Store editable account names in owner-only `public.profiles`, created by an Auth lifecycle trigger; profile fields must never convey permissions.
- Use the generated Lovable broker wrapper for social sign-in and keep recovery at a public `/reset-password` page so returning email links can update passwords.
- Site-funded AI uses `@lovable.dev/ai-gateway` server-side; the internal Messages adapter preserves native payloads and product model IDs. Only explicit visitor-owned keys use direct Anthropic transport, so the saved site Anthropic credential is never a fallback.
