# Car catalog sources and image terms (private, not shown on the site)

Status date: 2026-12-28. Branch work/overhaul-1, PR #1.

## Catalog status

- Seed file: backend/supabase/seed/cars-catalog.json. Checked by backend/scripts/load-cars-catalog.mjs (dry run only; no write mode yet) and backend/tests/carCatalogSeed.test.js. Nothing has been loaded into any database.
- Cars in the seed so far: BYD 3 (Dolphin Surf, Sealion 6 EV, Sealion 6 DM-i). Real counts only; no padding.
- Target: up to 20 cars per brand, 27 brands (see the brand list in the PR). Most brands are still not started.
- Model year: the Egypt pages and the brochure do not print a model year. The seed uses 2026 (the Egypt launch year) and marks it "Confirm" per car.
- Section choice: all three BYD cars are in "Electric/Hybrid" (powertrain-based section, our choice; not from a source).

### Per-car sources (read 2026-12-28)

| Brand | Model | Spec source (opened) | Specs read | Egypt sold (source) | Price EGP | Price source and date | Image |
|---|---|---|---|---|---|---|---|
| BYD | Dolphin Surf | Official BYD Egypt brochure PDF: https://www.byd.com/material/byd-site/eg/product/brochure/BYD%20Dolphin%20Surf%20-%20Brochure.pdf | Power 75 hp, torque 135 N·m, battery 38.88 kWh, WLTP 300 km, boot 230 L, dimensions. Not shown: 0-100, top speed, drivetrain. | Yes, Egypt launch Feb 2026 (https://ellaithy.com.eg/en/?p=61030) | Empty. Ellaithy (15 Feb 2026) gives a launch price of 849,900 and a "listed official" price of 949,900 for the 2027 model. Sources disagree, so no price. | - | Placeholder (BYD login) |
| BYD | Sealion 6 EV | Official BYD Egypt page: https://www.byd.com/en-eg/electric-cars/sealion-6 | Range up to 500 km WLTP, battery 87.0 kWh, boot 552 L (1,440 L), 19-inch wheels. Not shown: power, torque, 0-100, top speed. | Yes, Egypt launch Feb 2026 (Ellaithy, above) | 1,549,900 (February 2026 launch price, stale) | https://ellaithy.com.eg/en/?p=61030, article 15 Feb 2026, read 2026-12-28 | Placeholder (BYD login) |
| BYD | Sealion 6 DM-i | Official BYD Egypt page: https://www.byd.com/en-eg/hybrid-cars/sealion-6 | Battery 18.3 kWh, electric range from 70 km, combined range up to 1,080 km, fuel 6.4 L/100 km, 0-100 5.9 s (AWD label), boot 425 L (1,440 L). Not shown: power, torque, top speed. | Yes, Egypt launch Feb 2026 (Ellaithy, above) | 1,749,900 (DM-i Ultra, February 2026 launch price, stale) | https://ellaithy.com.eg/en/?p=61030, article 15 Feb 2026, read 2026-12-28 | Placeholder (BYD login) |

Egypt price checks that did not give a usable BYD price: YallaMotor Egypt BYD price page (updated 29 Dec 2026, https://egypt.yallamotor.com/new-cars/byd/prices) does not list Dolphin Surf, Sealion 6 EV or DM-i.

### Not added yet (no verified spec or price)

- Jetour X95: YallaMotor Egypt price page (updated 29 Dec 2026) gives 1,479,000 (Elegance) and 1,800,000 (Premium), VAT included. Official spec page returned 404 (https://jetourglobal.com/faqs/detail-7481.shtml), so no spec is verified and the car is not in the seed.
- Jetour X70 Plus and Dashing: global spec pages had no spec table. Not added.
- Jetour T2: no official spec page found. Not added.
- Mercedes-Benz C-Class and GLC, BMW 3 Series and X3: Egypt aggregator search results only (prices conflict: for example the C 180 shows 2,350,000 on one site and 3,100,000 to 3,650,000 on another; the X3 shows 4,350,000 on one site and "Price Coming Soon" on another). No official spec pages were opened yet and no price was taken from them. Not added.
- Changan, GAC, Lynk & Co and others: not started.
- Rule: specs only from official manufacturer pages opened and read. Each car gets its source URL here. Prices only from an official source; otherwise the price stays empty and shows as not available.
- Egypt availability is not verified for any brand in this list and must be checked before the catalog is published.

## Official source pages that blocked automated reading

- Porsche newsroom (presse.porsche.com): refused access (HTTP 403).
- Tesla legal page (tesla.com/legal): server error (HTTP 502).
- Mercedes-Benz media site: the page is reachable, but the terms link is in a separate page that was not read.

## Image terms per brand

| Brand | Media centre | Result | Use on the store site |
|---|---|---|---|
| Audi | audi.com media center | Terms: "Using the provided content for advertising is not allowed." No credit line, no login, free for press and personal use. | Not allowed for a sales site. Keep placeholder. Needs written permission. |
| BMW | newsroom.bmwgroup.com (EMEA) | Terms page not read. | Not verified. Keep placeholder. |
| Mercedes-Benz | media.mercedes-benz.com | Terms not on the page; linked terms not read. | Not verified. Keep placeholder. |
| Porsche | presse.porsche.com | Blocked (403). | Not verified. Keep placeholder. |
| Tesla | tesla.com/legal | Blocked (502). | Not verified. Keep placeholder. |
| BYD | media.byd.com | "Log in is required to download assets." Terms link (byd.com/eu/terms-of-use) not read. | Not allowed without login. Keep placeholder. Needs the brand's written permission. |
| Jetour | No Jetour media centre found in search. Photos seen only on press-release wire pages. Jetour PR contact listed on those pages, not read as a terms source. | Not cleared. | Keep placeholder. |
| All other brands | not checked yet | - | Keep placeholder. |

Rules applied: no Creative Commons (CC-BY, CC-BY-SA) images, no hotlinking, no generated photos, no bypass of logins or bot checks. Images that are downloaded must be converted to webp, about 1280 px wide, and stored in frontend/public/images/cars.

## Existing site images

The repo has 13 byte-identical duplicate image pairs listed in PR #1. They are not deleted. Deleting them needs the member's explicit yes.
