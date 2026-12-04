# Sector × market notes (Round 10, T11), part B

Same method and rules as part A (`sectors-markets-a.md`). Group ids are the
ones in `src/lib/studio/markets.ts`. Keys: `show`, `proof`, `offer`, `avoid`,
each under 80 characters.

```json
{"marketsFor": "modest-fashion", "markets": {
 "north-america": {"show": "Everyday modest styling for work and campus", "proof": "Fabric, length and opacity shown", "offer": "Eid edits, free returns", "avoid": "Treating hijab as exotic"},
 "uk-ireland": {"show": "Layered modest looks for the weather", "proof": "Fabric, size guide on real women", "offer": "Eid edits, student discounts", "avoid": "Othering captions"},
 "western-europe": {"show": "Minimal modest tailoring", "proof": "Fabric and make", "offer": "Season drops", "avoid": "Politics in brand posts"},
 "gulf": {"show": "Abayas in movement, fabric and embroidery close", "proof": "Fabric named, tailoring details", "offer": "Ramadan and Eid collections, custom lengths", "avoid": "Faces where the brand never shows them"},
 "south-asia": {"show": "Shalwar kameez, kurtas, dupattas", "proof": "Fabric, stitching, real colour", "offer": "Eid and wedding sales", "avoid": "Colour edits"},
 "southeast-asia": {"show": "Baju kurung, tudung styling, Raya sets", "proof": "Fabric breathability, try-ons", "offer": "Raya collections, payday sales", "avoid": "Gulf styling copied wholesale"},
 "east-asia": {"show": "Modest everyday wear, layered", "proof": "Fabric, size guide", "offer": "Seasonal drops", "avoid": "Exoticising"},
 "latin-america": {"show": "Modest everyday wear", "proof": "Fabric, size guide", "offer": "Seasonal sales", "avoid": "Exoticising"}
}}
```

```json
{"marketsFor": "jewellery", "markets": {
 "north-america": {"show": "Engagement rings on hands, everyday stacks", "proof": "Certification for diamonds, metal stamp", "offer": "Financing, holiday gift guides", "avoid": "Proposal clichés on a beach"},
 "uk-ireland": {"show": "Hallmarked pieces, gifting", "proof": "Hallmark, certification", "offer": "Christmas and Valentine's gifting", "avoid": "Fake luxury sets"},
 "western-europe": {"show": "Craft at the bench, fine minimal pieces", "proof": "Maker and metal", "offer": "Gift wrapping, no hard discounting", "avoid": "Loud sale banners"},
 "gulf": {"show": "Gold sets by weight, bridal sets, diamonds", "proof": "Karat stamp, price per gram, certification", "offer": "Making-charge offers, DSF and wedding season", "avoid": "Gold glitter overlays"},
 "south-asia": {"show": "Bridal sets, kundan, gold by tola", "proof": "Hallmark, purity stated", "offer": "Making-charge discounts, Dhanteras and wedding", "avoid": "Fake gold renders"},
 "southeast-asia": {"show": "Gold for festivals, daily gold pieces", "proof": "Purity stated, weight", "offer": "Festive promos, instalments", "avoid": "Over-shine renders"},
 "east-asia": {"show": "Delicate pieces, gold for Lunar New Year", "proof": "Purity and craft", "offer": "Zodiac year pieces, gift boxes", "avoid": "Generic red-gold overload"},
 "latin-america": {"show": "Everyday gold and silver, quinceañera gifts", "proof": "Metal stamp", "offer": "Payment instalments", "avoid": "Bling clichés"}
}}
```

```json
{"marketsFor": "fragrance", "markets": {
 "north-america": {"show": "Bottle in daily life, notes named", "proof": "Concentration and notes", "offer": "Discovery sets, gift sets", "avoid": "Celebrity lookalikes"},
 "uk-ireland": {"show": "Bottle with real routines", "proof": "Notes, concentration", "offer": "Christmas gift sets", "avoid": "Misty fantasy ads"},
 "western-europe": {"show": "Ingredients and craft", "proof": "Perfumer or origin", "offer": "Refills, coffrets", "avoid": "Sensual clichés"},
 "gulf": {"show": "Oud, bakhoor burners, layering at home", "proof": "Oil origin and concentration", "offer": "Ramadan and Eid sets, gift boxes", "avoid": "Smoke effects everywhere"},
 "south-asia": {"show": "Attar bottles, gifting, inspired scents", "proof": "Longevity tests with method", "offer": "Eid and wedding gift sets", "avoid": "Claiming a designer brand's name"},
 "southeast-asia": {"show": "Fresh scents for heat", "proof": "Longevity notes", "offer": "Bundles, 11.11", "avoid": "Heavy oud imagery for light scents"},
 "east-asia": {"show": "Subtle scents, minimal bottles", "proof": "Notes", "offer": "Mini sets", "avoid": "Overpowering imagery"},
 "latin-america": {"show": "Fresh and sweet scents in daily life", "proof": "Notes", "offer": "Day-of-mother sets", "avoid": "Celebrity lookalikes"}
}}
```

