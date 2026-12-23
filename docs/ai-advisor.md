# AI instrument advisor

The storefront advisor is a conversational interface for helping shoppers
choose musical instruments. It combines general guidance from Gemini with
product recommendations queried from this application's MongoDB catalog.
Gemini does not have direct access to product records and does not choose the
products displayed in the chat.

The implementation reuses the backend's existing Gemini configuration and
product-search pipeline. No additional npm package, database collection, or
environment variable is required.

## What the feature does

- Opens as a floating chat widget on storefront routes.
- Accepts a question and up to six previous user/assistant messages.
- Returns a short reply and, when useful, one follow-up question.
- Converts the conversation into validated catalog search filters.
- Displays at most five matching products that are in stock.
- Shows the real product title, current price, and image from MongoDB.
- Links products with color or size options to their product page. Products
  without options can be added to the cart; the existing cart authentication
  flow sends signed-out shoppers to login.

It does not save conversations to the backend or browser storage. The chat
state is held in the storefront's Zustand store and is lost when the page is
refreshed.

## Architecture and files

| File | Responsibility |
| --- | --- |
| [`client/ecommerce/src/App.jsx`](../client/ecommerce/src/App.jsx) | Mounts the widget inside `BrowserRouter`, making its product links and navigation work across storefront pages. |
| [`client/ecommerce/src/components/AdvisorChat.jsx`](../client/ecommerce/src/components/AdvisorChat.jsx) | Floating button, conversation panel, starter prompts, product cards, product navigation, and quick add-to-cart behavior. |
| [`client/ecommerce/src/components/AdvisorChat.css`](../client/ecommerce/src/components/AdvisorChat.css) | Responsive widget and product-card styles. |
| [`client/ecommerce/src/store/advisorStore.js`](../client/ecommerce/src/store/advisorStore.js) | Keeps messages/loading/error state and posts the latest message with recent history. |
| [`src/routes/api.js`](../src/routes/api.js) | Registers the public advisor endpoint and its per-IP rate limiter. |
| [`src/controllers/aiAdvisorController.js`](../src/controllers/aiAdvisorController.js) | Validates input, loads catalog labels, calls the Gemini service, queries MongoDB, and shapes the response. |
| [`src/services/aiAdvisor.js`](../src/services/aiAdvisor.js) | Builds the constrained prompt, calls Gemini, validates its JSON response, and normalizes filters. |
| [`src/services/aiProductSearch.js`](../src/services/aiProductSearch.js) | Supplies shared filter normalization and the escaped MongoDB product-search aggregation pipeline. |
| [`src/models/productModel.js`](../src/models/productModel.js) | Defines the product fields available to the advisor through the existing catalog search. |
| [`test/aiAdvisor.test.js`](../test/aiAdvisor.test.js) | Tests Gemini request construction, stateless mode, provider errors, and invalid output. |
| [`test/aiAdvisorController.test.js`](../test/aiAdvisorController.test.js) | Tests request validation, in-stock querying, response allowlisting, and no-match behavior. |

## End-to-end request lifecycle

1. **The shopper opens the widget.** `AdvisorChat` is mounted once in `App.jsx`
   inside `BrowserRouter`. It shows a greeting and suggested questions. Opening
   or closing the panel does not submit a request.
2. **The shopper sends a message.** The widget calls `sendMessage` in
   `advisorStore.js`. The store trims the message, prevents blank/overlong
   messages and overlapping requests, appends the user message, and selects
   the last six existing messages as history.
3. **The browser calls the backend.** The store sends
   `POST /api/v1/ai-advisor` with `message` and `history`. The Gemini key is
   never sent to the browser. The browser uses the same-origin API base URL
   (`/api/v1`) from `client/ecommerce/src/helper/config.js`.
4. **The route limits usage.** `src/routes/api.js` applies an advisor-specific
   limit of 15 requests per IP per 15 minutes before calling the controller.
   The route is public and does not require a customer account; adding an item
   to the cart still uses the existing authenticated cart endpoint.
