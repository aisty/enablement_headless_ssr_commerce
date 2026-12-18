# Next steps: homework

You now have a working Coveo Headless commerce storefront. This homework adds five features to it. Each one makes you use a part of Headless you have only read about so far.

- **Deadline:** _Dec 24, 2026_
- **Submit:** _Create a PR on Github and send a link to your trainer_
- **Before you start:** read [COVEO_HEADLESS_GUIDE.md](COVEO_HEADLESS_GUIDE.md). It explains engine definitions, controllers, providers and static state, and it has step-by-step recipes for adding a controller and a recommendation slot.

Work in your own Coveo organization, not the shared training one (see the checklist at the end).

---

## General rules

These apply to every task and are part of the grade.

- **Server-side rendering must keep working.** Reload each page you changed and open _View page source_: the products, text and prices must be in the HTML, not only added later by the browser.
- **Handle the moment before hydration.** On the server and right after the page loads, a hook's `methods` is `undefined`. Use `methods?.something()` and render from `state`. Never write `methods!.`.
- **Put each component in the right provider.** A hook only works inside a provider whose engine supports that controller. In your PR description, say which provider each new component is in and why.
- **Don't commit secrets.** `.env` stays out of git, but add your orgId, trackingId, and recommendation slots in `.env.example`.
- **`npm run lint` passes** with no errors.
- **One PR (or one commit) per task**, with a short description: what you built and which controllers you used. Put the test steps for each task in the submission checklist at the end.

---

## Task 1: Build a proper product page (PDP)

### Goal

Replace the placeholder at [app/product/page.tsx](app/product/page.tsx) with a real product detail page. Today it only prints the ID, name and price from the URL and sends a product-view event.

### Requirements

- The page shows, at minimum: **image, name, brand, price, description**, and an **Add to Cart** button. - done
- If the product has a promotional price lower than the regular price (`ec_promo_price`), show both, with the regular price struck through. - done, configured the ec_promo_price in Coveo Fields
- Show a breadcrumb from the product's category (`ec_category`), starting with a link to Home. - done, link to homepage only, no link to categories, as this was not requested
- The data is fetched **on the server**, so a hard reload of `/product?id=…` renders the full page without relying on the URL's `name` and `price` values. - done, kept the name and price in the url, query made only using product id
- A missing or unknown `id` shows a clear "Product not found" message with a link back to the store. The page must not crash. - done. add a product not found page
- The **product-view event** is still sent exactly once per page view. - done
- Adding to cart from the PDP updates both the store's cart and the Headless cart, the same way the product cards do. - done. tested with page reload. add cartAction event is triggered
- The layout works on mobile (one column) and desktop (image and details side by side). - done

### Hints

- This demo has no product database. One way to get the product's details is to search for it through Coveo on the server and keep the result whose `ec_product_id` matches. Think about what to search for so the right product is in the first page of results.
- [components/product-view.tsx](components/product-view.tsx) already sends the event. Keep using it, inside the `StandaloneProvider`.
- [components/cart/add-to-cart-button.tsx](components/cart/add-to-cart-button.tsx) is sized for product cards. You may need a larger version for the PDP without changing how the cards look.
- Product cards build the PDP link in [components/product-button-with-image.tsx](components/product-button-with-image.tsx). Product names can contain `&` or `#`. Check that those links still work.

### Implementation

How it works

- Server-side lookup (lib/fetch-product.ts): the server searches Coveo with the product ID as the query and keeps only the result whose ec_product_id
  matches exactly. Searching by exact ID returned only that product; searching by name returned other products too, which is why I search by ID. The
  page and the browser-tab title share one lookup.
- Page (app/product/page.tsx): shows the image, brand, name, price, description and Add to Cart. Prices are formatted in your configured currency. A
  promo price shows in red next to the struck-through regular price. The breadcrumb comes from ec_category: Home / Canoes & Kayaks / Kayaks / Sports
  Kayaks / product name. Category levels are plain text because there are no category pages to link to. The layout is one column on mobile and two
  side by side from the md breakpoint.
