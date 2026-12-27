# Cloudflare Pages deployment

Set the build command to `npm run build`, the output directory to `out` and the Node version to 22 or later. Use the Next.js Static HTML Export preset if available. There is no runtime Next.js process. Pages reads the generated `_headers` file for the CSP, permission policy and immutable asset cache settings.

For a direct upload from an authenticated Cloudflare CLI, run `npx wrangler pages deploy out --project-name duxqr`. The Pages project needs to exist in your Cloudflare account. Use the Pages custom domains panel to register `qr.stackdux.com` and complete its DNS and HTTPS checks. Wait for the domain and certificate to become active.

The configured production origins for canonicals, hreflang, robots, sitemap and social sharing are set in `src/config/site.ts`. For an alternate primary domain, change that value before rebuilding.

Run `npm run preview` to exercise the same static layout and headers on localhost. Check English and Vietnamese URLs, the manifest, cached offline navigation, the permissions error workflow and camera permission on HTTPS. Service worker cache versions are derived from the exported assets. Published static files and the service worker should be uploaded together.

Relevant references are the [Cloudflare Pages static Next.js deployment guide](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/) and [Next.js static export guide](https://nextjs.org/docs/app/guides/static-exports).
