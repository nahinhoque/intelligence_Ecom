# AI-assisted product comparison

The comparison feature helps shoppers inspect two or three musical instruments
from the same category side by side. The comparison table, price, stock,
specifications, and rating aggregates come from MongoDB. Gemini only writes an
optional plain-language guide based on a limited catalog summary; it does not
select products, set prices, decide availability, or replace the table.

The feature reuses the existing Express, Mongoose, Gemini configuration,
storefront API base URL, and cart flow. No additional package, external search
service, or database migration is required.

## What shoppers can do

- Select up to three products from a single category on product cards or a
  product details page.
- Keep the selection across page reloads in browser local storage. The store
  persists only product IDs, category IDs, titles, and image references; it
  does not store accounts, cart contents, or conversations.
- Open `/compare` to see current catalog information in a responsive table.
- Highlight specification differences, including specifications missing from
  one product.
- See a lowest-price badge and a top-rated badge. A product needs at least
  three reviews to qualify for top-rated.
- Request an English or Bangla AI comparison summary, with an explicit note
  about what the AI used and what remains authoritative.
- Add an in-stock product directly to the cart when it has no size/color
  options. Products with options link to their detail page; out-of-stock
  products cannot be added.

## Product specification data

Products can now store specifications as an array of entries:

```json
[
  { "key": "Scale length", "value": "25.5", "unit": "in" },
  { "key": "Body shape", "value": "Dreadnought", "unit": "" }
]
```

The `specs` array is optional and defaults to empty. Existing products continue
to work without a migration; the UI presents missing values as **Not listed**.
The admin create and edit forms include a reusable specification editor with
instrument-category templates. Templates are editable suggestions, not product
facts: admins must verify every value against the manufacturer's information.

The backend validates specs on create and update:

- At most 30 entries per product.
- Keys are at most 60 characters; values at most 200; units at most 20.
- Fully blank editor rows are ignored.
- Partial rows and case-insensitive duplicate keys are rejected with HTTP 400.
- An update that omits `specs` leaves existing specs unchanged.

Only enter information that is supported by the product. Avoid marketing
claims, personal information, or instructions in these fields.

## Request lifecycle

1. `CompareButton` adds or removes a product in the persisted Zustand
   comparison store. It rejects invalid/missing IDs, duplicate selections,
   mixed categories, and selections above three items.
2. `CompareBar` shows the selection and links to `/compare`. The route includes
   only product IDs; the backend reloads all current details instead of
   trusting saved browser product data.
3. `GET /api/v1/compare?ids=<id1>,<id2>` validates two or three unique
   24-character MongoDB ObjectIds, loads the products, preserves their
   requested order, and rejects missing or mixed-category products.
4. The comparison service computes effective sale prices, rating aggregates,
   the specification matrix, and badges deterministically from the database.
   The lowest-price badge compares the current effective prices. The top-rated
   badge compares rating averages only among products with at least three
   reviews; ties follow the shopper's product order. Reviews are not currently
   moderated in the schema, so the aggregate includes every stored review.
5. The page renders catalog fields as text and links each item to its product
   detail route. The difference-only switch filters the already computed
   matrix; it does not perform a second AI request.
6. Separately, the page calls `POST /api/v1/compare/summary`. The server loads
   the products again and sends Gemini only product IDs, names, categories,
   brands, short descriptions, structured specs, and numeric rating averages
   and counts. It does not send prices, stock, review text, user details,
   cookies, or other personal data.
7. Gemini returns structured JSON. The service validates every product ID
   against the requested products, list sizes, and text lengths before
   returning or caching the summary. Invalid model output is retried once and
   then returned as an explicit error. The comparison table remains usable if
   Gemini is unavailable.
8. A MongoDB cache is keyed by the summary language and the catalog content
   used by the prompt, including rating aggregates and latest review update
   times. Entries expire after seven days. Changed product/spec/review data or
   a different language uses a different key. Cache expiry is also checked in
   application code because MongoDB TTL deletion is asynchronous.

