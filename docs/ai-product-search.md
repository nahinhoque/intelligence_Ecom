# AI-Assisted Product Search and Related Recommendations

This guide explains natural-language product search and catalog-based related
product recommendations from the shopper's first interaction to MongoDB
results. It is intended for setup, testing, project showcases, and technical
interviews.

## What the feature does

A shopper can describe a product in everyday language, for example:

> Find an AXE guitar under 800 BDT

The backend asks Google Gemini to translate that sentence into a small,
structured set of search filters. The backend validates those filters, builds a
MongoDB aggregation, and returns matching products from the store's catalog.
Gemini does not generate product listings or replace the database as the source
of truth.

The search can interpret:

- Product names and descriptive search terms.
- Catalog category and brand names.
- Color and size, when those attributes are populated on the product.
- Minimum or maximum budgets in Bangladeshi taka (BDT).
- An in-stock request, when the shopper explicitly asks for availability.
- Relevance, lowest price, highest price, or newest sorting.

On product detail pages, the store also shows a small set of related,
in-stock products selected from shared category and brand. This is a
catalog-based recommendation, not personalization: it does not track shopper
behavior or use purchase history.

## Implementation journey

The feature was built in these stages:

1. **Choose a focused first AI feature.** The project selected natural-language
   product search as the first AI capability because the existing MongoDB
   catalog can provide real, verifiable results. A separate lightweight
   recommendation endpoint uses catalog relationships without adding shopper
   activity tracking.
2. **Define the boundary between AI and the application.** Gemini interprets
   shopper intent; application code validates it; MongoDB finds the products.
   The model is never asked to invent products or execute a database query.
3. **Create a structured intent contract.** The service defines the allowed
   fields—terms, category, brand, color, size, BDT price bounds, stock intent,
   and sort order—then instructs Gemini to return JSON matching that schema.
4. **Build the backend integration.** A service calls Gemini, validates and
   normalizes its response, and builds the MongoDB aggregation. A controller
   validates HTTP input, supplies catalog labels, executes the aggregation,
   and returns products with the interpreted intent.
5. **Connect the endpoint safely.** The route is public for shoppers but
   rate-limited. The API key remains in the backend environment, input and
   pagination are bounded, text is escaped, and provider errors are converted
   to clear application errors.
6. **Wire the storefront.** The product listing, Zustand store, and API route
   now work together. The UI supports AI search, loading and error states,
   interpreted-filter feedback, URL/pagination state, and example searches.
   Product details also request and display related in-stock products, with
   explicit loading, empty, and error states.
7. **Verify and polish.** Unit tests mock Gemini and MongoDB to test core
   behavior without a live provider call. Frontend lint/build checks validate
   the client; the search panel was refined to be responsive and shopper
   focused.

## Architecture at a glance

```text
Shopper enters a natural-language query
        |
        v
React product listing and Zustand product store
        |
        | POST /api/v1/ai-product-search
        v
Express route: rate limit and request validation
        |
        +----> Load category and brand labels from MongoDB
        |
        v
Gemini returns structured search intent (JSON)
        |
        v
Backend validates and normalizes the intent
        |
        v
MongoDB aggregation filters, ranks, sorts, and paginates products
        |
        v
React displays database products and the interpreted filters
```

Related-products flow:

```text
Shopper opens a product details page
        |
        v
GET /api/v1/related-products/:id
        |
        v
MongoDB finds other in-stock products sharing category and/or brand
        |
        v
Product details displays "You may also like"
```

### Main files