- Product not found (app/product/not-found.tsx): a missing ID, an unknown ID or a Coveo error returns a 404 page with a "Back to the store" button.
- Only id is read from the URL. name and price are ignored.
- Add to Cart: the existing button gets a size="lg" option (full width, blue, "Add to Cart"). Cards keep the default small grey "Add" button, so they
  look the same.
- Links: a new lib/product-url.ts builds PDP links with URLSearchParams, so & and # in names are encoded. I used it in the product cards and also in
- Add to Cart: the existing button gets a size="lg" option (full width, blue, "Add to Cart"). Cards keep the default small grey "Add" button, so they look the same.
- Links: a new lib/product-url.ts builds PDP links with URLSearchParams, so & and # in names are encoded. I used it in the product cards and also in components/instant-product.tsx (the search-box suggestions), which
  had the same problem.

Verified

- Server rendering: a hard reload of /product?id=SKKP_556F_WH has the breadcrumb, brand, name, price, button and description in the HTML. Adding a fake name and price to the URL changes nothing.
- Unknown IDs: /product, ?id=NOPE_123, ?id=%26%23 and a partial ID all return the 404 page.
- Events: each page load sends exactly one ec.productView with the Coveo data, including after a reload.
- Add to Cart: the badge goes from 0 to 1, the cart cookie holds the product, and Headless sends ec.cartAction.
- Card click: clicking a card on /search?q=kayak opens the right PDP.
- Encoding: a name like Rock & Roll #1 survives the round trip.

Test products:

- http://localhost:3001/product?id=WSLB_CF04_YL&name=Eco-Tour+SUP+Adventure&price=749.99 - promo price and special chars in name ( ' and "" )
- http://localhost:3001/product?id=NXPDLS_DEC6_GN&name=Adventure+Glide+%26Paddleboard&price=1249.99 - & in name
- http://localhost:3001/product?id=AMPDLI_72E7_WH&name=Fitness+Wave+%23Paddleboard&price=374.99 - # in name
- no promo price product: http://localhost:3001/product?id=VASTM_3AFE_MC&name=EcoCommute+Essential+Backpack&price=89.99

Url encoding is working fine
Also modified the cart to display the discounted price, if available

## Task 2: Add a recommendation slot to the PDP

### Goal

Show a carousel of related products (for example "Frequently viewed together") below the product details on the PDP.

### Requirements

- A new recommendation slot is created in your organization's **Merchandising Hub**, with a strategy that uses the current product.
- The slot ID is added to `.env` as a new `NEXT_PUBLIC_COVEO_SLOT_ID_…` variable and to [lib/recommendations.ts](lib/recommendations.ts).
- The carousel appears below the product details and reuses the existing carousel component.
- **The recommendations depend on the product being viewed**: two different products show different recommendations.
- If the slot returns no products, nothing is shown (no empty heading).
- Clicking a recommended product sends a click event and opens that product's PDP.
- **Write-up (½ page, in your PR description):** explain how you passed the current product to Coveo and what trade-offs your approach has.

### Hints

- Follow section 4.5 of the guide to add the slot. `<RecommendationSlots slots={[...]} url="/product" />` renders it.
- The hard part is "depends on the product being viewed." In this project's Headless version, `defineRecommendations` takes a `productId` option when the slot is **declared**, not when the page is requested. Read the [recommendations docs](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/build-product-discovery-interfaces/build-recommendation-interfaces-ssr.md) and choose an approach. Several are valid. Justify yours.

### How it works

1. Define a new slot in Merchandising Hub, for PDP, the id is stored in the env file as requested
2. Created a Recommanded Products Model
3. Associated with the model with the query pipeline

As there are just a few actions, the recommandations might not work as expected, for the moment.

### Implmentation

fetchStaticState accepts { enabled: true, productId } for each slot on every request. Headless merges that over the options set when the slot was declared and sends it to Coveo as context.product.productId. On the client, the React provider re-sends the same productId when it takes over, so the client-side controller stays tied to the same product. No workaround was needed.

