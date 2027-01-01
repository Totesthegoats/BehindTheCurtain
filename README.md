# Behind the Curtain

The site of Tíreóin McCabe (Toto), a Senior Cloud Architect in Galway, Ireland, who also builds energy and Bitcoin-mining control software for clients. It covers the day job, client work and side builds, a blog about both, and a small hardware shop.

The site is static HTML, CSS, and JavaScript with no build step, served by Cloudflare Pages. Decap CMS at `/admin` commits blog posts and work items as markdown to `main`.

## Pages

- **Home** (`index.html`): introduction, the three kinds of work, the featured case study, the latest three posts, a shop strip, and a contact form.
- **Work** (`work.html`): career timeline, teaching, education, and publications under `#day-job`, then cards from `content/work/` under `#client-work` and `#side-builds`.
- **Blog** (`blog.html`): posts from `content/blog/`, with category filter tabs.
- **Article** (`article.html`): one post or work item, at `article.html?c=blog&slug=<slug>` or `article.html?c=work&slug=<slug>`. Unknown slugs show a not-found state.
- **About** (`about.html`) and **Contact** (`contact.html`).
- **Shop** (`shop.html`, `products/*.html`), **How We Verify** (`verify.html`), **Shipping & Returns** (`shipping-returns.html`), and the post-checkout pages (`success.html`, `cancel.html`).

`_redirects` sends the old `projects.html`, `writings.html`, and `journal.html` URLs to `work.html` and `blog.html`.

## Content

Write posts and work items in the CMS at `/admin`, or commit markdown files to `main`. `content-loader.js` lists each folder through the GitHub contents API and fetches the files from `raw.githubusercontent.com`, so a new file appears without a deploy. GitHub's raw CDN can take a few minutes to serve a changed file.

### Blog posts

Name the file `content/blog/<yyyy-mm-dd>-<slug>.md`. The filename without `.md` is the slug in the URL.

```yaml
---
title: Planning tomorrow from day-ahead prices
date: 2026-12-01
category: client-work        # day-job | client-work | builds | notes
tags: [Energy, Python]
excerpt: One or two sentences for the card and the meta description.
readTime: 6 min read
featured: false              # spans two columns on blog.html
draft: false                 # optional
---

Markdown body.
```

### Work items

Name the file `content/work/<slug>.md`.

```yaml
---
title: Flexible-load controller
section: client-work         # client-work | side-builds
summary: One or two sentences for the card and the meta description.
technologies: [Python, Modbus]
status: active               # active | completed | archived
image: /images/uploads/photo.jpg   # optional
imageAlt: What the photo shows
links:                       # optional
  liveUrl: https://example.com
  githubUrl: https://github.com/Totesthegoats/example
highlights:
  - One line per highlight
featured: true               # the featured client-work item is the home page case study
post: 2026-12-01-planning-tomorrow   # optional slug of a related blog post
---

Markdown body.
```

### Drafts

Lists skip entries with `draft: true`. Add `?drafts=1` to a page URL to see them, for example `blog.html?drafts=1`. Article links on that page keep the flag, and `article.html` shows a **Draft** badge.

### Categories

`CATEGORIES` in `content-loader.js` is the one list of blog categories. The filter tabs and badges render from it. To add a category, add its key and label there, then add the same value to the `category` options in `admin/config.yml`.

## File structure

```
├── index.html, work.html, blog.html, article.html, about.html, contact.html, 404.html
├── shop.html, verify.html, shipping-returns.html, success.html, cancel.html
├── products/               # One page per shop product (filename = slug)
├── content/
│   ├── blog/               # Blog posts
│   └── work/               # Client work and side builds
├── content-loader.js       # Lists, parses, and renders content/
├── vendor/                 # marked 18.4.1 and js-yaml 4.3.3, unmodified npm builds
├── script.js               # Nav, mobile menu, contact form, scroll animations
├── product-gallery.js      # Shop photos from products.json
├── product-options.js      # Product page dropdowns to Snipcart custom fields
├── products.json           # Product names and photo lists
├── styles.css
├── admin/                  # Decap CMS; config.yml defines the blog and work collections
├── oauth-worker/           # Cloudflare Worker for the CMS GitHub login
├── images/uploads/         # CMS media uploads
├── assets/images/products/ # Shop product photos
├── _headers                # Security headers and CSP
├── _redirects              # Redirects from the old page URLs
└── sitemap.xml, robots.txt, llms.txt
```

The CSP allows scripts from `'self'` only, so the markdown and YAML parsers live in `vendor/` rather than on a CDN.

## Shop

