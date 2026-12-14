# Shop artwork brief (issue #12) — for Antigravity / Nano Banana

Goal: generate the 25 missing Shop item illustrations so they look like the 15 that already exist in `public/`.

## How to use this

1. In Antigravity, attach these 4 reference images from `public/` to every generation (they define the style):
   `rubberDuck.png`, `coffeeMachine.png`, `mechanicalKeyboard.png`, `officeChair.png`
   (optionally also `headphones.png` and `waterBottle.png` for more variety).
2. Paste the **Style prompt** below, then the item's **Subject** line from the table.
3. Generate 1:1 images. Save each result as the exact **File name** in the table into `docs/shop-art/raw/`.
4. Tell Claude when done. A script (`scripts/process-shop-art.py`) removes the background, centres the subject, resizes to 520x520 transparent PNG and writes it to `public/`.

## Style prompt (paste first, every time)

> Pixel-art game item icon, matching the attached reference images exactly in style: chunky visible pixels (about 64x64 logical resolution, upscaled with crisp nearest-neighbour edges, no anti-aliasing blur), a clean 1-pixel dark navy/black outline around the whole subject, 3-4 tone cel shading per color with a small bright highlight and a darker shade side, slightly saturated friendly palette (about 12-16 colors), light comes from the upper left. One single object, shown in a slight three-quarter front view, centred, filling about 80% of the square frame, with a small soft ground shadow under it when it stands on a surface.
> Background: perfectly flat solid pure magenta (#FF00FF), no gradient, no texture, no floor, no glow, no vignette, nothing else in the frame. The subject must not contain any magenta or pink tones.
> No text, letters, numbers, logos, watermarks or UI. Square 1:1 image.

## Negative prompt (if supported)

> photo, realistic, 3D render, smooth vector, gradient background, blurry, anti-aliased, text, watermark, multiple objects, hands, people, drop shadow on background, magenta in the subject

## Items

Fixed palette hints keep each product line recognisable. Tiered items (`1 -> 3` or `1 -> 6`) must read as an obvious upgrade in the same camera angle and color family.

### Energy (1)

| File name | Subject |
| --- | --- |
| `electricCollar.png` | A sleek smart wearable neck collar, matte graphite with a glowing green pulse stripe and a tiny step-counter display. Looks premium and futuristic. |

### Programming (2)

| File name | Subject |
| --- | --- |
| `codingMonitor.png` | A 27-inch widescreen monitor on a slim stand showing abstract syntax-highlighted code lines (colored blocks only, no readable text) on a dark editor theme. |
| `devLaptop.png` | A thin high-end developer laptop, open, aluminium body, screen showing a terminal and a code editor as abstract colored blocks, a faint cyan speed glow on the keyboard edge. |

### Soft Skills (6, tier 1 -> 6, increasing prestige)

| File name | Subject |
| --- | --- |
| `promptCards.png` | A small fanned stack of three blank-looking conversation prompt cards with speech-bubble icons, warm yellow and orange. |
| `conflictBook.png` | A hardcover book with a handshake icon embossed on the cover, teal cover, gold page edges. |
| `networkingPass.png` | A lanyard badge on a short ribbon with a generic person silhouette and a star, blue and white. |
| `toastmasters.png` | A vintage microphone on a small stand with a membership card leaning against it, red and silver. |
| `leadershipWorkshop.png` | A small flip-chart easel with an upward arrow and three connected circle nodes drawn on it, purple accents. |
| `executiveCoaching.png` | A polished leather portfolio and a gold fountain pen next to a small podium microphone, deep navy and gold, looks the most premium of the Soft Skills line. |

### Learning (6, tier 1 -> 6, increasing prestige)

| File name | Subject |
| --- | --- |
| `bookBundle.png` | A neat stack of three technical books tied with a strap, green, blue and orange spines with small abstract symbols. |
| `courseSubscription.png` | A tablet showing a video player with a big play button and a progress bar, with a small calendar-renewal badge on the corner. |
| `practicePlatform.png` | A browser-window style card with a code bracket icon `{ }`, a checkmark and a small trophy, dark blue with green accents. |
| `certVoucher.png` | A ticket-style exam voucher with a perforated edge, a ribbon seal and a checkmark, cream paper with a red seal. |
| `bootcamp.png` | A laptop beside a stack of notebooks and a small trophy-flag, an enrollment ticket sticking out, energetic orange. |
| `graduateCertificate.png` | A rolled diploma scroll with a ribbon and a small mortarboard cap on top, cream and gold, the most prestigious Learning item. |

### Lifestyle — Housing (3, tier 1 -> 3)

| File name | Subject |
| --- | --- |
| `sharedRoom.png` | A tiny single room cut-away (isometric-ish three-quarter box): one bed, one small desk with a lamp, a plain window. Muted brown and grey, slightly cramped. |
| `studioApartment.png` | A cut-away studio: neat bed, proper desk with a monitor, a small kitchenette and a plant. Warm and tidy, noticeably better than the shared room. |
| `modernCondo.png` | A cut-away modern condo with floor-to-ceiling windows showing a skyline, designer sofa, standing desk and plants. Bright and airy, clearly the top tier. |

### Lifestyle — Commute (3, tier 1 -> 3)

| File name | Subject |
| --- | --- |
| `busPass.png` | A transit pass card with a small bus icon and a magnetic strip, next to a tiny city bus, yellow and blue. |
| `usedCar.png` | A slightly dented compact hatchback, faded teal paint, one mismatched door, friendly and humble. |
| `electricVehicle.png` | A sleek modern electric car with a charging port glow and a small plug icon, glossy white with cyan lights. |

### Consumables (4, tier 1 -> 4)

| File name | Subject |
| --- | --- |
| `espressoShot.png` | A small white espresso cup with a dark shot and a golden crema on a saucer, tiny steam wisps. |
| `mindfulWalk.png` | A pair of comfortable sneakers on a short winding path with a couple of trees and a small leaf, calm greens. |
| `energyDrink.png` | A tall slim energy drink can with a lightning-bolt icon (no text), electric blue and neon yellow, condensation droplets. |
| `weekendGetaway.png` | A small suitcase with a travel tag, a pair of sunglasses and a plane ticket, sunny coral and sky blue. |

## Acceptance (Claude checks these after processing)

- Subject recognisable at 64px and 520px, readable on dark, light and glass themes (dark outline intact).
- No magenta fringe on edges, no leftover background.
- Same outline weight, pixel size and shading style as the existing set.
- Tiered lines read as an upgrade at a glance.
