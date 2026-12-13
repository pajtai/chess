# Deployment

`.github/workflows/deploy.yml` tests, builds and publishes the app to GitHub Pages on every push to `main`. It can also be run by hand from the Actions tab.

One-time setup: in the repository, set **Settings → Pages → Source** to **GitHub Actions**.

The `/chess/` path comes from the repository name. The build uses relative asset URLs (`base: './'` in `vite.config.js`), so it works at any path without changes.

Progress lives in each browser's local storage per origin, so the deployed site and `localhost` keep separate progress.
