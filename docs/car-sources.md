# Car catalog sources and image terms (private, not shown on the site)

Status date: 2026-12-28. Branch work/overhaul-1, PR #1.

## Catalog status

- Car rows are not in the repo yet. No car has been added with specs from an official page in this pass, so there are 0 cars per brand so far.
- Target: up to 20 cars per brand, 25 brands (see the brand list in the PR).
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
| All other brands | not checked yet | - | Keep placeholder. |

Rules applied: no Creative Commons (CC-BY, CC-BY-SA) images, no hotlinking, no generated photos, no bypass of logins or bot checks. Images that are downloaded must be converted to webp, about 1280 px wide, and stored in frontend/public/images/cars.

## Existing site images

The repo has 13 byte-identical duplicate image pairs listed in PR #1. They are not deleted. Deleting them needs the member's explicit yes.