| File | Responsibility |
| --- | --- |
| [`src/services/aiProductSearch.js`](../src/services/aiProductSearch.js) | Gemini prompt and request, response schema, intent normalization, safe MongoDB aggregation pipeline, price calculation, and sorting. |
| [`src/controllers/aiProductSearchController.js`](../src/controllers/aiProductSearchController.js) | Validates the HTTP request, reads catalog labels, calls the AI service, runs the product query, and formats the API response. |
| [`src/controllers/productController.js`](../src/controllers/productController.js) | Provides the public related-products handler; selects in-stock products sharing the current item's category and/or brand. |
| [`src/routes/api.js`](../src/routes/api.js) | Registers the public, rate-limited AI search endpoint and public related-products endpoint. |
| [`client/ecommerce/src/store/productStore.js`](../client/ecommerce/src/store/productStore.js) | Sends AI and related-product requests and tracks loading, errors, results, and interpreted intent. |
| [`client/ecommerce/src/components/AllProduct.jsx`](../client/ecommerce/src/components/AllProduct.jsx) | Search UI, AI search action and examples, URL state, loading/error display, and filter summary. |
| [`client/ecommerce/src/components/ProductDetails.jsx`](../client/ecommerce/src/components/ProductDetails.jsx) | Displays product details and the “You may also like” related-products section. |
| [`client/ecommerce/src/components/AllProduct.css`](../client/ecommerce/src/components/AllProduct.css) | Responsive styling for the AI search panel and its controls. |
| [`src/models/productModel.js`](../src/models/productModel.js) | Product fields used by search, including title, descriptions, price, stock, color, size, category, and brand. |
| [`test/aiProductSearch.test.js`](../test/aiProductSearch.test.js) | Unit tests for AI intent normalization, request handling, errors, and query pipeline construction. |
| [`test/aiProductSearchController.test.js`](../test/aiProductSearchController.test.js) | Controller tests using mocked Gemini and MongoDB results. |
| [`test/relatedProducts.test.js`](../test/relatedProducts.test.js) | Related-product tests for invalid/missing source products, stock filtering, ranking, and result limits. |

## How one search works

1. The shopper types a description or clicks one of the example searches in
   **Find the right product**.
2. The storefront navigates to the product listing with the query and an AI
   search marker in the URL. This preserves the search when the page is
   refreshed or paginated.
3. The React product store sends `query`, `page_no`, and `per_page` to the API.
4. The Express route applies a limit of 20 requests per IP per 15 minutes.
5. The controller rejects an empty query or one longer than 300 characters,
   bounds pagination values, and loads up to 100 category names and 100 brand
   names from MongoDB.
6. The AI service sends Gemini the shopper's query and those public catalog
   labels. Its prompt asks Gemini for structured JSON intent—not a database
   query or product answer.
7. The service validates the output. Category and brand values are accepted
   only when they match available catalog labels. Search terms are cleaned and
   deduplicated; invalid prices and sort options are rejected or normalized.
8. The backend builds and runs a MongoDB aggregation. It searches product
   fields and applies the extracted category, brand, color, size, stock, price,
   and sorting filters.
9. The API returns real product documents and the normalized intent. The UI
   shows the products, loading/errors, and a summary of filters Gemini
   interpreted.

## Search and data behavior

The AI only proposes filters. MongoDB remains authoritative for products,
prices, stock, and catalog relationships.

- Text is matched against `title`, `sort_description`, `description`, `color`,
  `size`, and `remark`, using escaped case-insensitive regular expressions.
- Category and brand names are resolved against current database records; the
  aggregation filters using their IDs.
- Color and size filters use product attributes. Add accurate product
  attributes if shoppers need to search them.
- An in-stock request adds `stock > 0`. The value saved in the product record
  must be a positive number.
- Price filters use the effective selling price: `discount_price` when the
  product is discounted and its discount price is positive; otherwise `price`.
- Prices are treated as BDT. The prompt only requests a price filter for an
  explicit BDT/taka budget or range.
- Sorting options are restricted to `relevance`, `price_ascending`,
  `price_descending`, and `newest`.
- Pagination defaults to 12 products per page and is bounded by the controller.

