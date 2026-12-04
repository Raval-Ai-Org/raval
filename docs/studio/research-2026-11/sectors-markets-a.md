# Sector × market notes (Round 10, T11), part A

Research date: 2026-12-02. One optional block per sector: for each market
group, what to show, the proof people there trust, local price and offer
habits, and the local cliché to avoid. Tier 1 groups first (North America,
UK & Ireland, Western Europe, Gulf, South Asia, Southeast Asia, East Asia,
Latin America). Method: platform and regulator help pages, published
marketing guides per region and the Round 9 sector research; these are
habits of the market, never stereotypes of people, and a brand's own look
and facts always win. Each field stays under 80 characters; the server sends
at most one line from one group (`sectorMarketLine`).

Keys: `show`, `proof`, `offer`, `avoid`.

```json
{"marketsFor": "restaurant", "markets": {
 "north-america": {"show": "Portions at the table, the line at the pass, takeout bags ready", "proof": "Google and Yelp ratings as shown, local press mentions", "offer": "Happy hour, lunch specials, online order discounts", "avoid": "Neon 'eat' signs and fake cheese pulls"},
 "uk-ireland": {"show": "Sunday roasts, pub tables, the chef's specials board", "proof": "Hygiene rating sticker, local press reviews", "offer": "Set lunch menus, midweek two-for-one, booking deposits", "avoid": "Forced cheeky puns on every post"},
 "western-europe": {"show": "Seasonal plates, terrace tables, the market produce behind a dish", "proof": "Guide listings actually held, producer names", "offer": "Menu du jour, lunch formulas, no heavy discounting", "avoid": "Tourist-trap flags and tricolour clichés"},
 "gulf": {"show": "Family tables, sharing platters, the majlis or private room", "proof": "Municipality hygiene grade, delivery app rating", "offer": "Iftar and suhoor sets, family bundles, delivery-app deals", "avoid": "Lanterns and crescents on non-Ramadan posts"},
 "south-asia": {"show": "Karahi and handi on the flame, full family tables, live counters", "proof": "Food authority licence, food blogger visits with permission", "offer": "Deals for two or four, buffet prices, iftar deals", "avoid": "Overdone fire effects and fake steam"},
 "southeast-asia": {"show": "Hawker-style counters, shared dishes, late-night tables", "proof": "Halal certificate where held, app ratings", "offer": "Bundle sets, payday promos, app vouchers", "avoid": "Generic tropical leaves on every frame"},
 "east-asia": {"show": "Counter seats, one signature bowl, the chef's precise hands", "proof": "Queue at opening, guidebook listing actually held", "offer": "Seasonal limited menus, set courses, lunch sets", "avoid": "Cherry blossom or lantern décor not in the venue"},
 "latin-america": {"show": "Grills, family Sunday tables, street-side counters", "proof": "Delivery-app rating, regulars named with permission", "offer": "Combos, menu del día, two-for-one weekdays", "avoid": "Sombrero and maracas clip art"}
}}
```

```json
{"marketsFor": "cafe", "markets": {
 "north-america": {"show": "Morning line, drive-thru cups, laptops at long tables", "proof": "Roaster named, Google rating as shown", "offer": "Loyalty stamps, seasonal drinks, app ordering", "avoid": "Latte art macro with nothing else in frame"},
 "uk-ireland": {"show": "Flat whites, window seats, dogs under tables", "proof": "Roaster and milk supplier named", "offer": "Loyalty cards, meal deals, reusable cup discount", "avoid": "Rainy-day mug clichés every week"},
 "western-europe": {"show": "Espresso at the bar, terrace chairs, pastries from the oven", "proof": "Bean origin, own bakery", "offer": "Breakfast formula, coffee and croissant price", "avoid": "Eiffel Tower or tourist icons"},
 "gulf": {"show": "Karak and specialty pours, drive-up service, late-night groups", "proof": "Roaster named, delivery-app rating", "offer": "Bundles with sweets, night menus, app delivery", "avoid": "Desert-dune backdrops for a city café"},
 "south-asia": {"show": "Chai on the stove, students at tables, evening snacks", "proof": "Busy evening tables filmed, food licence", "offer": "Chai and snack combos, student prices", "avoid": "Fake rain and nostalgia filters every post"},
 "southeast-asia": {"show": "Iced drinks, kopi pours, aesthetic corners people photograph", "proof": "App ratings, local creators visiting with permission", "offer": "Buy one get one, payday promos, member points", "avoid": "Overused tropical leaf props"},
 "east-asia": {"show": "Hand-drip bar, seasonal desserts, quiet corner seats", "proof": "Barista training named, seasonal menu", "offer": "Limited seasonal drinks, stamp cards", "avoid": "Excess pastel filters that hide the drink"},
 "latin-america": {"show": "Origin beans, the farmer link, merienda tables", "proof": "Farm or region named", "offer": "Combo with pan, weekday promos", "avoid": "Stock coffee-bean piles on burlap"}
}}
```

