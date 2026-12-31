# Rahul Negi Photography

Wedding photography website for Rahul Negi, Almora, in English (`/`) and Hindi (`/hi`), with an admin page at `/admin/`.

It runs on Cloudflare: a Worker renders the pages, D1 holds the text and enquiries, and KV holds the uploaded photos.

## Put it online

1. Create a free account at <https://dash.cloudflare.com>.
2. Go to **Workers & Pages**, create an application, and import this GitHub repository. Keep the deploy command `npx wrangler deploy`. The first deploy creates the database and photo store.
3. In the Worker's **Settings > Variables and Secrets**, add a **Secret** named `ADMIN_PASSWORD` with a long password.
4. Open the `workers.dev` address and sign in at `/admin/`.

Changing `ADMIN_PASSWORD` signs out every device. A domain can be added later under **Settings > Domains & Routes**.

## Run it locally

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

`npm test` runs the unit tests and `npm run check` checks types.

Add `?check` to the home page address to see why 3D is on or off on a device.

## Where things are

| Path | What |
| --- | --- |
| `src/aipan.ts` | The Aipan drawings: chowki frame, vasudhara lines, lotus, Himalayan ridge |
| `src/pages.tsx`, `public/site.css` | Public pages and their look |
| `public/motion.js`, `public/boot.js` | Animations and photo skeletons, using [GSAP](https://gsap.com) from `public/vendor` (`npm run vendor` refreshes it) |
| Design rules | 8px spacing grid and four font sizes, set at the top of `public/site.css` |
| `client/scene.js` | 3D marigolds and mountains, using [three.js](https://threejs.org). Run `npm run vendor` after changing it |
| `src/strings.ts` | All fixed text, English and Hindi |
| `src/admin-api.ts`, `public/admin/` | Admin page |
| `src/db.ts` | Tables and first content |
| `src/samples.ts`, `public/samples/` | Sample photos from Pexels, hidden once a ceremony has real ones |

Fonts are Yatra One and Mukta, under the SIL Open Font License (`public/fonts`).
