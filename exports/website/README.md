# Friz Telemetry website

A static site with three pages, for the store listings:

| Page | File | Use it for |
| --- | --- | --- |
| Home | `index.html` | Marketing URL (optional) |
| Support | `support/index.html` | App Store Support URL |
| Privacy policy | `privacy/index.html` | App Store Privacy Policy URL and Google Play privacy policy |

No build step, no external fonts or scripts. The privacy page makes no third-party requests.
The support and privacy pages list the contact email; change it there if it ever changes.

## Hosting on Cloudflare Pages

Upload only the site files: `index.html`, `styles.css`, `icon.png`, `apple-touch-icon.png`, and the `support/` and `privacy/` folders. Leave out this README and `.nojekyll`, or they become public too.

### In the dashboard

1. Go to **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
2. Name the project (for example `friz-telemetry`) and drop in the site files.
3. Open the project's **Custom domains** tab and add a subdomain such as `friz.yourdomain.com`. If the domain's DNS is on Cloudflare, the record and HTTPS certificate are set up for you.

To update the site later, open the project and create a new deployment with the changed files.

### From the terminal

Wrangler uploads a whole folder, so copy the site files to a clean folder first:

```bash
rsync -a --exclude README.md --exclude .nojekyll exports/website/ /tmp/friz-site/ && npx wrangler pages deploy /tmp/friz-site --project-name friz-telemetry
```

The first run opens a browser to log in to Cloudflare. Add the custom domain in the dashboard as above.

## Store fields

- Support URL: `https://friz.yourdomain.com/support/`
- Privacy Policy URL: `https://friz.yourdomain.com/privacy/`
- Marketing URL: `https://friz.yourdomain.com/`, or leave it blank

Cloudflare serves each folder's `index.html` at the folder's address. Open each URL in a browser before submitting: reviewers check that they load.

## Keep it in step with the app

The privacy page says the app has no analytics, crash reporting or ads, and only stores the chosen dashboard layout on the phone. If you add an SDK that collects data (analytics, crash reporting, ads, accounts), update this page and the App Store "App Privacy" answers and the Play "Data safety" form at the same time.
