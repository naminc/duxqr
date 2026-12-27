# Deploy DuxQR to Vercel

Import `naminc/duxqr` into Vercel and select `main` as the production branch. In the project build settings, use the **Other** framework preset and Node.js **22.x**. Set the install command to `npm ci`, the build command to `npm run build` and the output directory to `out`. The build exports HTML, Next.js navigation payloads and offline assets together.

Vercel uses `vercel.json` for response headers. Add the following configuration at the repository root when setting up the deployment. Keep the output path and trailing slashes aligned with the static export.

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": null,
  "installCommand": "npm ci",
  "buildCommand": "npm run build",
  "outputDirectory": "out",
  "trailingSlash": true,
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
        },
        {
          "key": "Permissions-Policy",
          "value": "camera=(self), microphone=(), geolocation=()"
        },
        {
          "key": "Referrer-Policy",
          "value": "no-referrer"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        }
      ]
    },
    {
      "source": "/sw.js",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "no-cache"
        }
      ]
    },
    {
      "source": "/_next/static/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

In **Settings → Domains**, add `qr.stackdux.com` and follow Vercel's DNS instructions. Verify the domain and HTTPS before publishing the link. Update the origin in `src/config/site.ts` before building if you use a different primary domain.

Use `npm run build` followed by `npm run preview` to check the static export locally. On a Vercel preview, check that both locales work, `/sw.js` returns JavaScript with `Cache-Control: no-cache`, and you can navigate between cached pages offline after an online visit. Test camera permission on the HTTPS deployment and verify that `/sitemap.xml` lists the intended production URLs.

See the [Vercel build settings](https://vercel.com/docs/builds/configure-a-build), [Vercel project configuration](https://vercel.com/docs/project-configuration/vercel-json) and [Next.js static export guide](https://nextjs.org/docs/app/guides/static-exports).
