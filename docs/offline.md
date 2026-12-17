# Offline use

The built app is a PWA: it can be installed to a home screen or desktop and works without a connection. The footer's **Use offline** section tells people how to install it and shows the version saved on their device.

| File | Role |
| --- | --- |
| `public/manifest.webmanifest` | Name, colours and icons for the installed app |
| `public/icon-*.png`, `public/apple-touch-icon.png` | Icons, drawn by `node scripts/build-icons.mjs` |
| `src/sw.js` | Service worker template: caches every file, serves cache first |
| `vite.config.js` (`offline` plugin) | After a build, writes `dist/sw.js` with the file list and version filled in |
| `src/components/Footer.jsx` | Registers the worker, shows the version, holds the install instructions |

## Versions and updates

The version is the last commit's date plus a hash of the built files and the worker template, for example `2026.12.12-0b4c53e`. Any change to the output gives a new version. When an installed copy next opens online, the browser fetches the new `sw.js`, downloads every file into a new cache and deletes the old one; the open page then reloads itself onto the new files. Progress is in local storage and is not touched.

The worker is only registered in production builds. To try offline use locally, run `npm run build && npm run preview`, open the page once, then stop the server and reload.