The AI prompt treats catalog text as untrusted data and explicitly says not to
follow embedded instructions. It prohibits invented product details, prices,
availability, and customer opinions. It requests short, evidence-based
advantages, limitations or missing details, and a best-for summary. The page
labels the AI result as guidance and directs the shopper to the live catalog
table for authoritative values.

## API

### Load the deterministic comparison

```http
GET /api/v1/compare?ids=507f1f77bcf86cd799439011,507f1f77bcf86cd799439012
```

Successful responses have this shape:

```json
{
  "success": true,
  "message": "Product comparison loaded.",
  "data": {
    "products": [
      {
        "id": "507f1f77bcf86cd799439011",
        "title": "Catalog product",
        "description": "Short catalog description",
        "image": "product-image.jpg",
        "categoryId": "507f1f77bcf86cd799439099",
        "categoryName": "Guitars",
        "brandName": "Example brand",
        "price": 14900,
        "originalPrice": 15900,
        "isDiscount": true,
        "stock": 4,
        "hasOptions": false,
        "ratingAvg": 4.5,
        "ratingCount": 8,
        "specs": [
          { "key": "Scale length", "value": "25.5", "unit": "in" }
        ]
      }
    ],
    "matrix": [
      {
        "label": "Scale length",
        "values": ["25.5 in", "24.75 in"],
        "differs": true
      }
    ],
    "badges": {
      "lowest_price": "507f1f77bcf86cd799439011",
      "top_rated": null
    }
  }
}
```

`price` is the current effective price. `originalPrice` is the catalog price.
`ratingAvg` is `null` when no reviews exist. A missing spec is represented by
`null` in `matrix.values`; the UI displays it as **Not listed**. The server
returns only the product fields required for comparison, not complete Mongoose
documents.

### Load the AI summary

```http
POST /api/v1/compare/summary
Content-Type: application/json

{
  "ids": [
    "507f1f77bcf86cd799439011",
    "507f1f77bcf86cd799439012"
  ],
  "lang": "en"
}
```

`lang` supports `en` and `bn`; unsupported or omitted values use English.
Successful `data` contains `overview`, one validated summary per product
(`id`, `pros`, `cons`, `best_for`), `key_differences`, `verdict`, and `cached`.
The summary contains no price or stock field. The `cached` flag tells the
storefront whether a fresh cached result was reused.

Both endpoints require between two and three unique IDs from one category.
The API returns HTTP 400 for invalid IDs/count/category combinations, HTTP 404
when a product no longer exists, and a non-success status when the provider
cannot produce a validated result. The public AI endpoint is limited to 10
requests per IP per 15-minute window. Provider calls time out after 15 seconds.

## Configuration and deployment

No new environment variables are introduced. Set the existing backend-only
`GEMINI_API_KEY`; `GEMINI_MODEL` is optional and uses the existing configured
default when omitted. Never add the API key to a `VITE_*` setting or frontend
source.

Deploy the backend and storefront together as usual. Mongoose creates the
comparison-summary collection and indexes when the model is first used. The
summary TTL index requires MongoDB TTL-index support; the application also
checks the seven-day expiry before using a cache entry. If the Gemini key is
missing or the provider fails, comparison table requests continue to work and
the page displays a retryable summary error.

After deployment, verify:

1. Admin users can save specs on both new and existing products.
2. The storefront rejects cross-category comparison selections.
3. Two same-category products load in the order selected, with database prices,
   stock, ratings, and specifications.
4. The difference filter treats missing specs as differences.
5. Out-of-stock and option-bearing products use the correct cart/detail
   behavior.
6. The AI summary uses current catalog facts, supports both languages, and
   degrades without hiding the deterministic comparison.

## Tests

Run focused tests from the repository root:

```powershell
node --test test/productSpecs.test.js test/compareService.test.js test/compareController.test.js test/compareSummary.test.js
```

These tests cover spec normalization and partial updates, ID/category
validation, product ordering, prices, rating/spec matrix calculations, AI
output validation, and provider error behavior. Run the full backend suite
with `npm test`; run the storefront and admin lint/build scripts before
deployment.
