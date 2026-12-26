<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Lint Rule

- Do not run `npx tsc --noEmit`, `npm run lint`, or `npm run build` after intermediate edits.
- Run `npm run lint` **only when committing** changes.
- Run `npm run build` **only before pushing or deploying** (it already runs TypeScript checking, so `npx tsc --noEmit` is unnecessary alongside it).
- Whenever pushing changes (`push` / `git push`), always include a concise PR title in the response after the push completes.

## Security Checklist (Always Verify)

1. Escape user input; never pass unescaped data into `dangerouslySetInnerHTML`.
2. Prevent IDOR: verify ownership/published status server-side on all ID/slug routes.
3. Enforce server-side `getStudioAuth()` admin checks (fail closed) on all admin/studio routes and APIs.
4. Keep secrets server-only; never expose private keys with `NEXT_PUBLIC_`.
5. Guard against prompt injection if any AI/LLM actions are added.
6. Prevent mass assignment: whitelist accepted fields on creates/updates.
7. Never trust client-supplied prices, totals, or payment state.
8. Verify webhook signatures if payment webhooks are added.
9. Enforce coupon/discount usage and stacking limits server-side if added.
10. Reject negative or zero prices, quantities, and dimensions on the server.
11. Enforce rate limiting / lockout on auth, OTP, or password endpoints.
12. Prevent SQL/NoSQL injection: validate input types (`typeof === "string"`) and use parameterized queries.
13. Never commit `.env*.local` or secrets to git.
14. Validate file uploads server-side (extension, size, magic bytes via `sharp`) and never serve uploads as executables.
