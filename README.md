# DuxQR

[![Version](docs/badges/version.svg)](package.json)
[![Validate](https://github.com/naminc/duxqr/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/naminc/duxqr/actions/workflows/ci.yml)
[![Node.js ≥22](docs/badges/node.svg)](package.json)
[![TypeScript strict](docs/badges/typescript.svg)](tsconfig.json)
[![Website built with Next.js 16](docs/badges/website.svg)](https://qr.stackdux.com)

**Create. Customize. Scan.**

DuxQR is StackDux's browser-based studio for creating, customizing, scanning and exporting static QR codes. It supports English and Vietnamese.

```sh
npm ci
npm run dev
```

Use Node.js 22 or newer. The development server prints its localhost address.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

Set the environment variable `DUXQR_CROSS_BROWSER=1` to include Firefox and WebKit in the end-to-end suite. Install those Playwright browsers first.

The production build is in `out/`. The static preview runs at http://127.0.0.1:4173 and applies the deployment security headers.

## Workflows

- Use Studio for URL, text, Wi-Fi, email, phone, SMS, vCard, location, calendar, WhatsApp, Telegram, social and app download codes.
- Customize modules, finder patterns, gradients, logos and frames. Review the independent decoding result before exporting.
- Download PNG, JPEG, WebP, SVG, PDF or VCF for contact cards. Print PDFs support A4, A5, US Letter, custom dimensions, margins, repeated labels and cut guides.
- Scan camera frames or raster images. Use the validator to compare a decoded result with your expected content.
- Import batch content with CSV columns `content` and optional `filename`, or use the table or multiline editor. Batch accepts URLs and plain text. Export PNG or SVG files in a ZIP, or arrange selected codes into a print PDF.
- Save designs locally or download a versioned `.duxqr` file. You choose whether to embed the uploaded logo.

## Browser behavior

Camera, clipboard, sharing and installation depend on the browser and secure context. The scanner uses native detection when it is available, with a single-result jsQR fallback. Image input is limited to supported raster formats. Memory budgets vary with the browser. Browser storage can be cleared by the user or evicted by the browser.

The app can open and use cached features offline after the service worker finishes installing. A browser can remove its caches. Static QR destinations may need an internet connection. Automated decoding is one check. Test a real print at the chosen size, distance and lighting before distributing it.

SVG modules and PDF modules use vector geometry. Uploaded logos are raster images. PDF gradients are sampled per module. PDF captions embed local fonts for Vietnamese text, with a sans-serif fallback for non-Latin-1 serif captions. Characters outside the embedded font can be replaced by a question mark in PDF captions.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Deploy to Vercel](docs/DEPLOYMENT.md)
- [Security](docs/SECURITY.md)
- [Contributing](docs/CONTRIBUTING.md)
- [Third-party licenses](docs/THIRD_PARTY_LICENSES.md)
- [Changelog](docs/CHANGELOG.md)

Released under the [MIT License](LICENSE).

Built by [naminc](https://naminc.dev).
