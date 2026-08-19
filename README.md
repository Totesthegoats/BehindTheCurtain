# Behind the Curtain - Website

A modern Bitcoin-focused personal website featuring writings, journal entries, a consulting/portfolio section, and a small hardware shop.

## Pages

- **Home** (`index.html`) - Main landing page with hero section, about, expertise, and projects
- **Shop** (`shop.html`) - Product grid: SeedSigner kits, ClockChain, Seed Stamp Kit, and 3D-printed accessories
- **About** (`about.html`) - Personal information and philosophy
- **Projects** (`projects.html`) - Portfolio of consulting/dev work (separate from the Shop — different audience)
- **Writings** (`writings.html`) - Blog posts and in-depth articles
- **Journal** (`journal.html`) - Quick thoughts and reflections
- **Contact** (`contact.html`) - Contact form and information
- **How We Verify** (`verify.html`) - "Don't trust, verify" — GPG verification steps and links to upstream docs
- **Shipping & Returns** (`shipping-returns.html`) - Shop policies
- **Order Confirmed / Checkout Cancelled** (`success.html` / `cancel.html`) - Post-checkout redirect pages
- **Product pages** (`products/*.html`) - One page per product (see "Adding a new product" below)

## Easy Content Updates

One of the key features of this site is the ability to update your projects, writings, and journal entries **without having to reupload your entire codebase**. Here's how:

### Updating Writings

1. Open `writings.json` in any text editor
2. Add, edit, or remove entries in the `writings` array
3. Upload ONLY the `writings.json` file to your server
4. The changes will appear immediately on your site!

#### Writing Entry Format

```json
{
  "id": 1,
  "title": "Your Article Title",
  "slug": "url-friendly-slug",
  "date": "2025-01-15",
  "category": "bitcoin",
  "tags": ["Bitcoin", "Economics"],
  "excerpt": "A short preview of your article...",
  "content": "Full article content here...",
  "readTime": "8 min read",
  "featured": false
}
```

**Categories**: Use one of: `bitcoin`, `technology`, `economics`, `philosophy`, or add your own
**Featured**: Set to `true` to make an article larger and more prominent

### Updating Journal Entries

1. Open `journal.json` in any text editor
2. Add new entries to the `entries` array (newest first)
3. Upload ONLY the `journal.json` file to your server
4. Done!

#### Journal Entry Format

```json
{
  "id": 1,
  "date": "2025-01-28",
  "title": "Entry Title",
  "content": "Your thoughts here...\n\nUse \\n\\n for new paragraphs.",
  "tags": ["tag1", "tag2"]
}
```

### Updating Projects

1. Open `projects.json` in any text editor
2. Add, edit, or remove entries in the `projects` array
3. Upload ONLY the `projects.json` file (and any new images) to your server
4. Your portfolio updates automatically!

#### Project Entry Format

```json
{
  "id": 1,
  "title": "Project Title",
  "slug": "project-slug",
  "category": "bitcoin",
  "tags": ["Bitcoin", "Development"],
  "description": "Project description...",
  "image": "images/projects/project-name.jpg",
  "imageAlt": "Image description",
  "technologies": ["React", "Node.js"],
  "status": "active",
  "links": {
    "live": "https://example.com",
    "github": "https://github.com/user/repo",
    "demo": ""
  },
  "highlights": [
    "Key achievement 1",
    "Key achievement 2"
  ],
  "featured": false
}
```

**Categories**: Use one of: `bitcoin`, `development`, `education`, `research`, or add your own
**Status**: Use `active`, `completed`, or `archived`
**Images**: Place project images in an `images/projects/` folder
**Featured**: Set to `true` to make a project larger and span 2 columns

## File Structure

```
BTC/
├── index.html              # Home page
├── shop.html                # Shop product grid
├── verify.html               # "How we verify" / trust page
├── shipping-returns.html     # Shop policies
├── success.html               # Post-checkout: order confirmed
├── cancel.html                 # Post-checkout: cancelled
├── about.html              # About page
├── projects.html           # Projects portfolio page
├── writings.html           # Writings/blog page
├── journal.html            # Journal page
├── contact.html            # Contact page
├── products/                  # One HTML file per shop product (filename = slug)
│   ├── seedsigner-kit.html
│   ├── clockchain.html
│   ├── seed-stamp-kit.html
│   ├── hardware-wallet-case.html
│   ├── multisig-ceremony-tray.html
│   ├── seed-word-storage-box.html
│   ├── seedsigner-assembly-jig.html
│   ├── pi-node-case.html
│   └── seedsigner-workshop.html
├── products.json           # ← Product names + photo lists (see "Adding product photos")
├── product-gallery.js      # Renders galleries/thumbnails from products.json, no build step
├── styles.css              # All site styles (shop styles appended at the end)
├── script.js               # Main site JavaScript
├── content-loader.js       # Loads content from JSON files
├── projects.json           # ← UPDATE THIS for new projects
├── writings.json           # ← UPDATE THIS for new articles
├── journal.json            # ← UPDATE THIS for new journal entries
├── images/
│   └── projects/           # Project images folder
├── assets/
│   └── images/
│       └── products/       # ← Add product photos here (see "Adding product photos")
│           ├── seedsigner-kit/
│           ├── clockchain/
│           ├── seed-stamp-kit/
│           ├── hardware-wallet-case/
│           ├── multisig-ceremony-tray/
│           ├── seed-word-storage-box/
│           ├── seedsigner-assembly-jig/
│           └── pi-node-case/
└── README.md               # This file
```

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

