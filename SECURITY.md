# Security

DuxQR processes QR payloads, scans and image files locally. The production CSP restricts requests to the app origin and disallows embedded objects and framing. Next.js hydration uses inline script, and the design uses inline styles. The service worker caches a fixed build asset list and ignores query strings and non-GET requests.

Camera access is requested through a user action. Tracks are stopped when scanning finishes, the user switches modes, or the page exits. Follow decoded links only after reviewing the destination shown by the scanner. URL checks reject credentials and dangerous schemes and flag several common reasons to review a destination.

Project imports use strict versioned schemas. SVG logo uploads are allowlisted, parsed and rasterized before use. Logo data in portable projects is constrained to PNG data URLs. Image inputs and canvases have size limits. ZIP filenames are normalized and de-duplicated.

DuxQR does not send analytics or payloads to servers. Saved projects may contain readable sensitive data. They live in browser storage until cleared or evicted. Sensitive project saves require explicit consent. Exported files may also contain private data, and their handling is controlled by the user. No QR payload is placed in navigation URLs.

Use the repository's private vulnerability reporting feature if enabled, or contact the maintainer privately. Include reproducible behavior with sample content that can be shared safely.
