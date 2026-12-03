# Flow Field Portfolio

A frontend-only React and TypeScript portfolio with an animated canvas background. The production build is a static site and does not require a backend or cloud credentials.

## Development

Use Node.js 20.19+ or 22.12+ and npm, then run from the repository root:

```sh
npm install
npm run dev
```

Vite prints the local development URL. Run `npm run build` to generate `frontend/dist`, and `npm run preview` to preview the production build.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and publishes the site on pushes to `master` or when run manually. In the GitHub repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. A repository named `prith82003.github.io` publishes at the account's root GitHub Pages URL; other repository names use a subpath unless a custom domain is configured.

The résumé download uses `frontend/static/resume.pdf`. Field settings can be enabled by setting `SHOW_FIELD_SETTINGS` to `true` in `frontend/pages/Home.tsx`.