```json
{"marketsFor": "real-estate-agent", "markets": {
 "north-america": {"show": "Walkthroughs, the agent on the street, sold signs", "proof": "Licence number, sold history", "offer": "Free home valuation", "avoid": "Keys-in-hand stock"},
 "uk-ireland": {"show": "Street views, room tours, floor plans", "proof": "Property ombudsman membership", "offer": "Free valuation, fixed fees", "avoid": "Overly wide-angle rooms"},
 "western-europe": {"show": "Neighbourhood life, interior details", "proof": "Licence, energy rating shown", "offer": "Valuations", "avoid": "Luxury clichés"},
 "gulf": {"show": "Communities, views, amenities walked", "proof": "RERA/broker licence and permit numbers", "offer": "Payment plans, viewings same day", "avoid": "Ads without the listing permit number"},
 "south-asia": {"show": "Plot and house tours, society gates", "proof": "Registered agency, approved schemes only", "offer": "Instalment plans, possession dates", "avoid": "Unapproved society hype"},
 "southeast-asia": {"show": "Condo tours, facilities", "proof": "Agent registration", "offer": "Rebates and packages stated", "avoid": "Fake 'sold out'"},
 "east-asia": {"show": "Floor plans, transit distance, compact interiors", "proof": "Licence, building data", "offer": "Viewing appointments", "avoid": "Luxury clichés"},
 "latin-america": {"show": "Neighbourhood tours, family homes", "proof": "Registration, title clarity", "offer": "Financing help", "avoid": "Exaggerated returns"}
}}
```

```json
{"marketsFor": "real-estate-developer", "markets": {
 "north-america": {"show": "Construction progress, model units", "proof": "Permits, completion history", "offer": "Early buyer pricing", "avoid": "Renders sold as finished"},
 "uk-ireland": {"show": "Show homes, site progress", "proof": "Warranty schemes, completion dates", "offer": "Help with deposits where real", "avoid": "Renders as photos"},
 "western-europe": {"show": "Architecture, energy performance", "proof": "Energy class, permits", "offer": "Off-plan phases", "avoid": "Generic luxury"},
 "gulf": {"show": "Site progress, payment plan, handover", "proof": "RERA project and escrow numbers", "offer": "Post-handover payment plans", "avoid": "Guaranteed ROI claims"},
 "south-asia": {"show": "Site work, approvals, possession", "proof": "Authority approvals named", "offer": "Instalment plans, booking amounts", "avoid": "Renders without labels"},
 "southeast-asia": {"show": "Show units, facilities, progress", "proof": "Permits, developer track record", "offer": "Rebates and packages", "avoid": "Rental yield promises"},
 "east-asia": {"show": "Model rooms, transit links", "proof": "Permits, developer record", "offer": "Phase launches", "avoid": "Price-rise promises"},
 "latin-america": {"show": "Progress, model units, amenities", "proof": "Permits, delivery history", "offer": "Pre-sale prices, instalments", "avoid": "Returns promises"}
}}
```

```json
{"marketsFor": "hotel-resort", "markets": {
 "north-america": {"show": "Rooms as they are, pool, local area", "proof": "Review scores as shown", "offer": "Stay-more-save, packages", "avoid": "Stretched wide angles"},
 "uk-ireland": {"show": "Cosy rooms, breakfasts, countryside", "proof": "Review scores, star rating held", "offer": "Midweek breaks, dinner B&B", "avoid": "Stock spa stones"},
 "western-europe": {"show": "Local character, terraces, food", "proof": "Classification held", "offer": "Direct-booking perks", "avoid": "Tourist icons"},
 "gulf": {"show": "Staycations, family pools, brunch", "proof": "Classification, review scores", "offer": "Staycation and summer deals, residents' rates", "avoid": "Alcohol in family offers"},
 "south-asia": {"show": "Family stays, mountain views, food", "proof": "Review scores", "offer": "Honeymoon and family packages", "avoid": "Fake views"},
 "southeast-asia": {"show": "Pools, villas, local food", "proof": "Review scores", "offer": "Flash deals, packages", "avoid": "Generic tropical stock"},
 "east-asia": {"show": "Onsen, ryokan details, city hotels", "proof": "Review scores", "offer": "Seasonal plans", "avoid": "Cliché lanterns"},
 "latin-america": {"show": "Beach and city stays, local food", "proof": "Review scores", "offer": "Puente long-weekend deals", "avoid": "Generic beach stock"}
}}
```