```json
{"marketsFor": "bakery-desserts", "markets": {
 "north-america": {"show": "Custom cakes cut open, cookie boxes, pickup counter", "proof": "Order lead times, real custom cake portfolio", "offer": "Pre-order holiday boxes, dozen pricing", "avoid": "Unicorn sprinkles on every product"},
 "uk-ireland": {"show": "Bakes on the counter, celebration cakes, sourdough loaves", "proof": "Hygiene rating, allergen labels", "offer": "Cake slice and tea, pre-order for occasions", "avoid": "Twee bunting everywhere"},
 "western-europe": {"show": "Morning bake, viennoiserie in trays, the baker's hands", "proof": "Flour and butter source, fresh daily", "offer": "Daily bake, occasion cakes by order", "avoid": "Tourist pastry clichés"},
 "gulf": {"show": "Celebration cakes, kunafa and sweets trays, gift boxes", "proof": "Made fresh daily, kitchen shown", "offer": "Eid and Ramadan boxes, corporate gifting", "avoid": "Gold sparkle overlays on everything"},
 "south-asia": {"show": "Mithai trays, bakery counters, birthday cakes", "proof": "Pure ghee or ingredients stated, freshness", "offer": "Per kilo pricing, Eid and Diwali boxes", "avoid": "Glossy fake mithai renders"},
 "southeast-asia": {"show": "Pandan and local flavours, kuih trays, cake boxes", "proof": "Halal certificate where held", "offer": "Festive hampers, bundle promos", "avoid": "Pastel overload hiding the texture"},
 "east-asia": {"show": "Precise cakes, seasonal fruit, neat boxes", "proof": "Seasonal limited runs, ingredients named", "offer": "Limited daily counts, pre-orders", "avoid": "Copying famous patisserie aesthetics"},
 "latin-america": {"show": "Tres leches, pan dulce, birthday tables", "proof": "Family recipe story, kitchen", "offer": "Por pedido orders, party sizes", "avoid": "Piñata clichés"}
}}
```

```json
{"marketsFor": "salon-barber", "markets": {
 "north-america": {"show": "Chair transformations, the stylist at work, booking screen", "proof": "Booking app reviews, real client before/after", "offer": "New client discount, memberships", "avoid": "Heavily filtered results"},
 "uk-ireland": {"show": "Cuts and colours in the chair, chat with the stylist", "proof": "Patch-test policy, client reviews", "offer": "Midweek offers, loyalty", "avoid": "Hair flips in slow motion"},
 "western-europe": {"show": "Natural colour, precise cuts, calm salon", "proof": "Stylist training, product brand used", "offer": "Package of cut and care, no hard discounting", "avoid": "Runway gloss that isn't the salon"},
 "gulf": {"show": "Ladies' salon privacy respected, bridal prep, barber fades", "proof": "Municipality licence, stylist named", "offer": "Bridal packages, Eid slots, home service", "avoid": "Showing women clients' faces without consent"},
 "south-asia": {"show": "Bridal and party makeup, keratin, barber chairs", "proof": "Real bridal portfolio with consent", "offer": "Bridal packages, deals before Eid and weddings", "avoid": "Skin-lightening edits"},
 "southeast-asia": {"show": "Colour trends, hair spa, barber fades", "proof": "Booking app reviews", "offer": "Bundles, member points", "avoid": "Over-smoothed skin filters"},
 "east-asia": {"show": "Precise cuts, perms, soft colour, before/after", "proof": "Stylist ranking within salon, portfolio", "offer": "First visit price, designer tiers", "avoid": "Copied idol photos"},
 "latin-america": {"show": "Colour and blowouts, barber culture, music in the shop", "proof": "Client reels with permission", "offer": "Combo cut and beard, weekday promos", "avoid": "Generic glam models"}
}}
```

