# Visit placements: Local Spotlight and Featured

Both placement types live in `content/placements.js` and reach the app through `/api/placements`. Changing one means editing that file and pushing to main. No App Store build is needed.

- **Local Spotlight** is a free monthly editorial pick. One shows at a time, with a cyan "Local Spotlight" badge. It is not advertising: no price, no promo text, no buttons.
- **Featured** is a paid placement. It gets a gold "Featured" badge plus "Sponsored", and can carry an optional promo line and one button. Up to 5 show (`FEATURED_SLOTS` in `lib/adPricing.ts`).

Order on the Visit tab is Featured, then the Spotlight, then the standard list. A placement only shows when its business matches the current search, category and Open filters. It is then removed from the standard list, so no business appears twice. Nothing else about the business changes: hours, links and maps stay the same for every listing.

## Rules

- `businessId` must be a `Place.id` in `data/places.ts`. A placement never adds a business to the directory.
- Dates are Eastern calendar days, inclusive on both ends. `startsAt: '2027-02-01', endsAt: '2027-02-28'` runs from midnight Feb 1 until midnight after Feb 28.
- Future entries stay on the server until their start day. You can schedule months ahead.
- A placement that ends reverts to a normal row by itself. Phones that cached it drop it at `expiresAt`, even offline.
- If two Spotlights overlap, the one with the later `startsAt` wins and the check script warns you.
- If a business is both Featured and Spotlight, it shows once, as Featured.
- Anything malformed is skipped, never half-shown. If the endpoint is down or returns garbage, every business shows as a standard listing.

## Images

Use only images you have permission to use: a photo you took, or one the business sent you. Don't use images from Google, Yelp or Facebook.

1. Save it as a JPG (photo) or PNG (logo), about 400×400 px and under 150 KB, in `public/visit/`, for example `public/visit/comedy-center-2027-02.jpg`.
2. Set `imageUrl: 'https://now.chadakoindigital.com/visit/comedy-center-2027-02.jpg'`.
3. Set `imageType: 'photo'` (cropped to fill the square) or `'logo'` (shown whole on a dark tile).

With no image, the card shows the business's category icon. Either way the layout doesn't shift.

## Schedule a monthly Local Spotlight

Add an entry to `SPOTLIGHTS`:

```js
export const SPOTLIGHTS = [
  {
    placementId: 'spotlight-2027-02',      // unique; month is a good pattern
    businessId: 'comedy-center',
    startsAt: '2027-02-01',
    endsAt: '2027-02-28',
    imageUrl: 'https://now.chadakoindigital.com/visit/comedy-center-2027-02.jpg',
    imageType: 'photo',
    shortDescription: "America's official museum of comedy, in the heart of downtown.",
  },
];
```

`shortDescription` is optional (up to about 110 characters, two lines on the card). Without it the card uses the listing's own description.

## Add a paid Featured listing

Add an entry to `FEATURED`:

```js
export const FEATURED = [
  {
    placementId: 'featured-labyrinth-2027-02',
    businessId: 'labyrinth-press',
    startsAt: '2027-02-01',
    endsAt: '2027-04-30',                 // match the paid term
    imageUrl: 'https://now.chadakoindigital.com/visit/labyrinth-logo.png',
    imageType: 'logo',
    promotionalText: 'Half-price lattes before 10 am, Tuesday through Friday.',
    ctaLabel: 'View Menu',                // View Menu | Visit Website | Book Now | Order Online | View Offer
    ctaUrl: 'https://www.labpressco.com/menu',
    displayPriority: 0,                   // higher shows first; ties rotate hourly
  },
];
```

`promotionalText`, `ctaLabel`/`ctaUrl` (both or neither, https only) and the image are optional.

The rate card's "spots left" count still comes from the bundled `data/featuredPartners.ts`. If you want that count to be right, also add `{ placeId: 'labyrinth-press' }` there. That part only takes effect in the next app build.

## Edit, pause or end one

- **Edit:** change the fields and push. Phones pick it up within about 10 minutes (the server cache) the next time the Visit tab loads.
- **Pause:** set `enabled: false`.
- **End early:** set `endsAt` to yesterday, or delete the entry. Keeping old entries with `enabled: false` leaves a record of past placements.

## Before you push

```sh
npm run check:placements                # what shows today
npm run check:placements -- 2027-03-01  # what shows on a given date
npm test
```

The check fails on an unknown `businessId` or a malformed entry, and warns about overlapping Spotlights or more than 5 active Featured. Push to main as usual. After the deploy, `curl https://now.chadakoindigital.com/api/placements` shows what phones will get.

## Previewing in a dev build

`lib/devVisitPreview.ts` has sample placements for the simulator. Set `DEV_VISIT.mode` to `spotlight`, `both`, `variants` or `long`, or long-press the "Visit Jamestown" title to cycle through them. `DEV_VISIT.expand` opens listings by id, and `DEV_VISIT.openOnLaunch` starts on Visit. None of it runs in production builds.

## Analytics

Collection is deferred. `lib/analytics.ts` defines the engagement events (expand, website, directions, menu, CTA, offer) and the UI already calls them, but `trackBusinessEvent` does nothing: no network, no storage, no identifiers. The privacy policy and the App Store "Data Not Collected" label stay accurate.

To turn it on later you'd need:

1. A place to count events. The app has no database today; Upstash Redis (Vercel Marketplace) with one counter per business, event and month is the smallest fit.
2. A rate-limited, validated `/api/events` endpoint, and a body for `trackBusinessEvent` that sends batched, anonymous events.
3. Impression tracking: "50% visible for one second, once per session". The Visit tab is a `ScrollView`, so this needs `onLayout` plus scroll-position math, or a switch to `FlatList` and `onViewableItemsChanged`.
4. Privacy updates: the privacy policy (`lib/legal.ts`) and the App Store privacy label (likely "Product Interaction, Not Linked to You").
5. A monthly report per business. Click-through rate = clicks ÷ impressions for the same placement and month.

Phone-tap tracking waits until businesses have phone numbers in `data/places.ts`.