```json
{"marketsFor": "travel-agency", "markets": {
 "north-america": {"show": "Real trips by real clients, itineraries", "proof": "Seller of travel registration where needed", "offer": "Early booking, group trips", "avoid": "Passport and plane clip art"},
 "uk-ireland": {"show": "Package holidays, itineraries", "proof": "ATOL or bonding protection", "offer": "Low deposits, late deals", "avoid": "Stock beaches"},
 "western-europe": {"show": "Curated trips, local guides", "proof": "Licence, package protection", "offer": "Early booking", "avoid": "Tourist clichés"},
 "gulf": {"show": "Summer escapes, visas handled, family trips", "proof": "Licence, visa process shown", "offer": "Eid and summer packages", "avoid": "Unlabelled stock destinations"},
 "south-asia": {"show": "Northern tours, Umrah, honeymoon trips", "proof": "Licence, real trip footage", "offer": "Instalments, group fares", "avoid": "Fake hotel photos"},
 "southeast-asia": {"show": "Island and city packages", "proof": "Licence, real trips", "offer": "Travel fair deals", "avoid": "Generic stock"},
 "east-asia": {"show": "Detailed itineraries, seasonal trips", "proof": "Licence", "offer": "Golden Week and holiday tours", "avoid": "Cliché icons"},
 "latin-america": {"show": "Group trips, beach and heritage tours", "proof": "Registration", "offer": "Instalments, puente trips", "avoid": "Stock beaches"}
}}
```

```json
{"marketsFor": "education-tutoring", "markets": {
 "north-america": {"show": "Tutors with students, test prep", "proof": "Tutor qualifications, score policy with method", "offer": "Free assessment, packages", "avoid": "Caps and gowns"},
 "uk-ireland": {"show": "GCSE and A-level sessions", "proof": "DBS-checked tutors, qualifications", "offer": "Trial lesson, exam-term blocks", "avoid": "Invented grade claims"},
 "western-europe": {"show": "Small groups, homework help", "proof": "Teacher credentials", "offer": "Term packages", "avoid": "Pressure language"},
 "gulf": {"show": "Curriculum-specific tutoring, campus", "proof": "KHDA/ministry permits, curricula named", "offer": "Term packages, summer courses", "avoid": "Invented result claims"},
 "south-asia": {"show": "O/A level, board and entry test prep", "proof": "Teachers' names, past results with method", "offer": "Crash courses, fee instalments", "avoid": "Toppers' photos without consent"},
 "southeast-asia": {"show": "Tuition centres, small groups", "proof": "Tutor credentials", "offer": "Holiday intensives", "avoid": "Guaranteed grades"},
 "east-asia": {"show": "Cram classes, focused study", "proof": "Teacher credentials", "offer": "Season courses", "avoid": "Shaming language"},
 "latin-america": {"show": "Prep for university entry exams", "proof": "Teacher credentials", "offer": "Trial classes", "avoid": "Guarantees"}
}}
```

```json
{"marketsFor": "online-courses-coaching", "markets": {
 "north-america": {"show": "The coach teaching, real student work", "proof": "Curriculum, student results with permission", "offer": "Cohort dates, payment plans", "avoid": "Lamborghini income claims"},
 "uk-ireland": {"show": "Lessons, community calls", "proof": "Credentials, refund policy", "offer": "Early bird for a real date", "avoid": "Fake scarcity"},
 "western-europe": {"show": "Expert teaching, structured modules", "proof": "Credentials", "offer": "Cohorts", "avoid": "Hype"},
 "gulf": {"show": "Bilingual sessions, live classes", "proof": "Credentials, licence if required", "offer": "Ramadan learning offers", "avoid": "Income promises"},
 "south-asia": {"show": "Skill courses, live classes", "proof": "Student projects", "offer": "Instalments, early bird", "avoid": "Get-rich claims"},
 "southeast-asia": {"show": "Webinars, community", "proof": "Student work", "offer": "Bundles", "avoid": "Income screenshots"},
 "east-asia": {"show": "Structured lessons", "proof": "Credentials", "offer": "Course bundles", "avoid": "Hype"},
 "latin-america": {"show": "Live classes, community", "proof": "Student projects", "offer": "Instalments", "avoid": "Get-rich claims"}
}}
```

```json
{"marketsFor": "marketing-agency", "markets": {
 "north-america": {"show": "Team at work, client dashboards", "proof": "Case studies with permission", "offer": "Free audit", "avoid": "Rocket ships"},
 "uk-ireland": {"show": "Strategy sessions, work samples", "proof": "Case studies, partner badges held", "offer": "Free audit", "avoid": "Buzzwords"},
 "western-europe": {"show": "Process, creative craft", "proof": "Case studies", "offer": "Workshops", "avoid": "Growth-hack hype"},
 "gulf": {"show": "Bilingual campaigns, shoots", "proof": "Client work with permission", "offer": "Ramadan campaign packages", "avoid": "Invented ROAS"},
 "south-asia": {"show": "Team, shoots, campaign results", "proof": "Case studies with permission", "offer": "Monthly retainers", "avoid": "Fake follower promises"},
 "southeast-asia": {"show": "Content production, live selling support", "proof": "Case studies", "offer": "Packages", "avoid": "Invented figures"},
 "east-asia": {"show": "Detailed process, platform-native work", "proof": "Case studies", "offer": "Consultations", "avoid": "Western-only references"},
 "latin-america": {"show": "Team culture, creative work", "proof": "Case studies", "offer": "Free audit", "avoid": "Hype"}
}}
```

