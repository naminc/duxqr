# DuxQR workspace

Use Node.js 22 and npm. Keep the app static and preserve client-side processing. Do not send QR payloads, files or camera frames to network services, including telemetry. Avoid storing sensitive data unless the user explicitly requests a save.

Keep English and Vietnamese routes functional. Register QR types in src/core/registry.ts and reuse the encoder, renderer and decoder across features. Browser-specific features need a fallback or a clear status. Run npm run lint, npm run typecheck, npm test, npm run build and npm run test:e2e before release.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