Passing the current product to Coveo. The PDP reads id from the URL, loads the product, and renders <RecommendationSlots slots={["viewedTogetherPdp"]} productId={…} />. That passes productId down to recommendationEngineDefinition.fetchStaticState({ controllers: { viewedTogetherPdp: { enabled: true, productId } } }). In Headless 3.24 each slot definition merges these per-request options over the options it was declared with. The controller sends the product as context.product.productId, and buildProviderWithDefinition re-sends state.productId when the page hydrates. The slot is declared once, with no product, and the product is supplied on each request.

Alternatives considered. (1) Declaring a controller per product at definition time doesn't work for a catalog that changes at runtime, and Headless rejects two controllers with the same slot ID. (2) Rendering an empty slot on the server and calling refresh() on the client with the product loses server rendering, adds a second round trip and causes layout shift. (3) Building a separate engine for each request duplicates the shared engine setup.

Trade-offs. The product ID applies to every slot in the same RecommendationSlots call, so mixing seeded and unseeded slots means two calls. The recommendations are a second Coveo request next to the product lookup. Suspense keeps it from blocking the details, but it's still extra latency per PDP. The approach depends on per-request productId support in Headless ≥ 3.x and would need revisiting on a downgrade. The page is force-dynamic, so nothing is cached and every PDP view hits Coveo.

---

## Task 3: Add recent searches to the search box

### Goal

When a visitor clicks into the empty header search box, show their last few searches so they can run one again with a single click.

### Requirements

- Clicking into the **empty** search box shows up to **5** recent searches, newest first, with no duplicates.
- Clicking a recent search runs it and opens the search page.
- A **Clear** link empties the list.
- **The list survives a page reload and navigation between pages.**
- Once the visitor starts typing, the existing suggestions and instant products are shown instead.
- The list is never rendered differently on the server and in the browser (no React hydration warnings in the console).

### Hints

- Use `defineRecentQueriesList`. Follow section 4.1 of the guide to add a controller. It works with the standalone engine that drives the header search box in [components/search-box.tsx](components/search-box.tsx).
- Its state has `queries`, and its methods include `executeRecentQuery(index)`, `clear()` and `updateRecentQueries(queries)`.
- The controller keeps the list in memory only, so it is lost on every page load. You need to store it somewhere (a cookie or `localStorage`) and give it back to the controller. A cookie can be read on the server and passed as initial state in [lib/fetch-coveo-static-state.ts](lib/fetch-coveo-static-state.ts). `localStorage` can only be read in the browser. Pick one and explain why in your PR.
- Check what happens after `executeRecentQuery()`: does the header box redirect to `/search` the same way submitting does?

---

## Task 4: Result summary and "no results" state

### Goal

Tell visitors how many products they are looking at, and show something helpful when nothing matches.

### Requirements

- Above the product grid on the **search page, listing pages and the home page grid**, show a summary such as **"Showing 31–60 of 420 products"**.
- On the search page, include the query: "Showing 1–30 of 52 results for **kayak**".
- When there are no results, replace the grid, sort and pagination with a **"no results" message** that:
  - repeats the query,
  - suggests what to try next (check the spelling, use fewer words, remove filters),
  - shows a **Clear filters** button if facets are selected,
  - shows a link back to the home page.
- When a request fails (for example the API is unreachable), show an error message instead of an empty page.
- The summary and the "no results" state are both in the server-rendered HTML.

### Hints

- `defineSummary()` is already in [lib/commerce-engine-config.ts](lib/commerce-engine-config.ts), and `useSummary` is already exported from [lib/commerce-engine.ts](lib/commerce-engine.ts). You don't need to add a controller for the summary.
- `useSummary().state` includes `firstProduct`, `lastProduct`, `totalNumberOfProducts`, `hasProducts`, `isLoading` and `hasError`.
- Write one component and reuse it on all three pages. For the query, look at what `useSearchBox` or `useParameterManager` can tell you, and remember that listing pages have no query.
- For **Clear filters**, look at `defineBreadcrumbManager`, or at the facet controllers you already have.