```json
{"marketsFor": "saas", "markets": {
 "north-america": {"show": "Real product screens, one workflow", "proof": "Customer logos with permission, security standards", "offer": "Free trial, annual discount", "avoid": "Floating dashboards"},
 "uk-ireland": {"show": "Product screens, plain benefits", "proof": "GDPR and security notes", "offer": "Free trial", "avoid": "Hype language"},
 "western-europe": {"show": "Screens, data residency", "proof": "GDPR, EU hosting", "offer": "Trials, demos", "avoid": "US-only examples"},
 "gulf": {"show": "Arabic UI, local integrations", "proof": "Local data hosting where real", "offer": "Demos, annual plans", "avoid": "Generic skyline"},
 "south-asia": {"show": "Local payment and tax features", "proof": "Integrations named", "offer": "Local-currency pricing", "avoid": "Dollar-only prices"},
 "southeast-asia": {"show": "Mobile-first workflows", "proof": "Local integrations", "offer": "Free trials", "avoid": "Desktop-only screens"},
 "east-asia": {"show": "Detailed feature screens", "proof": "Security certifications held", "offer": "Demos", "avoid": "Vague claims"},
 "latin-america": {"show": "Local invoicing and payments", "proof": "Integrations", "offer": "Local-currency plans", "avoid": "English-only screens"}
}}
```

```json
{"marketsFor": "ecommerce-store", "markets": {
 "north-america": {"show": "Unboxing, product in use", "proof": "Reviews as shown, return policy", "offer": "Free shipping threshold, Black Friday", "avoid": "Fake countdowns"},
 "uk-ireland": {"show": "Product in use, delivery", "proof": "Reviews, returns", "offer": "Free delivery over a threshold", "avoid": "Fake was-prices"},
 "western-europe": {"show": "Product craft, delivery", "proof": "Returns, EU consumer rights", "offer": "Soldes, free returns", "avoid": "Fake discounts"},
 "gulf": {"show": "Fast delivery, COD, unboxing", "proof": "Reviews, delivery times", "offer": "White Friday, Ramadan sales", "avoid": "Fake countdowns"},
 "south-asia": {"show": "COD, delivery to the door", "proof": "Reviews, return terms", "offer": "COD, 11.11, Eid sales", "avoid": "Inflated was-prices"},
 "southeast-asia": {"show": "Live selling, unboxing", "proof": "Shop ratings, sold counts", "offer": "11.11, 12.12, payday sales", "avoid": "Fake sale clutter"},
 "east-asia": {"show": "Detailed product pages, unboxing", "proof": "Reviews", "offer": "Singles' Day, 618", "avoid": "Generic stock"},
 "latin-america": {"show": "Delivery, unboxing", "proof": "Reviews", "offer": "Hot Sale, Buen Fin, instalments", "avoid": "Fake discounts"}
}}
```

```json
{"marketsFor": "fintech-banking", "markets": {
 "north-america": {"show": "App screens for one task", "proof": "FDIC or partner bank stated", "offer": "Sign-up bonus with terms", "avoid": "Money rain"},
 "uk-ireland": {"show": "App flows, fees", "proof": "FCA authorisation number", "offer": "Fee-free features", "avoid": "Promises of returns"},
 "western-europe": {"show": "App flows, transparency", "proof": "Licence and deposit protection", "offer": "Free plans", "avoid": "Hype"},
 "gulf": {"show": "Remittance, cards, Arabic UI", "proof": "Central bank licence", "offer": "Fee-free transfers with terms", "avoid": "Guaranteed rates"},
 "south-asia": {"show": "Wallet payments, remittance", "proof": "Central bank licence", "offer": "Cashback with terms", "avoid": "Fake cashback"},
 "southeast-asia": {"show": "QR payments, e-wallets", "proof": "Licence", "offer": "Promos with terms", "avoid": "Hype"},
 "east-asia": {"show": "Precise flows, security", "proof": "Licence", "offer": "Rewards", "avoid": "Exaggeration"},
 "latin-america": {"show": "Pix or instant transfers, cards", "proof": "Central bank authorisation", "offer": "No-fee accounts", "avoid": "Money clichés"}
}}
```

```json
{"marketsFor": "car-rental", "markets": {
 "north-america": {"show": "Pickup counter, the car on the road", "proof": "Total price with fees", "offer": "Weekly rates", "avoid": "Hidden-fee ads"},
 "uk-ireland": {"show": "Pickup, real cars", "proof": "Fees and excess stated", "offer": "Excess cover terms", "avoid": "Stock sports cars"},
 "western-europe": {"show": "Road-trip use, real fleet", "proof": "Total price, fuel policy", "offer": "Long-rental rates", "avoid": "Luxury clichés"},
 "gulf": {"show": "Luxury and family cars, delivery to door", "proof": "Deposit and salik terms stated", "offer": "Monthly rentals, no-deposit terms", "avoid": "Speeding imagery"},
 "south-asia": {"show": "With driver options, tours", "proof": "Rates per day stated", "offer": "Monthly rentals", "avoid": "Stock cars"},
 "southeast-asia": {"show": "Scooters and cars, airport pickup", "proof": "Rates, insurance", "offer": "Weekly deals", "avoid": "Generic beach stock"},
 "east-asia": {"show": "Compact cars, station pickup", "proof": "Rates, insurance", "offer": "Seasonal plans", "avoid": "Clichés"},
 "latin-america": {"show": "Road trips, airport pickup", "proof": "Total price with insurance", "offer": "Weekly rates", "avoid": "Hidden fees"}
}}
```