```json
{"marketsFor": "gym-fitness-studio", "markets": {
 "north-america": {"show": "Members training, coaches cueing, class energy", "proof": "Coach certifications, member stories with permission", "offer": "Free trial week, no-contract memberships", "avoid": "Shirtless transformation ads"},
 "uk-ireland": {"show": "Classes, the weights floor at real busy times", "proof": "Coach qualifications, honest timetables", "offer": "January joining offers, no joining fee", "avoid": "Shouty 'new year new you'"},
 "western-europe": {"show": "Functional training, clean spaces, outdoor sessions", "proof": "Coach credentials", "offer": "Monthly flex memberships", "avoid": "American bodybuilding clichés"},
 "gulf": {"show": "Ladies-only hours, men's floor, Ramadan night sessions", "proof": "Coach licences, real members with consent", "offer": "Ramadan timings, summer deals, family plans", "avoid": "Revealing outfits in ads"},
 "south-asia": {"show": "Strength floor, ladies' timings, coaches", "proof": "Trainer certifications", "offer": "Quarterly and annual packages, couple deals", "avoid": "Before/after body claims"},
 "southeast-asia": {"show": "Group classes, Muay Thai, boutique studios", "proof": "Coach credentials, class counts", "offer": "Class packs, intro passes", "avoid": "Beach-body promises"},
 "east-asia": {"show": "Personal training, small studios, precise form", "proof": "Trainer certifications, member progress logs", "offer": "Trial session, monthly plans", "avoid": "Extreme body edits"},
 "latin-america": {"show": "Group energy, functional and dance classes", "proof": "Coach credentials, real members", "offer": "Monthly plans, bring a friend", "avoid": "Hyper-sexualised fitness posing"}
}}
```

```json
{"marketsFor": "clinic-doctor", "markets": {
 "north-america": {"show": "Doctor and patient talking, the real clinic", "proof": "Board certification, insurance accepted", "offer": "Insurance accepted, same-day visits", "avoid": "Stethoscope heart stock"},
 "uk-ireland": {"show": "Private GP rooms, short waits shown honestly", "proof": "Regulator registration, clinic inspection rating", "offer": "Clear private fees per visit", "avoid": "NHS logos or implied NHS links"},
 "western-europe": {"show": "Calm practice, specialist consultations", "proof": "Professional registration", "offer": "Fees by visit, insurance where valid", "avoid": "Overclaiming outcomes"},
 "gulf": {"show": "Doctors by name and specialty, family clinics", "proof": "DHA/DOH/MOH licence, insurance networks", "offer": "Insurance direct billing, home visits", "avoid": "'Best' or 'safest': not allowed"},
 "south-asia": {"show": "Specialist on duty, lab, pharmacy on site", "proof": "Medical council registration, qualifications", "offer": "Consultation fee shown, packages for tests", "avoid": "Cure promises"},
 "southeast-asia": {"show": "Clinic rooms, specialist, health screenings", "proof": "Ministry registration", "offer": "Screening packages, corporate panels", "avoid": "Miracle wording"},
 "east-asia": {"show": "Precise equipment, specialist consultations", "proof": "Specialist registration", "offer": "Health check packages", "avoid": "Celebrity endorsements"},
 "latin-america": {"show": "Family doctors, specialists, labs", "proof": "Professional registration number", "offer": "Consult price, insurance accepted", "avoid": "Fear-based posts"}
}}
```

```json
{"marketsFor": "dental", "markets": {
 "north-america": {"show": "Dentist with patient, aligner fitting, family visits", "proof": "DDS credentials, insurance accepted", "offer": "New patient exam specials, financing", "avoid": "Glowing white stock teeth"},
 "uk-ireland": {"show": "Private and NHS split clear, hygienist sessions", "proof": "GDC registration", "offer": "Monthly dental plans, interest-free finance", "avoid": "Celebrity smile references"},
 "western-europe": {"show": "Calm practice, preventive care", "proof": "Professional registration", "offer": "Prevention plans", "avoid": "Hard selling cosmetic work"},
 "gulf": {"show": "Smile design consultations, family clinics", "proof": "Licence, unedited before/after with consent", "offer": "Insurance billing, Eid smile packages", "avoid": "Edited before/after: banned"},
 "south-asia": {"show": "Implants, braces, clean chairs", "proof": "Dental council registration", "offer": "Packages and instalments", "avoid": "Exaggerated cures"},
 "southeast-asia": {"show": "Braces, scaling, family visits", "proof": "Registration, real cases with consent", "offer": "Braces instalments, promos", "avoid": "Celebrity smile copies"},
 "east-asia": {"show": "Precise implant planning, scans", "proof": "Specialist training", "offer": "Treatment plan pricing", "avoid": "Overly cosmetic filters"},
 "latin-america": {"show": "Smile makeovers, orthodontics, family care", "proof": "Professional registration", "offer": "Payment plans, free evaluation", "avoid": "Exaggerated veneer results"}
}}
```