## Workflow for Adding Content

### Adding a New Project

1. (Optional) Add project image to `images/projects/` folder
2. Edit `projects.json`
3. Copy an existing entry as a template
4. Update the `id` to be unique
5. Fill in title, description, technologies, links, etc.
6. Set the `image` path if you added an image
7. Save the file
8. Upload `projects.json` (and image if added) to your web server

### Adding a New Article

1. Edit `writings.json`
2. Copy the template entry
3. Update the `id` to be unique (increment from the last one)
4. Fill in your title, content, category, tags, etc.
5. Save the file
6. Upload ONLY `writings.json` to your web server

### Adding a Journal Entry

1. Edit `journal.json`
2. Add a new entry at the top of the `entries` array
3. Update the `id` to be unique
4. Fill in the date, title, and content
5. Save the file
6. Upload ONLY `journal.json` to your web server

## Tips

- Keep backups of your JSON files
- Use a JSON validator (like [jsonlint.com](https://jsonlint.com)) to check your JSON is valid before uploading
- For long articles, consider using `\n\n` to create paragraph breaks in the content
- Set `featured: true` for important writings or projects to display them prominently
- Use consistent date formatting (YYYY-MM-DD)
- For projects: optimize images before uploading (recommended: JPG, 800-1200px wide)
- If you don't have an image for a project, the site will show a nice placeholder instead

## Customization

### Changing Colors

Edit the CSS variables at the top of `styles.css`:

```css
:root {
    --color-primary: #f7931a;  /* Bitcoin orange */
    --color-accent: #8b5cf6;   /* Purple accent */
    /* etc... */
}
```

### Adding New Categories

To add new writing or project categories:

1. Add a new filter button in `writings.html` or `projects.html`:
   ```html
   <button class="filter-tab" data-filter="yourcategory">Your Category</button>
   ```

2. Use the category in your entries:
   ```json
   "category": "yourcategory"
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
- [ ] Placeholder prices in this repo (SeedSigner Kit €89/€139, SeedSigner Workshop €59/€149, ClockChain €199, Seed Stamp Kit €59, 3D-printed accessories €12-€39) have been reviewed and updated to real pricing
- [ ] After deploying, add an item to the cart and open checkout, submit the contact form, and log into `/admin` at least once — this confirms the CSP in `_headers` isn't silently blocking any of them (see "Security Headers" below)

## Security Headers

`_headers` at the repo root sets Cloudflare Pages' response headers site-wide (Cloudflare picks this file up automatically — no config needed): HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and a `Content-Security-Policy` (CSP) that only allowlists the external hosts this site actually calls — Google Fonts, the Snipcart CDN/app (+ Stripe, since that's the connected gateway), the GitHub API + `raw.githubusercontent.com` (used by `content-loader-v3.js`), and Formspree.

`/admin/*` (Decap CMS) gets its own, deliberately looser `Content-Security-Policy` — it's a large third-party bundle from `unpkg.com` that we don't control the internals of, and it's already gated behind GitHub OAuth and excluded from search via `noindex` + `robots.txt`. Every other header still applies there; only the CSP is overridden.

**If something breaks after deploying** (most likely: Snipcart checkout, since it's the most complex integration), open the browser DevTools Console — a CSP violation shows up as `Refused to ... because it violates the following Content Security Policy directive: "..."` and names the exact blocked URL and directive. Add that host to the matching directive in `_headers` (e.g. add a domain to `connect-src` or `frame-src`) and redeploy — no other code changes needed.

**Adding a new external service later** (analytics, a new payment host, etc.) means adding its domain to the relevant directive(s) in `_headers` the same way — nothing else in the codebase references or duplicates this list.

## Technologies Used

- HTML5
- CSS3 (with CSS Variables)
- Vanilla JavaScript
- Google Fonts (Space Grotesk, JetBrains Mono)
- [Snipcart](https://snipcart.com) (cart/checkout, backed by Stripe)
- Decap CMS (content editing for Writings/Journal/Projects, via `admin/`)

## Browser Support

Works in all modern browsers (Chrome, Firefox, Safari, Edge).

## Questions?

For any questions about updating content or customizing the site, refer to this README or the comments in the code files.