### Implementation

- components/product-results.tsx: one component that all three pages now use in place of their separate sort, grid and pagination blocks. It shows one of three things:
  - Summary, sort, grid and pagination when there are products. On the search page the summary includes the query, which I read from useSummary().state.query. Listing pages don't have that field, so they just say "products".
  - "No results" panel when nothing matches. It repeats the query and suggests checking the spelling, using fewer words, or removing filters. The spelling and fewer-words tips only appear when there's a query. It shows Clear filters when facets are selected, plus a link back to the home page.
  - Error panel when the request fails, with Try again and a home-page link.
  - lib/commerce-engine-config.ts and lib/commerce-engine.ts: added the breadcrumb manager controller (breadcrumbManager: defineBreadcrumbManager()) and exported useBreadcrumbManager. It tells the panel whether any filters are selected and clears them all.
  - app/page.tsx, app/search/page.tsx, app/listing/[slug]/page.tsx: now use <ProductResults />. The home page keeps its "All products" heading.

---

## Task 5: Add a "Backpacks" listing page with merchandising rules

### Goal

Add a new listing page that shows only backpacks, and control the order of its products with merchandising rules instead of code.

### Requirements

- A new product listing page is created in your organization's **Merchandising Hub**, with its own URL (for example `https://sports.barca.group/backpacks`).
- The page shows **only backpacks**: no other product type appears on any page of results.
- The **AdventurePro Backpack** is always the **first** product, whatever the sort's default ranking would be.
- Backpacks made **for snowboarders** appear **high** in the list (right after the AdventurePro Backpack).
- **Ergonomic** backpacks appear **last** in the list.
- The ordering is done in the Merchandising Hub, not in code: the app must not filter, sort or reorder products itself.
- The page is reachable from the header at `/listing/backpacks`, and its products are in the server-rendered HTML.
- The result summary and pagination from Task 4 work on this page too.

### Hints

- Follow section 4.2 of the guide. The code change is a single line in [lib/listings.ts](lib/listings.ts).
- Look at the product data first (for example `ec_category`, `ec_name`, `ec_description`) to decide which field identifies a backpack, a snowboarding backpack and an ergonomic one. Check that each rule matches the products you expect, and only those.
- In the listing page configuration, look at the difference between the rules that **select** products and the rules that **rank** them: pinning a product, boosting a group of products, and burying a group of products.
- Rules are applied to the default sort. Check what happens to your ordering when the visitor changes the sort, and mention it in your PR.
- After publishing a change in the Merchandising Hub, it can take a short while before the API returns the new order.

---

## Submission checklist

Copy this checklist into your PR submission (the README of your repository, or the message with your link) and fill it in.

### Setup

- [ ] **Organization ID and tracking ID updated.** `.env` uses **your own** organization's ID, access token and tracking ID, not the training values.
  - How to check: open the Network tab, run a search, and confirm the request URL contains your organization ID and the analytics events carry your tracking ID.
- [ ] **Trainer invited to your organization.** In the Coveo Administration Console, invite _ndixit@coveo.com_ as a member of `Administrator` group.
  - How to check: the trainer confirms they can open your organization.
- [ ] Every new Merchandising Hub item (listing pages, recommendation slots) is published, and its ID is in `.env.example`.
- [ ] `npm run lint` passes, and `npm run build` succeeds.

### Features

For each task, tick the box and write **step-by-step instructions I can follow to test the feature in your app**: which page to open, what to click or type, and what I should see. Cover every requirement listed in the task, including the edge cases (for example an unknown product ID, an empty result, or a reload). If a step needs the browser's DevTools (to see an analytics event or a request), say which tab to open and what to look for.

I will test your submission by following your steps only, so anything you don't describe can't earn marks.

