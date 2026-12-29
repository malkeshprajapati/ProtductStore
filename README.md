# Product Store

A demo store with an admin panel. Everything is stored in Firebase; the starting catalogue
comes from [DummyJSON](https://dummyjson.com).

**Stack:** React 19, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS, Firebase, Vitest.

## Getting started

Requires Node 22.22.2 or later.

```sh
npm install
npm run dev:local  # http://localhost:3000, with a Firebase on this computer
```

`dev:local` needs Java 25 or later. It starts afresh each time, with two test accounts
(`owner@example.com` for `/admin` and `shopper@example.com` for the store, password `testing123`),
and cannot reach the real project. `npm run dev` uses the real one, set in `src/lib/env.ts`.

The API defaults to `https://dummyjson.com`. To use another, copy `.env.example` to `.env` and set
`VITE_API_BASE_URL`.

| Command             | Purpose                                |
| ------------------- | -------------------------------------- |
| `npm run dev`       | Development server, real Firebase      |
| `npm run dev:local` | Development server, local Firebase     |
| `npm run build`     | Type-check and build into `build/`     |
| `npm run preview`   | Serve the production build             |
| `npm test`          | Run the tests                          |
| `npm run test:rules` | Test the security rules (Java 25)     |
| `npm run lint`      | Lint                                   |
| `npm run typecheck` | Type-check only                        |

## Admin panel

Open `/admin` to manage products, stock, categories, the home page, branding, pages, countries,
translations, orders, returns, coupons, customers and reviews, and to see sales.

**Branding** sets the store's name, logos, icon, colours, font, corners, header and footer style, login
picture, tagline, link preview, contact details and footer links. Ready-made themes set the colours and
style together. `features/site/look.ts` lists the choices; fonts are part of the website, and a browser
downloads only the one in use. **Pages** holds the owner's own pages, such as About or Returns, shown at `/pages/<name>` and linked from the
footer. They are written as text with a few marks (`## heading`, `- item`, `**bold**`,
`[link](https://…)`), which `features/site/RichText.tsx` lays out without ever using HTML. The outlines
offered for new pages are only a start: have the privacy and terms pages checked by someone who knows
the law where you sell.

**Home page** arranges the sections of the home page. The main banner, category tiles and deals are
always there and can be moved or hidden. Sliding banners, product rows, promo tiles and "why shop with
us" can be added, up to 15 sections in all, each with optional first and last days and its own Arabic
and Hindi texts. They are kept in `settings/home` with their pictures, which are shrunk and may take up
about 700 KB together. `features/home/model.ts` describes them.

The owner's own name, phone and password are under their name at the top of the panel.

**Data** exports a copy, imports a catalogue and goes back to the original one. The first save sets up
an empty store from the demo catalogue.

## Two websites

One branch can be deployed twice, as a store and as an admin panel. Set these environment variables
where the site is built, then deploy again, because they are read during the build:

| Variable         | Store website | Admin website                                    |
| ---------------- | ------------- | ------------------------------------------------ |
| `VITE_SITE`      | `store`       | `admin`                                          |
| `VITE_STORE_URL` |               | The store's address, for the **View store** link |

Without `VITE_SITE` a website has both, with the panel at `/admin`. This only arranges the pages;
`firestore.rules` is what keeps everyone but the owner out.

## Demo login

A **Try the demo** button on both login pages opens the owner's account without a password. Whoever
uses it **is the owner**: their changes are live for everyone, they see real orders, and someone
technical could change the account's password. Turn it on only for a store that is itself a demo.

`netlify/functions/demo-login.ts` does the logging in, with these environment variables:

| Variable          | Value                                      |
| ----------------- | ------------------------------------------ |
| `VITE_DEMO_LOGIN` | `true` shows the button                    |
| `DEMO_EMAIL`      | The account's email                        |
| `DEMO_PASSWORD`   | **Secret.** Its password, kept by the host |

Never give `DEMO_PASSWORD` a name starting with `VITE_`, which would publish it. Remove it to turn the
login off. It does not run with `npm run dev`; `npm run dev:local` has test accounts instead.

## Link previews and home screen

WhatsApp, Facebook and others do not run the app, so on Netlify `netlify/edge-functions/share.ts` puts
the store's name, text and picture into the page for them. `netlify/functions/brand.ts` serves the
manifest, icon and shared picture. Both read the public branding, at most once in five minutes, and do
nothing on the admin website. They do not run with `npm run dev`.

## Data

Everything is in Firestore; `features/store/documents.ts` lists the collections. Pages do not deal
with them: they read one `StoreData`, holding what the signed-in person may see, and save by giving
`updateStore` a function that changes it. `features/store/db.ts` writes just the documents that
differ, in one transaction, and applies the change again if someone else got in first.

Each browser keeps a copy of the public catalogue and asks only for what is newer, which is why
every document has an `updatedAt` and deleted products leave a marker behind. An open page looks for
changes every five minutes and when it is returned to.

Carts, wishlists, country and language are kept in the browser and copied to the account (`lib/synced.ts`), so they
work offline and follow people between devices.

## Accounts and roles

`src/lib/firebase.ts` holds every call to Firebase, and `firestore.rules` decides who may do what:

- `users/{account id}`: name, email and phone, kept by the person themselves.
- `staff/{account id}`: the one owner. No app can write here, only the Firebase console.

The store (`/login`) and the admin panel (`/admin/login`) have separate logins. The owner's account
works in both, shoppers' accounts only in the store. Both can be signed in at once in one browser;
links between the two load the page afresh.

Browsing, the cart and the wishlist need no account; checkout, orders and the profile do. What a guest
put in the cart joins their account when they log in. Guests cannot look up coupons.

The rules also cover orders. A shopper can only place an order for themselves, take from stock what
that order contains, cancel it before it is packed and ask to return it. **They cannot check its
prices**, or that stock was taken at all, so someone going around the app could place a wrong order.
Before selling for real, move placing orders to a Cloud Function, which needs the Blaze plan.

To set or change the owner, use the Firebase console: create `staff/{account id}` with the
text fields `email`, `name` and `role` (`owner`).

## Countries and languages

Catalogue prices are in US dollars before tax. `features/region` converts them for the shopper's
country, adds tax where prices include it, and rounds; a product can also have its own price in a
country. Exchange rates, tax and delivery are set by hand under **Countries**.

The store is in English, Arabic (right to left) and Hindi. Its own text is in
`features/region/messages.ts`; the catalogue's is translated in the admin panel.

## Orders

The checkout is a **simulation**: it takes no payment, asks for no card details and sends no email.
`features/orders/changes.ts` holds every rule for changing an order. Placing one checks stock,
prices and the coupon again and takes the stock in a single step.

## Activity log

`features/store/activity.ts` writes the log by comparing the store before and after each admin save,
so pages have nothing to do. When you add something to `StoreData`, describe its changes there.

## Structure

```
src/
  app/          Providers, routes, global styles and design tokens
  components/   Shared UI and the page layout
  features/     One folder per domain: admin, auth, orders, products, profile, region, site,
                store, wishlist
  lib/          Firebase, API client, session, environment, formatting
  test/         Test setup and helpers
```

- **Server data** lives in TanStack Query. Components never call `fetch` directly.
- **Filters** live in the URL, so views can be shared and the back button works.
- **The session** in `lib/session.ts` mirrors who Firebase says is signed in.
- **Colours and fonts** are defined once, in `src/app/styles.css`. The owner's colours replace them
  in the store, but not in the admin panel.