```json
{"marketsFor": "auto-dealership", "markets": {
 "north-america": {"show": "Lot walkarounds, test drives", "proof": "Real inventory, financing terms", "offer": "APR deals with terms", "avoid": "Flying-car renders"},
 "uk-ireland": {"show": "Forecourt, handovers", "proof": "FCA finance disclosures", "offer": "PCP with representative APR", "avoid": "Hidden finance terms"},
 "western-europe": {"show": "EV and hybrid range", "proof": "Emissions and range official figures", "offer": "Leasing", "avoid": "Unofficial range claims"},
 "gulf": {"show": "Showroom, new arrivals, handovers", "proof": "Warranty and service package", "offer": "Zero-down with terms, Ramadan offers", "avoid": "Reckless driving"},
 "south-asia": {"show": "Showroom, used-car inspections", "proof": "Inspection reports, documents", "offer": "Bank financing, booking amounts", "avoid": "Hidden premium"},
 "southeast-asia": {"show": "Showroom, family cars", "proof": "Warranty", "offer": "Rebates, motor show deals", "avoid": "Exaggerated specs"},
 "east-asia": {"show": "Detailed walkarounds", "proof": "Specs, warranty", "offer": "Trade-in", "avoid": "Exaggeration"},
 "latin-america": {"show": "Lot walkarounds, families", "proof": "Financing terms", "offer": "Instalments", "avoid": "Hidden terms"}
}}
```

```json
{"marketsFor": "auto-repair-detailing", "markets": {
 "north-america": {"show": "Bay work, inspection photos", "proof": "ASE certification, warranty", "offer": "Oil change specials", "avoid": "Stock mechanic thumbs-up"},
 "uk-ireland": {"show": "MOT and service bays", "proof": "MOT approval, warranty", "offer": "MOT and service bundles", "avoid": "Upsell fear tactics"},
 "western-europe": {"show": "Workshop, parts", "proof": "Certification", "offer": "Seasonal checks", "avoid": "Clichés"},
 "gulf": {"show": "PPF, ceramic, tinting, summer AC", "proof": "Film brand warranty, real cars", "offer": "Summer packages", "avoid": "Fake gloss renders"},
 "south-asia": {"show": "Workshops, detailing", "proof": "Real before/after", "offer": "Packages", "avoid": "Fake shine"},
 "southeast-asia": {"show": "Detailing, servicing", "proof": "Before/after", "offer": "Packages", "avoid": "Fake shine"},
 "east-asia": {"show": "Precise detailing, coatings", "proof": "Process shown", "offer": "Packages", "avoid": "Exaggerated gloss"},
 "latin-america": {"show": "Workshops, detailing", "proof": "Before/after", "offer": "Combos", "avoid": "Fake shine"}
}}
```

```json
{"marketsFor": "cleaning", "markets": {
 "north-america": {"show": "Crew at a real home, checklists", "proof": "Bonded and insured", "offer": "First clean discount, recurring", "avoid": "Sparkle emoji effects"},
 "uk-ireland": {"show": "End-of-tenancy cleans", "proof": "Insurance, deposit-back guarantee terms", "offer": "Fixed-price cleans", "avoid": "Sparkles"},
 "western-europe": {"show": "Eco products, routine cleans", "proof": "Insurance", "offer": "Recurring plans", "avoid": "Sparkles"},
 "gulf": {"show": "Villa deep cleans, maids by the hour", "proof": "Licence, vetted staff", "offer": "Hourly rates, pre-Eid deep cleans", "avoid": "Stereotyped maid imagery"},
 "south-asia": {"show": "Sofa, carpet and tank cleaning", "proof": "Before/after", "offer": "Pre-Eid and Diwali packages", "avoid": "Fake sparkle"},
 "southeast-asia": {"show": "Condo cleans, aircon cleaning", "proof": "Insurance", "offer": "Packages", "avoid": "Sparkles"},
 "east-asia": {"show": "Precise cleaning, year-end clean", "proof": "Process", "offer": "Year-end cleaning", "avoid": "Clichés"},
 "latin-america": {"show": "Home cleans", "proof": "Vetted staff", "offer": "Recurring plans", "avoid": "Stereotypes"}
}}
```

```json
{"marketsFor": "plumbing", "markets": {
 "north-america": {"show": "Truck, water heater swaps", "proof": "Licence and insurance numbers", "offer": "Flat-rate pricing, financing", "avoid": "Cartoon plumber"},
 "uk-ireland": {"show": "Boilers, leaks", "proof": "Gas Safe registration", "offer": "Boiler service plans", "avoid": "Cartoon plumber"},
 "western-europe": {"show": "Bathroom installs, repairs", "proof": "Registration", "offer": "Fixed quotes", "avoid": "Clichés"},
 "gulf": {"show": "Villa plumbing, water heaters in summer", "proof": "Trade licence", "offer": "Annual maintenance contracts", "avoid": "Stock"},
 "south-asia": {"show": "Tank, geyser and leak repairs", "proof": "Real jobs", "offer": "Visit charges stated", "avoid": "Fake renders"},
 "southeast-asia": {"show": "Condo leaks, pumps", "proof": "Real jobs", "offer": "Fixed prices", "avoid": "Stock"},
 "east-asia": {"show": "Precise repairs", "proof": "Licence", "offer": "Fixed prices", "avoid": "Clichés"},
 "latin-america": {"show": "Home repairs", "proof": "Real jobs", "offer": "Free quote", "avoid": "Clichés"}
}}
```

