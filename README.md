# GharSaaman Studio

AI interior design and a marketplace for interior products, in one PWA.

- **Design module**: upload a floor plan (AI finds rooms, doors and windows), pick a template or draw rooms. Then pick a room and let AI design all of it, or only the walls you choose. After that you edit one surface at a time (wall, floor, ceiling) and see the whole room again in 3D. You get a priced bill of quantities (BOQ), versions, share links, comments and snapshots.
- **AI Studio**: restyle a room photo, repaint one area with a brush mask, or stage an empty room. No account needed.
- **Commerce module**: a multi-seller shop for furniture, decor, lighting and finishes (louvers, panels, paint, tiles, flooring, false ceilings). It has filters, "fits my space" search, 3D and AR product views, an area calculator for finishes, wishlist, cart, checkout (Razorpay), orders split by seller, shipping, cancellations, returns and reviews.
- **Portals**: a seller hub (onboarding, products with a 3D preview and GLB upload, orders, payouts), an admin area (approve sellers and products, returns, payouts), and a designer workspace (clients, proposals the client can accept).

The modules work on their own, and they also work together:

| You want to… | Use | Needs the other module? |
|---|---|---|
| Just shop | `/shop` → product → cart → checkout | No |
| Just design | `/design` → plan → room → editor, BOQ CSV, share | No |
| Restyle a photo | `/studio` | No (guests allowed) |
| Buy what you designed | Editor → **Shop this room** (exact quantities) | Both |
| See a product in your room | Product page → **Try in my room** / **View in AR** | Both |

## Quick start (no keys needed)

Requirements: Node 20+, Python 3.11+.

```bash
npm install
cp apps/web/.env.example apps/web/.env      # then set SESSION_SECRET to a random 32+ char string
npm run db:setup                             # creates SQLite db + demo data
npm run dev                                  # http://localhost:3000

# optional, in a second terminal: the AI service (floor-plan detection, AI Studio)
npm run ai:setup && npm run ai               # http://localhost:8000
```

Demo logins (in development the one-time code is shown on the login screen):

| Role | Mobile |
|---|---|
| Customer (has a 2BHK project with designs) | 9666666666 |
| Interior designer (Pro workspace) | 9777777777 |
| Seller | 9888888888 |
| Admin | 9999999999 |

A sample floor plan you can upload is at `apps/web/public/samples/sample-2bhk-plan.png`.

If the AI service is not running, the app still works. Floor-plan upload starts from an editable template, and AI Studio returns colour-graded previews.

### Docker

```bash
cp apps/web/.env.example apps/web/.env && cp services/ai/.env.example services/ai/.env
docker compose up --build          # web on :3000, AI service internal on :8000
```

## Architecture

```
packages/room-model   TypeScript, no dependencies. The core of the design module:
                      geometry (walls, openings, shared walls), surface areas, finish
                      quantities (panels / boxes / litres / sq ft), BOQ, fit checks
                      (overlaps, door swings, walkways), style presets, the rule-based
                      room designer (autoDesign) and plan templates. Used by the server,
                      the 3D editor and the cart. 19 unit tests.

apps/web              Next.js 14 (App Router) + TypeScript + Tailwind, installable PWA.
  src/app             pages and API routes (route.ts)
  src/server          db (Drizzle + libSQL), auth (phone OTP, JWT cookie), catalogue,
                      cart, orders, designs, AI jobs, adapters for external services
  src/components      UI kit, 3D (React Three Fiber), 2D plan and wall-elevation editors
  test                unit tests (vitest) and e2e smoke test (Playwright)

services/ai           Python FastAPI, stateless.
  app/floorplan.py    OpenCV plan reader: walls, rooms, doors, windows and scale
  app/wallscan.py     doors and windows from a photo of one wall
  app/providers       image generation: mock (offline) or Replicate (any model)
```

### How "AI designs the room" works

1. **Structured design.** `autoDesign()` in room-model picks finishes for every surface in scope. Feature walls get louvers, panels or stone; other walls get paint; the floor gets tile or wood; the ceiling gets a cove or slats. It then places furniture by room type relative to the feature wall, and nudges each piece along its wall until nothing blocks a door or overlaps. Products are chosen from the live catalogue by style tags and budget. This makes the result editable, measurable and shoppable.
2. **Photoreal images** come from the AI service (AI Studio, or restyling a snapshot), using an image model through Replicate.
3. **Keep / scope.** Surfaces you lock, and items you lock or mark as owned, are never changed. "Suggest another" re-runs only the selected surface with the next-best products.

### Every external service has a mock

| Service | Default | Real provider | Env |
|---|---|---|---|
| OTP SMS | console (code shown in dev) | MSG91 | `SMS_PROVIDER=msg91`, `MSG91_*` |
| Payments | test modal | Razorpay (orders API, checkout.js, HMAC verify, webhook) | `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_*` |
| Shipping | mock AWB and ETA | Shiprocket | `SHIPPING_PROVIDER=shiprocket`, `SHIPROCKET_*` |
| File storage | local disk (`/api/files`) | S3 / R2 / MinIO | `STORAGE_PROVIDER=s3`, `S3_*` |
| Image AI | mock (PIL) | Replicate, any model version | `AI_PROVIDER=replicate`, `REPLICATE_*` in services/ai |
| Database | SQLite file | Turso / libSQL server | `DATABASE_URL=libsql://…`, `DATABASE_AUTH_TOKEN` |

Razorpay webhook URL: `POST /api/payments/webhook` (event `payment.captured`).

## Tests

```bash
npm test                 # room-model (19) + web unit tests (10)
npm run ai:test          # AI service (11): plan detection incl. the sample 2BHK, wall scan, inpaint mask, auth
npm run build -w @gs/web && npm run start -w @gs/web   # with SHOW_DEV_OTP=1 in the env
npm run e2e              # 23-step browser test across shop, checkout, seller, admin, design, AI, PWA
```

The e2e test needs a freshly seeded database (`npm run db:reset`) and Playwright (`npm i -D playwright && npx playwright install chromium`).

## Main routes

- **Public**: `/`, `/shop`, `/shop/c/[slug]`, `/shop/search`, `/shop/p/[slug]`, `/studio`, `/share/[token]` (read-only 3D, comments, shop the look), `/p/[token]` (proposal), `/login`
- **Signed in**: `/design`, `/design/new`, `/design/[projectId]` (plan), `/design/[projectId]/d/[designId]` (room editor), `/cart`, `/checkout`, `/orders`, `/orders/[id]`, `/wishlist`, `/account`
- **Portals**: `/seller/*`, `/admin`, `/pro`

## Going to production: checklist

- Set `SESSION_SECRET`; the app refuses to sign sessions in production with the placeholder.
- Switch the providers above to real keys and register the Razorpay webhook.
- Use Turso (or move the Drizzle schema to Postgres) and S3 or R2 for uploads.
- Choose and evaluate Replicate models for redesign and inpaint on your own photos (`REPLICATE_MODEL_*`).
- Run the AI service with 2 or more workers behind the web app. Move `server/ai-jobs.ts` to a queue (BullMQ, Cloud Tasks) if you run several web instances.
- Add GST invoices (PDF), coupons and installer booking if needed. The data model leaves room for them.

## Known limits

- Floor-plan reading is classical computer vision. It works well on clean CAD exports and scans. Hand sketches and photos taken at an angle need correcting in the plan editor, which is built for exactly that.
- The 3D models are procedural, built from each product's real size and colour. Sellers can upload a GLB for exact looks and AR. For products without a GLB, the AR model is generated in the browser.
- Room shapes are polygons. Curved walls are not supported yet.