```json
{"marketsFor": "skincare", "markets": {
 "north-america": {"show": "Texture on real skin, routine in a bathroom", "proof": "Ingredient %, dermatologist input actually held", "offer": "Bundles, subscribe and save", "avoid": "Poreless retouching"},
 "uk-ireland": {"show": "Real skin, honest texture, routines", "proof": "Ingredients, cruelty-free certification held", "offer": "Bundles, gift sets at Christmas", "avoid": "Medical claims the ASA bans"},
 "western-europe": {"show": "Minimal routines, pharmacy-style clarity", "proof": "Formulation and EU compliance", "offer": "Coffrets, refills", "avoid": "Hype language"},
 "gulf": {"show": "Sun and humidity routines, real skin tones", "proof": "Ministry registration, ingredients", "offer": "White Friday, Ramadan bundles", "avoid": "Whitening claims"},
 "south-asia": {"show": "Humidity and pollution care, many skin tones", "proof": "Ingredient lists, dermatologist actually involved", "offer": "Combos, Diwali and Eid sales", "avoid": "Fairness language"},
 "southeast-asia": {"show": "Lightweight layers, sunscreen in heat", "proof": "Halal and BPOM-type registrations where held", "offer": "Flash sales, 11.11, bundles", "avoid": "Whitening and brightening claims without basis"},
 "east-asia": {"show": "Step routines, texture, glass skin honestly", "proof": "Ingredient science, test results with method", "offer": "Sets, gifts with purchase", "avoid": "Poreless doll filters"},
 "latin-america": {"show": "Sunscreen culture, real skin tones", "proof": "Health authority registration", "offer": "Kits, buen fin and hot sale", "avoid": "Single beauty ideal"}
}}
```

```json
{"marketsFor": "cosmetics-makeup", "markets": {
 "north-america": {"show": "Swatches on many skin tones, tutorials", "proof": "Shade range shown on real people", "offer": "Bundles, value sets", "avoid": "Retouched skin under the product"},
 "uk-ireland": {"show": "Real application, shade matching", "proof": "Shade range, cruelty-free certification held", "offer": "Gift sets, 3-for-2", "avoid": "Misleading filters (ASA rule)"},
 "western-europe": {"show": "Natural makeup, effortless looks", "proof": "Formula and EU compliance", "offer": "Coffrets", "avoid": "Heavy glam as default"},
 "gulf": {"show": "Full glam, long wear in heat, bridal", "proof": "Wear tests with method", "offer": "Eid and wedding season sets", "avoid": "Filters on swatches"},
 "south-asia": {"show": "Shades for brown skin, bridal makeup", "proof": "Swatches on real skin", "offer": "Combos, festival sales", "avoid": "Fairness edits"},
 "southeast-asia": {"show": "Lip tints, humidity-proof base", "proof": "Swatches, halal where held", "offer": "11.11, live-selling deals", "avoid": "Overly pale models"},
 "east-asia": {"show": "Gradient lips, soft base, tutorials", "proof": "Swatches, texture close-ups", "offer": "Limited editions, sets", "avoid": "Copying idol visuals"},
 "latin-america": {"show": "Bold colour, many skin tones", "proof": "Swatches on real people", "offer": "Kits, hot sale days", "avoid": "Single skin tone"}
}}
```

```json
{"marketsFor": "fashion-apparel", "markets": {
 "north-america": {"show": "Fit on real bodies, street styling", "proof": "Size guide, fabric", "offer": "Drops, free returns", "avoid": "Hype countdowns"},
 "uk-ireland": {"show": "Layering, weather-real styling", "proof": "Fabric, size guide", "offer": "Mid-season sale, student discounts", "avoid": "Faux-luxe filters"},
 "western-europe": {"show": "Editorial minimal, craftsmanship", "proof": "Made where, fabric", "offer": "Soldes periods only, no constant sales", "avoid": "Loud discount banners"},
 "gulf": {"show": "Modest-friendly styling, occasion looks", "proof": "Fabric and fit on real models", "offer": "Eid edits, White Friday", "avoid": "Revealing styling"},
 "south-asia": {"show": "Festive and wedding wear, embroidery close-ups", "proof": "Fabric details, real colour", "offer": "Eid, Diwali and wedding sales", "avoid": "Colour that differs from the real cloth"},
 "southeast-asia": {"show": "Light fabrics, everyday outfits, try-ons", "proof": "Try-on videos, size charts", "offer": "Payday sales, 11.11", "avoid": "Western winter styling"},
 "east-asia": {"show": "Coordinated outfits, details, lookbooks", "proof": "Measurements per size", "offer": "Season drops, limited runs", "avoid": "Copying idol looks"},
 "latin-america": {"show": "Colour, movement, real bodies", "proof": "Size guide, fabric", "offer": "Hot sale, payment instalments", "avoid": "Single body type"}
}}
```