5. **The controller validates the payload.** The current message must be a
   non-empty string of at most 300 characters. `history` must be an array of
   no more than six objects; each must have role `user` or `assistant` and a
   non-empty content string no longer than 500 characters. Invalid requests
   return HTTP 400 before catalog or provider calls.
6. **The server loads public catalog labels.** The controller reads at most
   100 category names and 100 brand names. These labels help Gemini map a
   shopper's language to the catalog. No product documents, customer profiles,
   cart contents, orders, or product prices are included in the Gemini prompt.
7. **The Gemini service asks for structured output.** It sends the current
   message, recent history, and category/brand labels to Google's Interactions
   API. The prompt treats shopper text, history, and labels as untrusted input.
   It asks Gemini for:
   - a concise general `reply`;
   - an optional `follow_up_question`; and
   - `search_filters` for terms, category, brand, color, size, BDT price range,
     stock, and sort order.

   The request uses the server-side `GEMINI_API_KEY`, `store: false`, a
   15-second timeout, and the same configured Gemini model/API revision as AI
   product search. The prompt says not to invent or name specific products and
   always asks for in-stock search results.
8. **The service checks the model response.** It parses the required JSON
   fields and uses `normalizeSearchIntent` from `aiProductSearch.js`. That
   shared function limits and cleans search terms, accepts category/brand only
   when they match available catalog labels, validates price bounds, and
   restricts sorting to supported options. The service forces
   `inStockOnly: true` even if Gemini returns a different value. Invalid model
   output produces an error response rather than a success-shaped fallback.
9. **The controller queries MongoDB, not Gemini, for products.** If the
   normalized intent has no product/filter criteria, the controller returns
   the reply and follow-up without running a broad catalog query. Otherwise it
   resolves matching category/brand IDs and passes the normalized intent to
   `buildProductSearchPipeline`. The shared pipeline escapes user-derived
   search terms before using regex, applies available price/color/size/category
   filters, matches `stock > 0`, calculates effective sale price, and limits
   this request to five results.
10. **The API returns a small product projection.** Results are mapped to
    `_id`, `title`, effective `price`, first `image`, and `hasOptions`. The API
    does not return the full product document. If an applicable search finds no
    in-stock product, it returns an empty `products` array and tells the
    shopper that no in-stock match was found.
11. **The widget renders the response.** The store appends the assistant reply,
    follow-up, and returned products to its in-memory message list. React
    renders reply text as text (not injected HTML). Product links use the
    storefront's `/product-details?product_id=...` route. Products with color
    or size choices link to the detail page; products without options can use
    the existing cart store. A 401 from the cart request navigates the shopper
    to `/login`.

## Configuration and local setup

1. Install the repository dependencies if they are not installed:

   ```powershell
   npm install
   npm --prefix client/ecommerce install
   ```

2. Set `GEMINI_API_KEY` in the backend root `.env` file. Optionally set
   `GEMINI_MODEL`; otherwise the service uses its default model. Do not put
   either value in a `VITE_*` variable, frontend source file, or committed file.
3. Configure the normal MongoDB connection and start the backend and storefront
   using the repository's existing development commands. The backend must be
   able to reach both MongoDB and Google's Generative Language API.
4. Open any storefront route and use **Ask an advisor**. Try a catalog-specific
   question with a BDT budget, then a follow-up that adds a preference.

The advisor uses existing product fields: `title`, `sort_description`,
`description`, `color`, `size`, `price`, `discount_price`, `is_discount`,
`stock`, `category_id`, and `brand_id`. Existing products need no migration.
The current model does not have structured `instrument_type`, `skill_level`,
`genres`, or `best_for` fields, so those are not reliable search filters.
Adding those fields would also require admin create/edit inputs and populating
the catalog before they could improve recommendations.

## API contract

### Request

`POST /api/v1/ai-advisor`

```json
{
  "message": "I am a beginner looking for a guitar under 15000 BDT",
  "history": [
    { "role": "user", "content": "I like acoustic music." },
    { "role": "assistant", "content": "What is your budget?" }
  ]
}
```