Category and brand data quality matters. For example, if Gemini identifies
`wind instrumentals` as the category for Bamboo Flute, but the product is
assigned to a different category ID, that category filter can exclude it.
Check the product's saved category, brand, and stock values when a sensible
search returns no results. The AI filter summary helps distinguish an
interpretation issue from a catalog-data issue.

## Setup

### Prerequisites

- Node.js and the project dependencies installed (see the root
  [README](../README.md#requirements)).
- A working MongoDB connection with products, categories, and brands.
- A Google AI Studio API key and a model available to the associated project.

### Configure Gemini

1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).
   The Google AI Studio project is a Google Cloud project; it does not need to
   be the same name as this local repository.
2. In the repository root, create `.env` from `.env.example` if needed:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Add the key and, optionally, a model override to the backend `.env`:

   ```env
   GEMINI_API_KEY=your_private_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

   The current code defaults to `gemini-3.5-flash-lite` when
   `GEMINI_MODEL` is unset. Model availability and quotas can change; use a
   model supported by your AI Studio project if this one is unavailable.
4. Keep `.env` private. Do not put the key in React/Vite environment variables,
   Postman collections, screenshots, source code, or version control.
5. Restart the backend after changing environment variables.

The key is read only by the backend service. The Gemini request uses the
Interactions API, requests structured JSON, has a 15-second timeout, and sets
`store: false`.

### Start the services

From the repository root, run these in separate terminals:

```powershell
npm run dev
```

```powershell
npm --prefix client/ecommerce run dev
```

The API normally listens on `http://localhost:3000`; the customer Vite app
normally listens on `http://localhost:5173`. Vite proxies `/api/` requests to
the backend. Confirm the backend connects to MongoDB before testing.

## API reference

### AI search request

```http
POST /api/v1/ai-product-search
Content-Type: application/json
```

No customer or admin login is required. The endpoint is rate-limited.

```json
{
  "query": "AXE guitar under 800 BDT",
  "page_no": 1,
  "per_page": 12
}
```

`query` is required and limited to 300 characters. `page_no` defaults to 1.
`per_page` defaults to 12 and is capped at 48.

### Successful response shape

```json
{
  "success": true,
  "message": "AI product search completed.",
  "data": {
    "totalCount": [{ "count": 1 }],
    "products": [
      {
        "_id": "database-product-id",
        "title": "AXE Semi Acoustic Guitar",
        "price": 9000,
        "is_discount": true,
        "discount_price": 750
      }
    ],
    "intent": {
      "searchTerms": ["axe", "guitar"],
      "category": "",
      "brand": "",
      "color": "",
      "size": "",
      "minPrice": null,
      "maxPrice": 800,
      "inStockOnly": false,
      "sortBy": "relevance"
    },
    "query": "AXE guitar under 800 BDT"
  }
}
```

The precise intent depends on Gemini's interpretation and the current catalog.
`products` always comes from MongoDB; the example product and intent above
illustrate the response shape.

### Related products request

```http
GET /api/v1/related-products/:product_id
```

No login or Gemini API key is required. The endpoint returns up to four
different products that:

- Are in stock (`stock > 0`).
- Share the source product's category, brand, or both.
- Rank products in the same category above products related only by brand,
  then use newest-first ordering as the tie-breaker.

Example:

```http
GET http://localhost:3000/api/v1/related-products/6afb55f13919545213d3862d
```

The response shape is:

```json
{
  "success": true,
  "message": "Related products fetched successfully.",
  "data": {
    "products": [
      {
        "_id": "another-product-id",
        "title": "Related product",
        "price": 1200,
        "stock": 5,
        "category": [{ "category_name": "wind instruments" }]
      }
    ]
  }
}
```

The sample is illustrative; the endpoint returns your actual catalog items.
If the source product has no category or brand, or no other in-stock item
shares either, `products` is an empty array.

### Test with Postman

1. Start the backend and confirm MongoDB is connected.
2. To test AI search, create a `POST` request to
   `http://localhost:3000/api/v1/ai-product-search`.
3. Set `Content-Type` to `application/json`.
4. Choose **Body → raw → JSON** and send:

   ```json
   {
     "query": "AXE guitar under 800 BDT",
     "page_no": 1,
     "per_page": 12
   }
   ```

5. A working request returns HTTP `200`, `success: true`, an `intent`, and
   products matching the live database. Compare returned product IDs/titles
   and prices with the storefront catalog.
6. To test related products, create a `GET` request to
   `http://localhost:3000/api/v1/related-products/<PRODUCT_ID>`, replacing
   `<PRODUCT_ID>` with a product ID from your catalog. Confirm HTTP `200`, and
   verify each result is a different product, has `stock > 0`, and shares the
   source product's category or brand.

## Frontend walkthrough

1. Open **All Products** in the customer storefront.
2. Type a natural-language query, or use one of the example suggestion chips.
3. Click **Search with AI**.
4. During the request, the button shows a loading state.
5. Review the **AI search filters** summary, then confirm the visible products
   match the interpreted filters and database catalog.
6. Click an example chip to populate the query and start that AI search.
7. Use the regular magnifying-glass search for the existing keyword search
   instead.
8. Open any product and scroll below its details to **You may also like**.
   Verify listed items are different from the current product, in stock, and
   related by category and/or brand. Open a recommendation to confirm its
   product details page works normally.

The AI search selection is represented in the product-list URL so pagination
continues to use AI search rather than silently switching to regular search.

## End-to-end browser check with the current catalog

The screenshots show six products, including Bamboo Flute, ST-Style
Stratocaster-Style, AXE Semi Acoustic Guitar, Pearl, and CaZon. Use the
storefront's search field inside the page; the browser address bar is for
navigation, not product search.

### Confirm AI search against visible products

1. Start the backend and customer storefront as described in [Setup](#setup).
   Confirm the backend connects to the same MongoDB database that contains
   these products. A Gemini key and available model are required for live AI
   searches.
2. Open **All Products** and enter `Bamboo Flute under 200 BDT` in the
   storefront search field.
3. Click **Search with AI**. The AI card's example chips also run searches;
   they are shortcuts, not a different search system.
4. Confirm the filter summary contains Bamboo Flute-related terms and a
   maximum price near ৳200. The visible Bamboo Flute is priced at ৳100 in the
   supplied catalog screenshot, so it is the expected match if its saved
   category/brand data does not introduce a conflicting filter.
5. Repeat with the following product-specific queries and compare the results
   with the displayed sale prices:

   | Query | Expected visible product | Displayed sale price |
   | --- | --- | ---: |
   | `ST-Style Stratocaster-Style under 500 BDT` | ST-Style Stratocaster-Style | ৳300 |
   | `AXE Semi Acoustic Guitar under 800 BDT` | AXE Semi Acoustic Guitar | ৳750 |
   | `Pearl under 1500 BDT` | Pearl | ৳1000 |

6. To test stock interpretation, search
   `show me the Bamboo Flute that is available`. Confirm the filter summary
   includes **in stock**, and confirm the product's saved stock value is
   greater than zero. If the summary includes another category or brand,
   verify that it matches the product's assigned catalog record.
7. Test a query that should not match, such as a product name that is not in
   the catalog. A clear no-results state is expected; the feature should not
   invent a product.

Gemini may phrase the extracted terms differently, and category/brand
interpretation can vary. Use the displayed filter summary to diagnose
zero-results cases: remove one constraint at a time, then verify the product's
saved category ID, brand ID, price/discount, and stock in the admin/catalog
data. The screenshots show storefront labels and prices but do not reveal
every saved database value.

### Confirm related recommendations from the catalog

1. Return to the unfiltered **All Products** page if necessary.
2. Find **Pearl** in the list and click its **View Product** button.
3. Scroll below the product details to **You may also like**.
4. The screenshot shows both Pearl and CaZon assigned to **Forex Drums**.
   Therefore, CaZon is a likely recommendation for Pearl if CaZon's saved
   stock is greater than zero. Pearl itself must not appear in its own list.
5. Open a recommendation and verify its product-details page loads. Use the
   back button to return and confirm the section is still available.
6. Open CaZon's details and check for Pearl in the same section, provided
   Pearl has stock. The endpoint excludes the current item in either
   direction.

The recommendation algorithm does not call Gemini. It reads the current
product's category and brand, finds up to four other products with positive
stock that share either, ranks same-category items above brand-only matches,
and then prefers newer items. The product-detail page displays loading,
error, and no-related-products states. If Pearl and CaZon do not appear for
one another, verify both products' saved category IDs and their numeric stock
values; matching text labels alone are not sufficient if they point to
different category records.

### Inspect the browser requests

For evidence during a demo or troubleshooting:

1. Open browser developer tools and select **Network**.
2. Run an AI search. Select `ai-product-search` and confirm the request is
   `POST`, the response status is `200`, and the response includes `success:
   true`, a normalized `intent`, and products from MongoDB.
3. Open a product details page. Select `related-products/<product-id>` and
   confirm the `GET` response contains other in-stock catalog products.
4. Do not copy, screenshot, or share secrets. The Gemini key should not be
   present in either browser request; the browser calls only this app's API.

## Verification checklist

### Automated checks

Run from the repository root:

```powershell
npm test
npm --prefix client/ecommerce run lint
npm --prefix client/ecommerce run build
```

The AI tests mock the Gemini request and MongoDB methods; they verify request
format, safe normalization, expected query filters, and error handling without
requiring a paid/live provider request. Related-products tests mock MongoDB to
verify source validation, stock filtering, ranking, and limits. Frontend
lint/build verify the client code, not the live Gemini connection.

### Live checks

- Verify `GEMINI_API_KEY` exists in the backend `.env`, then restart the server.
- Verify the selected model is available to the AI Studio project.
- Search for a product title that exists in MongoDB.
- Add an explicit budget and check `intent.maxPrice` or `intent.minPrice`.
- Ask for availability and confirm `intent.inStockOnly` is `true`; then confirm
  the product's saved numeric stock is greater than zero.
- Search with a real category or brand and check the returned product's
  category/brand assignment.
- Try both an existing item and a query expected to return no products.
- In the browser's Network tab, inspect the `ai-product-search` request and
  response. Do not copy or share the API key.
- Open a product details page and confirm the related-products endpoint
  returns only other in-stock products that share category or brand. Confirm
  loading, empty, and error states behave sensibly.

The feature is verified end to end when all of the following hold:

- A live AI request succeeds using the backend's configured Gemini key/model.
- A query for an existing catalog item returns the corresponding MongoDB
  product, not AI-generated product data.
- The displayed search intent reflects the query's product terms and any
  requested supported filters; the results obey those filters.
- A product detail page makes the related-products request and displays only
  eligible, distinct products, or a clear empty state if none qualify.
- Choosing a recommendation opens that product's own details page.
- Automated backend tests, frontend lint, and frontend build pass.

Automated tests establish the expected code behavior but do not prove that the
user's live Gemini key, model, MongoDB data, or network connection works. The
live browser/API checks above are needed for that environment-specific proof.

## Errors and troubleshooting

| Symptom | What to check |
| --- | --- |
| `AI search is not configured` | Put `GEMINI_API_KEY` in the backend root `.env` and restart the backend. |
| Credentials rejected | Confirm the key is active and belongs to the intended AI Studio project. Never put it in frontend code. |
| Model unavailable | Set `GEMINI_MODEL` to a model available to the project, then restart. |
| Free-tier/rate limit message | Wait for the provider quota window or check the project's current usage and limits. The application endpoint also limits each IP to 20 requests per 15 minutes. |
| Timeout/provider unavailable | Check connectivity from the backend and retry; the upstream request has a 15-second timeout. |
| HTTP 400 | Supply a non-empty query of 300 characters or fewer. |
| HTTP 422 | The query did not yield a usable product term or supported filter; try describing a product, category, brand, or BDT budget. |
| Search says `in stock` but returns none | Check that the product's MongoDB `stock` field is numeric and greater than zero. |
| Correct search terms but zero results | Check all active filters in the displayed intent, especially category/brand IDs and real product data. Remove constraints from the query and retry. |
| AI returns no expected category | The AI only accepts an exact category or brand label from the catalog list supplied in that request. Keep catalog names accurate and distinct. |

## Privacy, security, and limitations

- The Gemini API key stays on the server and is sent in a request header.
- The model receives the shopper's search text and public category/brand labels;
  it does not receive product documents, customer profiles, carts, or orders.
- `store: false` is included in the Gemini request. Provider data-handling
  terms, free-tier policies, and quotas can change; review the terms for the
  AI Studio project being used.
- The storefront warns shoppers not to enter personal or payment details.
- The query is treated as untrusted text. AI output is normalized and used to
  build a constrained database query; it is not executed as generated code.
- Text terms are escaped before regex use, and category/brand values are
  matched against database catalog labels.
- Product facts and purchasable results remain grounded in MongoDB.
- AI interpretation can be imperfect. Taxonomy quality and accurate product
  fields directly affect search quality.
- Related recommendations are rule-based catalog matches, not personalized
  recommendations. They do not use user identity, browsing behavior, carts, or
  order history.
- The search is not conversational. Personalized ranking and activity-based
  recommendations would require separate product and privacy decisions.

## Interview and project-showcase explanation

### Short explanation

> I added natural-language product search and related-product suggestions to a
> React and Express e-commerce application. Gemini converts a shopper's
> sentence into validated structured filters, and the backend applies those
> filters to real MongoDB products. A separate catalog-based endpoint suggests
> in-stock products sharing category or brand. This keeps product facts
> grounded in the database without pretending simple related items are
> personalized recommendations.

### Technical explanation

> The React product listing submits a query to a rate-limited Express endpoint.
> The controller validates the input and supplies Gemini with the current
> category and brand vocabulary. Gemini returns structured JSON under a schema.
> A service normalizes the output, rejects unknown taxonomy values, escapes
> text filters, calculates effective sale prices, and constructs a MongoDB
> aggregation with filtering, relevance scoring, sorting, and pagination.
> The API returns the database products plus the normalized intent so the UI
> can explain how the query was interpreted. Product details call a separate
> endpoint that excludes the current item and out-of-stock items, then ranks
> candidates by shared category and brand. Automated tests mock the provider
> and database to cover logic and failure cases independently of live services.

### Design decisions to discuss

- **Why use AI here?** Shoppers can describe intent and constraints naturally
  instead of learning exact filter controls.
- **Why keep results database-grounded?** The model must not invent products,
  prices, or stock status; MongoDB stays authoritative.
- **Why send categories and brands?** It constrains AI output to the store's
  current vocabulary and lets the backend resolve labels to database IDs.
- **How is the integration protected?** The key stays server-side, output is
  validated, text is escaped, input/pagination are bounded, and the route is
  rate-limited.
- **How was it tested?** Unit tests mock Gemini and MongoDB; lint and build
  check the frontend. A real AI-search request additionally requires valid
  credentials, a live database, and a model available to the AI Studio
  project.
- **Are the recommendations personalized?** No. They are explainable catalog
  matches by category/brand and stock. Personalization would need a separate
  design and appropriate consent/data handling.

## Possible next steps

These are not part of the current implementation:

- Personalized recommendations based on consented user behavior.
- Better taxonomy aliases/synonyms for misspelled or inconsistent category and
  brand names.
- Search analytics and relevance feedback to evaluate real shopper queries.
- Caching or other cost controls, designed around catalog freshness.
- An explicit follow-up experience when a query is ambiguous.