```json
{"marketsFor": "interior-design", "markets": {
 "north-america": {"show": "Before/after rooms, sourcing", "proof": "Portfolio, client words with permission", "offer": "Design consultations", "avoid": "Rendered rooms as real"},
 "uk-ireland": {"show": "Period homes reworked", "proof": "Portfolio", "offer": "Consultations", "avoid": "Rendered as real"},
 "western-europe": {"show": "Craft, materials", "proof": "Portfolio", "offer": "Consultations", "avoid": "Generic minimal stock"},
 "gulf": {"show": "Villa and majlis fit-out, joinery", "proof": "Licence, completed projects", "offer": "Turnkey packages", "avoid": "Gold-everything clichés"},
 "south-asia": {"show": "Homes, kitchens, woodwork", "proof": "Completed projects", "offer": "Per square foot packages", "avoid": "Renders as real"},
 "southeast-asia": {"show": "Condo renovations", "proof": "Completed projects", "offer": "Packages", "avoid": "Renders as real"},
 "east-asia": {"show": "Compact space planning", "proof": "Projects", "offer": "Consultations", "avoid": "Clichés"},
 "latin-america": {"show": "Homes, colour, craft", "proof": "Projects", "offer": "Consultations", "avoid": "Renders as real"}
}}
```

```json
{"marketsFor": "furniture-home-decor", "markets": {
 "north-america": {"show": "Pieces in real homes", "proof": "Materials, dimensions", "offer": "Financing, holiday sales", "avoid": "CGI rooms"},
 "uk-ireland": {"show": "Real homes, sizes", "proof": "Materials", "offer": "Sales seasons", "avoid": "CGI rooms"},
 "western-europe": {"show": "Design, craft", "proof": "Materials, origin", "offer": "Soldes", "avoid": "Fake discounts"},
 "gulf": {"show": "Majlis sets, outdoor furniture", "proof": "Materials, warranty", "offer": "Ramadan home sales, DSF", "avoid": "CGI rooms"},
 "south-asia": {"show": "Solid wood, sofas, bridal furniture", "proof": "Wood type", "offer": "Instalments, wedding season", "avoid": "Fake wood claims"},
 "southeast-asia": {"show": "Compact pieces", "proof": "Materials", "offer": "Payday sales", "avoid": "CGI rooms"},
 "east-asia": {"show": "Compact, functional pieces", "proof": "Dimensions", "offer": "Season sales", "avoid": "Clichés"},
 "latin-america": {"show": "Real homes", "proof": "Materials", "offer": "Instalments", "avoid": "CGI rooms"}
}}
```

```json
{"marketsFor": "grocery-store", "markets": {
 "north-america": {"show": "Fresh produce, store aisles", "proof": "Local farms named", "offer": "Weekly specials, loyalty", "avoid": "Plastic-looking fruit"},
 "uk-ireland": {"show": "Fresh counters, meal deals", "proof": "Local sourcing", "offer": "Meal deals, loyalty", "avoid": "Stock"},
 "western-europe": {"show": "Market produce, seasonal", "proof": "Producers named", "offer": "Seasonal promos", "avoid": "Stock"},
 "gulf": {"show": "Fresh produce, Ramadan essentials", "proof": "Fresh arrivals shown", "offer": "Ramadan baskets, delivery", "avoid": "Stock"},
 "south-asia": {"show": "Kiryana aisles, monthly ration", "proof": "Fresh stock", "offer": "Monthly bundles, delivery", "avoid": "Stock"},
 "southeast-asia": {"show": "Wet market freshness, delivery", "proof": "Fresh arrivals", "offer": "App promos", "avoid": "Stock"},
 "east-asia": {"show": "Seasonal produce", "proof": "Origin labels", "offer": "Seasonal promos", "avoid": "Stock"},
 "latin-america": {"show": "Fresh produce, family shop", "proof": "Fresh arrivals", "offer": "Weekly specials", "avoid": "Stock"}
}}
```

```json
{"marketsFor": "packaged-food", "markets": {
 "north-america": {"show": "Product in real meals", "proof": "Ingredients, certifications held", "offer": "Bundles, subscribe", "avoid": "Health halo claims"},
 "uk-ireland": {"show": "Product in meals", "proof": "Ingredients, HFSS-aware", "offer": "Multibuy", "avoid": "Health claims"},
 "western-europe": {"show": "Ingredients, origin", "proof": "Origin labels", "offer": "Promos", "avoid": "Health claims"},
 "gulf": {"show": "Family meals, Ramadan tables", "proof": "Halal certification", "offer": "Ramadan packs", "avoid": "Health claims"},
 "south-asia": {"show": "Masala in cooking, snacks", "proof": "Food authority licence", "offer": "Family packs", "avoid": "Purity claims without proof"},
 "southeast-asia": {"show": "Snacks, sauces in dishes", "proof": "Halal where held", "offer": "Bundles", "avoid": "Claims"},
 "east-asia": {"show": "Detailed product and use", "proof": "Origin", "offer": "Seasonal flavours", "avoid": "Claims"},
 "latin-america": {"show": "Family cooking", "proof": "Ingredients", "offer": "Bundles", "avoid": "Claims"}
}}
```