- [x] **Task 1: product page**

  - How to test:

    1. Search for a product and click it. You should see the PDP page
       Use the following pages for testing:

    - http://localhost:3001/product?id=WSLB_CF04_YL&name=Eco-Tour+SUP+Adventure&price=749.99 - promo price and special chars in name ( ' and "" )
    - http://localhost:3001/product?id=NXPDLS_DEC6_GN&name=Adventure+Glide+%26Paddleboard&price=1249.99 - & in name
    - http://localhost:3001/product?id=AMPDLI_72E7_WH&name=Fitness+Wave+%23Paddleboard&price=374.99 - # in name
    - no promo price product: http://localhost:3001/product?id=VASTM_3AFE_MC&name=EcoCommute+Essential+Backpack&price=89.99

    2. Change the product id, from url to an invalid one, you should be displayed the product not found page

    Note: products list was updated locally and re-uploaded.

- [x] **Task 2: PDP recommendations** (plus the write-up)

  - How to test:
    1. Go to a PDP page, view the recomamndations
    2. go to another product, another type, from a different category, view the recommandations
    3. you may hit the same recommandations on multiple products as we do not have enough data to generate the correct ones
    4. ML model failed to start due to low data availability, so they are not used in the recommandations

- [x] **Task 3: recent searches**

  - How to test:
    1. After 7 searches with one duplicate (kayak, Shoe, board, paddle, surf, kayak, towel), the list was towel, kayak, surf, paddle, board. That's the
       newest 5 with no duplicates, all lowercased.
    2. After a reload, clicking into the empty box showed the same list.
    3. Clicking board opened /search?q=board and moved board to the top of the list.
    4. Typing ka hid the recent list.
    5. Clear emptied the list, and it stayed empty after a reload.

- [x] **Task 4: summary and no results**
  - How to test:
    1.  / │ Showing 1–30 of 1,064 products
    2.  /search?q=kayak&page=1 │ Showing 31–60 of 400 results for kayak
    3.  /listing/paddleboards?page=1 │ Showing 31–60 of 420 products
    4.  /search?q=zzqxqvv │ No results for "zzqxqvv", with tips, no Clear filters button
    5.  /search?q=kayak&f-ec_brand=ZZNoSuchBrand │ No results, with a Clear filters button
    6.  /listing/paddleboards?f-ec_brand=ZZNoSuchBrand │ No products found, with a Clear filters button
    7.  /search?q=kayak&page=1 │ Showing 31–60 of 400 results for kayak
    8.  /listing/paddleboards?page=1 │ Showing 31–60 of 420 products
    9.  /search?q=zzqxqvv │ No results for "zzqxqvv", with tips, no Clear filters button
    10. /search?q=kayak&f-ec_brand=ZZNoSuchBrand │ No results, with a Clear filters button
    11. /listing/paddleboards?f-ec_brand=ZZNoSuchBrand │ No products found, with a Clear filters button
    12. /listing/kayaks (a listing that doesn't exist) │ Error panel
- [x] **Task 5: Backpacks listing page**
  - How to test:
    1. Go to http://localhost:3001/listing/backpacks . The configurations are already done
    2. Asses that the data displayed is in the right format and ranking

---

## Useful links

- [COVEO_HEADLESS_GUIDE.md](COVEO_HEADLESS_GUIDE.md): how this codebase works and how to extend it
- [Headless commerce usage with SSR](https://docs.coveo.com/en/obif0156/)
- [Build recommendation interfaces (SSR)](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/build-product-discovery-interfaces/build-recommendation-interfaces-ssr.md)
- [Event tracking with Headless (SSR)](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/approaches-for-building-product-discovery-interfaces/headless-for-commerce/headless-commerce-usage-ssr/event-tracking-with-headless-ssr.md)
- [Authenticate commerce requests](https://docs.coveo.com/coveo-platform/commerce/build-commerce-interfaces/authenticate-commerce-requests.md)
- [Headless reference](https://docs.coveo.com/en/headless/latest/reference/)
