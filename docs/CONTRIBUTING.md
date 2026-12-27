# Contributing

Install Node.js 22 or newer, run `npm ci`, and start `npm run dev`. Preserve the static export and the QR type registry. Keep payload parsing and serialization independent from the UI. Add English and Vietnamese copy together.

Run lint, type checking, unit tests and the production build before submitting changes. Run Playwright after building. Include the smallest regression test that reproduces a QR, export, storage or layout fix. Use non-sensitive sample payloads in tests.