`history` is optional and defaults to an empty array. The server independently
validates its length and each item; callers cannot use it to provide system
messages or change the server prompt.

### Successful response

```json
{
  "success": true,
  "message": "Advisor response generated.",
  "data": {
    "reply": "A guitar can be a versatile first instrument.",
    "followUp": "What kind of music do you enjoy?",
    "products": [
      {
        "_id": "product-id",
        "title": "Catalog product",
        "price": 14900,
        "image": "product-image.jpg",
        "hasOptions": false
      }
    ]
  }
}
```

The response uses the effective discount price when the product has a valid
active discount. `hasOptions` indicates whether the product has color or size
choices and controls whether the widget shows **Add to cart** or **Choose
options**.

### Errors and empty results

| Condition | HTTP status | Behavior |
| --- | ---: | --- |
| Empty/oversized message or invalid history | 400 | Returns a validation message; Gemini and MongoDB are not called. |
| Advisor rate limit exceeded | 429 | Rate limiter response; wait for the window to expire. |
| Missing/rejected server Gemini credentials or provider throttling | 503 | Returns a safe configuration/availability message. |
| Provider request timeout | 504 | Returns a timeout message. |
| Provider unavailable or malformed model output | 502 | Returns a safe temporary/invalid-response message. |
| Unexpected database or server error | 500 | Logs a server-side error and returns a generic message. |
| No matching in-stock product | 200 | Returns the conversational response and `products: []` with a no-match explanation. |

## Security, privacy, and limits

- The Gemini API key stays in the backend environment and is sent in the
  provider request header.
- The chat endpoint is public, rate-limited to 15 requests per IP per 15
  minutes, and request bodies are subject to the application's JSON body limit.
- Message length is capped at 300 characters. History is capped at six items
  and 500 characters per item. The provider call has a 15-second timeout.
- Gemini receives the current and recent conversation text plus public
  category/brand labels. It does not receive product documents, prices, stock,
  customer data, carts, or orders.
- `store: false` is sent in the provider request, but this is not a guarantee
  about all provider-side processing or retention. Review Google's current
  terms and privacy documentation before production use.
- Do not enter personal, account, health, or payment information in the chat.
- The prompt is a safeguard, not a guarantee that generative output is always
  correct. Verify product specifications and availability on the product page.
  The product cards themselves are restricted to MongoDB results.
- Product catalog quality determines recommendation quality. Keep titles,
  descriptions, category/brand assignment, prices, options, and stock current.

## Verification

Run the advisor-specific backend tests:

```powershell
node --test test/aiAdvisor.test.js test/aiAdvisorController.test.js
```

Run the full backend suite and storefront checks:

```powershell
npm test
npm --prefix client/ecommerce run lint
npm --prefix client/ecommerce run build
```

The tests mock Gemini and MongoDB; they do not consume API quota or verify a
live provider key. For a live smoke test, configure the backend key, start the
application, send a short catalog-specific prompt, and confirm in browser
developer tools that:

1. the browser calls only `/api/v1/ai-advisor` and never receives the Gemini
   key;
2. the response contains only actual product records and no more than five
   recommendations;
3. out-of-stock products are absent and no-match requests return an empty list;
4. follow-up messages use recent history; and
5. a product with options links to its detail page while a simple product's
   cart action follows the normal login/cart flow.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Advisor says it is not configured | Set `GEMINI_API_KEY` in the backend root `.env`, then restart the backend. Never expose it in the storefront. |
| Advisor reports a temporary provider error | Check outbound access to Google's API, provider status/quota, `GEMINI_MODEL`, and server logs. The public response intentionally omits provider internals. |
| No products are shown | Check that the catalog has matching titles/descriptions/categories and that matching products have `stock > 0`. The feature will not show out-of-stock items. |
| Product options do not appear in chat | The widget sends option-bearing items to the product detail page so shoppers can select an actual color/size. |
| Chat loses its previous messages | Conversation state is intentionally in memory only; refresh or a new conversation resets it. |
