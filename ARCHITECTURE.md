# Architecture

English pages use root routes and Vietnamese pages use /vi/. Next.js emits HTML and browser assets at build time. User content stays in browser memory until explicitly saved or exported.

## Boundaries

- The type registry in `src/core/registry.ts` owns the route slug, localized form fields, examples and serializer. The studio and the type-specific pages share the same editor.
- The renderer in `src/core/design.ts` converts node-qrcode matrices into SVG geometry. Finder apertures and a quiet zone of at least four modules are represented in the geometry. Error correction is set to H when a logo is applied.
- Browser verification rasterizes the design and reads the pixels with jsQR. The result is compared to the serialized payload. Separate checks consider contrast, finder shape, logo coverage, symbol density and output size.
- Camera scanning can use the native BarcodeDetector API. The fallback uses jsQR on a canvas. Camera tracks belong to the scanner component and are released on mode changes, results and teardown.
- PNG, JPEG and WebP use canvas. PDF uses the shared QR vector geometry, with gradients sampled by module. It embeds raster logos and loads local PDF fonts when a caption needs them.
- Batch generation yields between small groups and paginates previews. ZIP packaging holds output in memory and checks the accumulated file size against a device-derived budget.
- Zustand stores editor history in memory. Local storage is only used for explicit project saves, favorites and theme.
- The service worker precaches the static build by a version derived from its assets. The offline cache contains published assets only.

## Payloads

Website and app URLs allow HTTP and HTTPS destinations. Website UTM parameters are optional. Wi-Fi uses escaped WIFI fields. Contact cards use vCard 3.0 with UTF-8 line folding. Calendar QR codes contain VEVENT fields with UTC times or date-only values. Other content uses email, telephone, SMS and geographic URI schemes, direct profile links or plain text. Calendar, Wi-Fi and contact opening behavior varies by scanner and operating system.

## Portable projects

A version 1 .duxqr file is a JSON object containing version, kind, values, design and export. The design carries frame settings. It may contain a data URL for an embedded PNG logo when the user includes it. Imports are schema-validated, with size and image-header checks. Future versions should migrate in importProject before parsing the current schema.

## Verification

The unit and integration suite checks the serializers, independent decoding across designs and error correction levels, portable project validation, filenames and PDF generation. Browser tests cover generation, round-trip scanning, exports, consent, batch, permissions, locale, mobile layout and offline use.

Camera and clipboard APIs depend on a secure context and permissions. Physical scan reliability varies by scanner, print size and surface.