```json
{"marketsFor": "coffee-tea-brand", "markets": {
 "north-america": {"show": "Brewing at home, origin", "proof": "Roast date, origin", "offer": "Subscriptions", "avoid": "Bean piles"},
 "uk-ireland": {"show": "Brewing, roast", "proof": "Roast date", "offer": "Subscriptions", "avoid": "Stock"},
 "western-europe": {"show": "Espresso, origin", "proof": "Origin, roast", "offer": "Subscriptions", "avoid": "Stock"},
 "gulf": {"show": "Arabic coffee, specialty", "proof": "Origin", "offer": "Ramadan gift sets", "avoid": "Desert backdrops"},
 "south-asia": {"show": "Chai at home, loose leaf", "proof": "Origin estate", "offer": "Family packs", "avoid": "Stock"},
 "southeast-asia": {"show": "Local beans, iced coffee", "proof": "Origin", "offer": "Bundles", "avoid": "Stock"},
 "east-asia": {"show": "Matcha, hand-drip", "proof": "Origin, grade", "offer": "Seasonal sets", "avoid": "Clichés"},
 "latin-america": {"show": "Farms, origin", "proof": "Farm named", "offer": "Subscriptions", "avoid": "Burlap stock"}
}}
```

```json
{"marketsFor": "wedding-events", "markets": {
 "north-america": {"show": "Real weddings, setups", "proof": "Real events with permission", "offer": "Packages", "avoid": "Stock couples"},
 "uk-ireland": {"show": "Real weddings, venues", "proof": "Real events", "offer": "Off-peak dates", "avoid": "Stock couples"},
 "western-europe": {"show": "Elegant small weddings", "proof": "Real events", "offer": "Packages", "avoid": "Stock"},
 "gulf": {"show": "Ladies' halls, kosha stages, decor", "proof": "Real events with consent", "offer": "Packages", "avoid": "Showing guests without consent"},
 "south-asia": {"show": "Mehndi, barat, walima setups", "proof": "Real events", "offer": "Per-head packages", "avoid": "Stock"},
 "southeast-asia": {"show": "Pelamin, hall setups", "proof": "Real events", "offer": "Packages", "avoid": "Stock"},
 "east-asia": {"show": "Elegant hall setups", "proof": "Real events", "offer": "Packages", "avoid": "Stock"},
 "latin-america": {"show": "Fiestas, quinceañeras", "proof": "Real events", "offer": "Packages", "avoid": "Stock"}
}}
```

```json
{"marketsFor": "spa-wellness", "markets": {
 "north-america": {"show": "Treatment rooms, therapists", "proof": "Licensed therapists", "offer": "Memberships", "avoid": "Stones and orchids"},
 "uk-ireland": {"show": "Spa days, treatments", "proof": "Therapist qualifications", "offer": "Spa day packages", "avoid": "Stones and orchids"},
 "western-europe": {"show": "Thermal spaces", "proof": "Qualifications", "offer": "Packages", "avoid": "Clichés"},
 "gulf": {"show": "Hammam, ladies' spa", "proof": "Licence", "offer": "Couples and Mother's Day packages", "avoid": "Revealing imagery"},
 "south-asia": {"show": "Massage, facials", "proof": "Licence", "offer": "Packages", "avoid": "Clichés"},
 "southeast-asia": {"show": "Traditional massage", "proof": "Therapist training", "offer": "Packages", "avoid": "Clichés"},
 "east-asia": {"show": "Onsen and head spa", "proof": "Process", "offer": "Plans", "avoid": "Clichés"},
 "latin-america": {"show": "Spa days", "proof": "Licence", "offer": "Packages", "avoid": "Clichés"}
}}
```

```json
{"marketsFor": "yoga-pilates", "markets": {
 "north-america": {"show": "Reformer classes, studio", "proof": "Instructor certification", "offer": "Intro packs", "avoid": "Sunset silhouettes"},
 "uk-ireland": {"show": "Reformer and mat classes", "proof": "Certification", "offer": "Intro offers", "avoid": "Silhouettes"},
 "western-europe": {"show": "Studio classes", "proof": "Certification", "offer": "Class packs", "avoid": "Clichés"},
 "gulf": {"show": "Ladies-only reformer classes", "proof": "Certification", "offer": "Ramadan timings", "avoid": "Revealing outfits"},
 "south-asia": {"show": "Yoga classes, breathing", "proof": "Teacher training", "offer": "Monthly plans", "avoid": "Clichés"},
 "southeast-asia": {"show": "Studio and retreat classes", "proof": "Certification", "offer": "Packs", "avoid": "Clichés"},
 "east-asia": {"show": "Pilates studios", "proof": "Certification", "offer": "Trial lessons", "avoid": "Clichés"},
 "latin-america": {"show": "Studio classes", "proof": "Certification", "offer": "Packs", "avoid": "Clichés"}
}}
```