The shop is plain static HTML — no build step, no framework. Each product is its own page in `products/`, linked from a card on `shop.html`. Cart and checkout are handled entirely client-side by [Snipcart](https://snipcart.com), backed by Stripe on Snipcart's side.

### Adding a new product

1. **Pick a slug** for the product (e.g. `new-thing`) and use it consistently for four things: the product page filename (`products/new-thing.html`), the key in `products.json`, the `data-product-thumb`/`data-product-slug` attribute in the HTML, and the photo folder (`assets/images/products/new-thing/`).
2. **Copy an existing product page** in `products/` that's closest to what you're adding (e.g. copy `hardware-wallet-case.html` for another simple 3D-printed accessory, or `seedsigner-kit.html` if the new product needs multiple buy options).
3. **Update `data-product-slug` and `data-product-name`** on the `.product-gallery` div near the top of the page — this is what tells `product-gallery.js` which `products.json` entry and photo folder to use.
4. **Update the copy**: title, description, spec list (`<dl class="spec-list">`), and the `trust-note` — be explicit about what's open-source/upstream vs. what's your own sourcing, assembly, or design work. Don't claim a device is "unhackable" or "100% secure"; link to upstream verification docs instead of asserting your own authority.
5. **Update the `snipcart-add-item` button's data attributes** for each variant:
   - `data-item-id` — a unique, permanent slug (Snipcart uses this to track the item; don't change it later, or repeat orders/cart data will orphan)
   - `data-item-price` — must match the price shown in the copy
   - `data-item-url` — the absolute path to the product page, e.g. `/products/new-thing.html` (Snipcart re-fetches this URL to validate the order, so the same data attributes must remain present at that URL)
   - `data-item-name`, `data-item-description` — shown in the cart and on the Snipcart dashboard
   - `data-item-image` — point this at the same `main.jpg` path you're using in `products.json` (e.g. `/assets/images/products/new-thing/main.jpg`), so the cart thumbnail matches the gallery
6. **Add an entry to `products.json`** with the product's display name and an `images` array (see "Adding product photos" below) — this is what drives both the shop grid thumbnail and the product page gallery, so don't hardcode image paths anywhere else.
7. **Add a card to `shop.html`**: there's a commented-out `<!-- ===== Placeholder: add a new product here ===== -->` block inside `.products-grid` in `shop.html` — copy it, fill it in (including `data-product-thumb="new-thing"` on the `.product-image-wrapper`), and uncomment it.
8. **Leave the BTCPay Server comment block** on the new product page (copied from the template) — it's intentionally inert until BTCPay is set up; see "Future: Bitcoin payments" below.

### Adding product photos

Photos are entirely optional to add code for — drop a correctly-named file into the right folder and it appears on the site automatically, no HTML/JS/JSON edits required for existing products.

- Each product has a folder at `assets/images/products/<slug>/` (the slug matches the product's page filename and its key in `products.json`).
- Each folder has its own `README.md` listing the exact filenames that product expects — `main.jpg` is always the first/primary photo (used as the shop grid thumbnail); any others are optional gallery photos, shown as thumbnails on the product page in the order listed.
- **JPG or WebP both work.** `product-gallery.js` tries `.jpg`, `.jpeg`, `.webp`, and `.png` automatically for every path in `products.json`, so you don't need to touch the JSON or rename anything to switch formats — just save the file with the right base name (e.g. `main.webp` works even though `products.json` lists `main.jpg`).
- Until a photo exists on disk, the site shows a placeholder (camera icon + product name) instead — this is automatic and never breaks the layout, whether a product has 0, 1, or up to 5 photos.
- A product page's gallery only shows a thumbnail strip if more than one photo actually resolves — a single-photo product just shows that photo large, with no empty thumbnail row.
- **Recommended image specs**: square (1:1) or 4:3, ~1200px on the long edge, under ~200KB per image so the shop grid and galleries stay fast. Square works best for the grid thumbnails and gallery main image, which are both cropped to a square via CSS (`object-fit: cover`).
- To add photos for a product not listed above (e.g. if you later add real photos for the SeedSigner Workshop), create `assets/images/products/<slug>/` yourself following the same convention — `products.json` already has an entry pointing at `assets/images/products/seedsigner-workshop/main.jpg` waiting for that folder.

### Snipcart setup

1. Create a [Snipcart](https://snipcart.com) account and grab your **public test API key** from the dashboard (Account → API Keys).
2. In Snipcart's dashboard, connect **Stripe** as the payment gateway (Store Configuration → Payment Methods).
3. Set the store's **currency to EUR** (Store Configuration → General → Currency). Every `data-item-price` value in this repo is a plain number entered as euros — Snipcart applies whatever currency is set in the dashboard, the HTML doesn't specify one.
4. Every shop-facing page (`shop.html`, everything in `products/`, `success.html`, `cancel.html`) has a placeholder:
   ```html
   <div hidden id="snipcart" data-api-key="YOUR_SNIPCART_PUBLIC_API_KEY"></div>
   ```
   Replace `YOUR_SNIPCART_PUBLIC_API_KEY` with your real key on every one of those pages (a find-and-replace across the repo is the fastest way).
5. In the Snipcart dashboard, set your **domain** (Store Configuration → Domain & URLs) to your live Cloudflare Pages domain — Snipcart validates orders against the domain configured there.
6. Set the **confirmation/thank-you URL** to `/success.html`, and point cancelled/abandoned checkouts back to `/cancel.html` if you want that redirect used.
7. Test with the **test API key** first (orders won't be charged for real). Switch to the **live API key** only once Stripe is fully connected and you've placed a real test order.
8. Never commit a **secret** API key to this repo — only the public key belongs in the HTML. Secret keys (if you use the Snipcart API directly) belong in Snipcart's dashboard/webhook config, not in this static site.

### Future: Bitcoin payments (BTCPay Server)

Every product's buy box has a commented-out placeholder for a BTCPay Server "Pay with Bitcoin" button, e.g.:

```html
<!--
    Future: BTCPay Server "Pay with Bitcoin" button.
    Once BTCPay Server is set up, replace this comment with a button/form
    that creates a BTCPay invoice for this item (Pay Button or Greenfield API).
    Docs: https://docs.btcpayserver.org/Development/Pay-Button/

    <a href="#" class="btn btn-secondary btcpay-button" data-btcpay-store-id="" data-btcpay-item="..." data-btcpay-price="..." data-btcpay-currency="USD">
        ⚡ Pay with Bitcoin
    </a>
-->
```

This is intentionally not wired up yet. When you're ready to add it, it becomes a second, independent checkout path alongside Snipcart — it doesn't require touching the Snipcart integration.

## Customization

### Changing Colors

Edit the CSS variables at the top of `styles.css`:

```css
:root {
    --color-primary: #f7931a;  /* Orange accent */
    --color-accent: #8b5cf6;   /* Purple accent */
    /* etc... */
}
```

## Deployment (Cloudflare Pages)

This site is deployed as-is with no build step — Cloudflare Pages just serves the static files in this repo.

- **Build command**: none (leave blank in the Pages project settings)
- **Build output directory**: `/` (repo root)
- Pushing to `main` triggers a new deployment automatically once the Pages project is connected to this GitHub repo
- The Decap CMS admin (`admin/`) authenticates via the Cloudflare Worker in `oauth-worker/worker.js` (see `GITHUB-BACKEND-SETUP.md` and `DECAP-CMS-SETUP.md`) — this is unrelated to the shop and doesn't need any changes for Snipcart to work
- Snipcart and BTCPay Server (once added) are both third-party services called directly from the browser — neither needs anything on the Cloudflare Pages/Workers side beyond serving the HTML

Before going live with the shop, double check:
- [ ] Real Snipcart public API key is in place on every shop-facing page (see "Snipcart setup" above)
- [ ] Snipcart dashboard domain matches your live Cloudflare Pages domain
- [ ] Stripe is connected in the Snipcart dashboard and a real test order has been placed
- [ ] Snipcart store currency is set to **EUR** (see step 3 in "Snipcart setup")
- [ ] Placeholder prices in this repo (SeedSigner Kit €89/€139, SeedSigner Workshop €59/€149, Timechain Clock €199, Seed Stamp Kit €59, 3D-printed accessories €12-€39) have been reviewed and updated to real pricing
- [ ] After deploying, add an item to the cart and open checkout, submit the contact form, and log into `/admin` at least once — this confirms the CSP in `_headers` isn't silently blocking any of them (see "Security Headers" below)

## Security Headers

`_headers` at the repo root sets Cloudflare Pages' response headers site-wide (Cloudflare picks this file up automatically — no config needed): HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and a `Content-Security-Policy` (CSP) that only allowlists the external hosts this site actually calls — Google Fonts, the Snipcart CDN/app (+ Stripe, since that's the connected gateway), the GitHub API + `raw.githubusercontent.com` (used by `content-loader.js`), and Formspree.

`/admin/*` (Decap CMS) gets its own, deliberately looser `Content-Security-Policy` — it's a large third-party bundle from `unpkg.com` that we don't control the internals of, and it's already gated behind GitHub OAuth and excluded from search via `noindex` + `robots.txt`. Every other header still applies there; only the CSP is overridden.

**If something breaks after deploying** (most likely: Snipcart checkout, since it's the most complex integration), open the browser DevTools Console — a CSP violation shows up as `Refused to ... because it violates the following Content Security Policy directive: "..."` and names the exact blocked URL and directive. Add that host to the matching directive in `_headers` (e.g. add a domain to `connect-src` or `frame-src`) and redeploy — no other code changes needed.

**Adding a new external service later** (analytics, a new payment host, etc.) means adding its domain to the relevant directive(s) in `_headers` the same way — nothing else in the codebase references or duplicates this list.

## Technologies Used

- HTML5
- CSS3 (with CSS Variables)
- Vanilla JavaScript
- Google Fonts (Archivo, IBM Plex Mono)
- [Snipcart](https://snipcart.com) (cart/checkout, backed by Stripe)
- Decap CMS (blog posts and work items, via `admin/`)
- [marked](https://marked.js.org) and [js-yaml](https://github.com/nodeca/js-yaml), vendored in `vendor/`

## Browser Support

Works in all modern browsers (Chrome, Firefox, Safari, Edge).

## Questions?

For any questions about updating content or customizing the site, refer to this README or the comments in the code files.
