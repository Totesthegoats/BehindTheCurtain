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
├── products/                  # One HTML file per shop product
│   ├── seedsigner-kit.html
│   ├── clockchain.html
│   ├── seed-stamp-kit.html
│   ├── wallet-case.html
│   ├── multisig-ceremony-tray.html
│   ├── seed-storage-box.html
│   ├── seedsigner-jig.html
│   ├── pi-node-case.html
│   └── seedsigner-workshop.html
├── styles.css              # All site styles (shop styles appended at the end)
├── script.js               # Main site JavaScript
├── content-loader.js       # Loads content from JSON files
├── projects.json           # ← UPDATE THIS for new projects
├── writings.json           # ← UPDATE THIS for new articles
├── journal.json            # ← UPDATE THIS for new journal entries
├── images/
│   ├── projects/           # Project images folder
│   └── products/              # ← Add product photos here (see below)
└── README.md               # This file
```

## Shop

The shop is plain static HTML — no build step, no framework. Each product is its own page in `products/`, linked from a card on `shop.html`. Cart and checkout are handled entirely client-side by [Snipcart](https://snipcart.com), backed by Stripe on Snipcart's side.

### Adding a new product

1. **Copy an existing product page** in `products/` that's closest to what you're adding (e.g. copy `wallet-case.html` for another simple 3D-printed accessory, or `seedsigner-kit.html` if the new product needs multiple buy options).
2. **Update the copy**: title, description, spec list (`<dl class="spec-list">`), and the `trust-note` — be explicit about what's open-source/upstream vs. what's your own sourcing, assembly, or design work. Don't claim a device is "unhackable" or "100% secure"; link to upstream verification docs instead of asserting your own authority.
3. **Update the `snipcart-add-item` button's data attributes** for each variant:
   - `data-item-id` — a unique, permanent slug (Snipcart uses this to track the item; don't change it later, or repeat orders/cart data will orphan)
   - `data-item-price` — must match the price shown in the copy
   - `data-item-url` — the absolute path to the product page, e.g. `/products/new-product.html` (Snipcart re-fetches this URL to validate the order, so the same data attributes must remain present at that URL)
   - `data-item-name`, `data-item-description`, `data-item-image` — shown in the cart and on the Snipcart dashboard
4. **Add a product image** to `images/products/` and point `data-item-image` at it. Until you have a real photo, leave `.product-placeholder` / `.product-placeholder-lg` in place — the site already has a placeholder pattern for products (and projects) without photos.
5. **Add a card to `shop.html`**: there's a commented-out `<!-- ===== Placeholder: add a new product here ===== -->` block inside `.products-grid` in `shop.html` — copy it, fill it in, and uncomment it.
6. **Leave the BTCPay Server comment block** on the new product page (copied from the template) — it's intentionally inert until BTCPay is set up; see "Future: Bitcoin payments" below.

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
