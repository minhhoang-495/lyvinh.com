# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Retail shoppers:** Vietnamese households buying towels for daily use (face, hair, bath, back-scrub towels). They browse the site, then order by phone or Facebook.
- **Gift buyers:** people buying boxed gift sets for occasions such as 20/10 (Vietnamese Women's Day) and 20/11 (Teachers' Day).
- **Wholesale and trade buyers:** shops, spas, hotels and distributors evaluating Lý Vinh as a supplier.
- **Brand and heritage audience:** press, partners and visitors interested in the Phùng Xá weaving village and the brand's story.

## Product Purpose
The site introduces Khăn bông Lý Vinh (Công ty TNHH Dệt May Lý Vinh), a towel-weaving business in the Phùng Xá craft village (formerly Mỹ Đức district, now Hồng Sơn commune, Hà Nội). It presents the product range and the brand story, and turns interest into contact by phone, email or Facebook. Success is a visitor who trusts the brand enough to get in touch or order.

## Positioning
The primary promise is that Lý Vinh towels are **gentle on every skin** ("Thân thiện với mọi làn da"): soft, clean, carefully chosen materials that are kind to sensitive skin. Supporting it, and true only of Lý Vinh:
- Woven in Phùng Xá, a village weaving since 1929; the brand was founded in 2004 by Mr. Hoàng Đức Vinh.
- The back-scrub towel (khăn kì lưng) is 100% handwoven from ramie yarn (sợi gai) on looms restored by Lý Vinh. It is the first model of the handwoven line; more will follow.

## Operating Context
Visitors arrive mostly on phones. There is no cart or checkout: orders and enquiries go through phone (0984 732 676, 0978 438 833), email and the Facebook page "Khăn bông Lý Vinh". Gift demand peaks around 20/10 and 20/11.

## Capabilities and Constraints
- Static HTML/CSS/JS site with no build step, deployed on Netlify from `main`. Pages: home (`index.html`), products (`san-pham.html`), story (`cau-chuyen.html`).
- Strict Content-Security-Policy in `netlify.toml`: only same-origin scripts, images, fonts and media; no inline scripts; no third-party requests. Fonts are self-hosted.
- **No online ordering.** The site must stay informational until the business completes the e-commerce notification required by the 2025 E-commerce Law and Decree 248/2026/NĐ-CP. Any form that collects customer data needs a stated purpose and a consent checkbox (2025 Personal Data Protection Law).
- The story page's scroll-drawn sketch effect must be kept. Its images (`assets/sk-*.webp`) encode ink density in the red channel and draw order in the green channel, rendered in WebGL with a 2D canvas fallback; replacing a sketch means regenerating both channels.
- Site copy is in Vietnamese.

## Brand Commitments
- The logo (`assets/logo-black.webp`, `assets/logo-white.webp`) is a fixed asset.
- The scroll-drawn sketch effect on the story page stays.
- Voice: warm, respectful of craft and tradition, plain-spoken (current copy speaks of "chữ Tâm", patience and care).

## Evidence on Hand
- Real photography and video: `assets/hero.webp`, `assets/hero-v2.mp4`, `assets/loom.webp`, `assets/kiluung-1.webp`, `assets/kiluung-2.webp`, `assets/kiluung-cutout.webp`.
- Product facts: `cong-cu/san-pham.json` is the source for lines, models, sizes, weights, composition, colours and photos (from the Description file in the owner's product Drive folder). Only the handwoven line is handwoven; the other towels are not.
- No testimonials, customer logos, certifications, prices or sales figures exist on the site. Do not invent them.

## Product Principles
1. Gentleness first: every surface should make the softness and skin-kindness of the towels felt and believable.
2. Ground claims in the real village, the real people and the real yarn, never in generic "premium" language.
3. Make contact easy: phone, Facebook and email are the conversion path, so they stay obvious on every page.
4. Serve the household shopper first without shutting out gift and trade buyers.
5. Stay within the legal line: informational, no ordering flow, no data collection without consent.