```json
{"marketsFor": "law-firm", "markets": {
 "north-america": {"show": "Lawyers explaining, offices", "proof": "Bar admission", "offer": "Free consultation where allowed", "avoid": "Gavels"},
 "uk-ireland": {"show": "Solicitors explaining", "proof": "SRA regulation", "offer": "Fixed fees", "avoid": "Gavels"},
 "western-europe": {"show": "Lawyers explaining", "proof": "Bar membership", "offer": "Consultations", "avoid": "Gavels"},
 "gulf": {"show": "Advocates, bilingual explainers", "proof": "Licence", "offer": "Consultations", "avoid": "Scales clip art"},
 "south-asia": {"show": "Advocates, chambers", "proof": "Bar enrolment", "offer": "Consultations", "avoid": "Ad rules: no soliciting"},
 "southeast-asia": {"show": "Lawyers explaining", "proof": "Bar membership", "offer": "Consultations", "avoid": "Gavels"},
 "east-asia": {"show": "Lawyers explaining", "proof": "Bar membership", "offer": "Consultations", "avoid": "Gavels"},
 "latin-america": {"show": "Abogados explaining", "proof": "Bar membership", "offer": "Consultations", "avoid": "Gavels"}
}}
```

```json
{"marketsFor": "accounting-tax", "markets": {
 "north-america": {"show": "Accountants with clients", "proof": "CPA licence", "offer": "Tax season packages", "avoid": "Calculator stock"},
 "uk-ireland": {"show": "Accountants with clients", "proof": "ACCA or ICAEW", "offer": "Fixed monthly fees", "avoid": "Stock"},
 "western-europe": {"show": "Advisers", "proof": "Registration", "offer": "Fixed fees", "avoid": "Stock"},
 "gulf": {"show": "VAT and corporate tax filing", "proof": "FTA registration", "offer": "Corporate tax packages", "avoid": "Stock"},
 "south-asia": {"show": "Tax return help", "proof": "Chartered credentials", "offer": "Return filing packages", "avoid": "Stock"},
 "southeast-asia": {"show": "Bookkeeping", "proof": "Credentials", "offer": "Monthly plans", "avoid": "Stock"},
 "east-asia": {"show": "Bookkeeping", "proof": "Credentials", "offer": "Plans", "avoid": "Stock"},
 "latin-america": {"show": "Contadores", "proof": "Credentials", "offer": "Plans", "avoid": "Stock"}
}}
```

```json
{"marketsFor": "recruitment-hr", "markets": {
 "north-america": {"show": "Recruiters with candidates", "proof": "Placements with permission", "offer": "Retained search", "avoid": "Handshakes"},
 "uk-ireland": {"show": "Recruiters", "proof": "REC membership", "offer": "Contingency fees", "avoid": "Handshakes"},
 "western-europe": {"show": "Recruiters", "proof": "Licence", "offer": "Fees", "avoid": "Handshakes"},
 "gulf": {"show": "Hiring drives, visas", "proof": "MOHRE licence", "offer": "Packages", "avoid": "Nationality preferences in ads"},
 "south-asia": {"show": "Walk-in drives, overseas jobs", "proof": "Licence", "offer": "No fee for candidates where legal", "avoid": "Fake job ads"},
 "southeast-asia": {"show": "Hiring drives", "proof": "Licence", "offer": "Fees", "avoid": "Fake jobs"},
 "east-asia": {"show": "Recruiters", "proof": "Licence", "offer": "Fees", "avoid": "Handshakes"},
 "latin-america": {"show": "Hiring drives", "proof": "Licence", "offer": "Fees", "avoid": "Handshakes"}
}}
```

```json
{"marketsFor": "insurance", "markets": {
 "north-america": {"show": "Agents explaining cover", "proof": "State licence", "offer": "Quotes", "avoid": "Umbrella clichés"},
 "uk-ireland": {"show": "Cover explained", "proof": "FCA authorisation", "offer": "Quotes", "avoid": "Fear ads"},
 "western-europe": {"show": "Cover explained", "proof": "Registration", "offer": "Quotes", "avoid": "Fear ads"},
 "gulf": {"show": "Health and car cover, claims", "proof": "Insurance authority licence", "offer": "Renewal deals", "avoid": "Fear ads"},
 "south-asia": {"show": "Takaful and life cover", "proof": "Regulator licence", "offer": "Plans", "avoid": "Return promises"},
 "southeast-asia": {"show": "Cover explained", "proof": "Licence", "offer": "Plans", "avoid": "Fear"},
 "east-asia": {"show": "Cover explained", "proof": "Licence", "offer": "Plans", "avoid": "Fear"},
 "latin-america": {"show": "Seguros explained", "proof": "Licence", "offer": "Plans", "avoid": "Fear"}
}}
```
