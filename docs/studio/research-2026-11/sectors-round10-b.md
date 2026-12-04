# Sectors: Round 10, home services, Europe, Asia, LatAm and Africa (group D)

Research date: 2026-12-02. Method: web searches (standard mode) over regulator
pages and trade guides, plus the patterns recorded for the Round 9 sectors.
Regulator points are written conservatively (what to avoid). Our own words; no
brand is named inside the sector entries.

Beyond-the-Gulf candidates from the plan and how they were handled:
US home services and dental: plumbing, HVAC, electrical, roofing, cleaning,
pest control and dental already exist; landscaping, handyman, pools and
elderly home care are added here. European e-bikes and sustainability brands:
added. Indian D2C: covered by the product sectors (skincare, packaged food,
fashion…); Indian coaching: `education-tutoring` and `online-courses-coaching`.
Southeast Asian e-commerce sellers: added as `live-commerce-seller`. LatAm
fitness: `gym-fitness-studio`, plus `dance-martial-arts` here. African fintech:
`fintech-banking`; African fashion: added as `fashion-designer-atelier`
(made-to-measure and occasion wear).

Sources (regulation and practice):

| Topic | Source | Licence / use |
|---|---|---|
| Mortgage promotions (UK) | FCA Handbook CONC 3.6 and MCOB 3A; FCA financial promotions on social media | Facts only, paraphrased |
| Alcohol on social media | ASA (UK) alcohol and the young; TTB Industry Circular 2024-1 (US) via an industry summary; Australian ABAC summary | Facts only, paraphrased |
| Childcare and elder care | National regulator inspection pages (Ofsted, state licensing) consulted for what proof exists | Facts only, paraphrased |
| Driving schools | National driving-test bodies on pass-rate reporting | Facts only, paraphrased |
| E-bikes | EU EN 15194 pedelec standard summaries | Facts only, paraphrased |
| Green claims | EU Empowering Consumers for the Green Transition directive; UK CMA Green Claims Code | Facts only, paraphrased |

```json
{
 "id": "landscaping-gardening",
 "label": "Landscaping and garden services",
 "kind": "service",
 "parent": "local",
 "match": ["landscaping", "landscaper", "lawn care", "lawn mowing", "garden design", "gardening services", "tree trimming", "irrigation", "artificial grass", "hardscaping", "yard work", "garden maintenance"],
 "show": "The crew mid-job in a real garden: turf laid, a patio being set, irrigation trench, then the same garden finished from the same spot",
 "proof": ["Own before/after from the same angle", "Licence and insurance", "Maintenance plan with visit frequency", "Plant and material list per job", "Neighbour or client review with permission"],
 "wants": "A garden that looks good all season, a crew that turns up on the same day each week, a clear quote and plants suited to the climate",
 "doubts": "Dead plants a month later, crews that skip visits, quotes that grow, damaged sprinklers, mess left on the drive",
 "cliches": ["Perfect stock lawn with sprinkler rainbow", "Green leaf logo clip art", "Smiling man with a rake"],
 "angles": ["Same corner, eight weeks apart", "Plants that survive our summer", "What a weekly visit includes", "Spring clean-up slots this month"],
 "carousels": ["Project: site walk -> design -> clearing -> hardscape -> planting -> finished", "Five plants that need almost no water -> one per slide"],
 "videoArc": "Overgrown yard wide shot -> crew clears in timelapse -> patio stones set -> turf rolled out -> same wide shot finished -> quote booking card",
 "typeVoices": ["workwear-slab", "sturdy-grotesk", "warm-serif"],
 "moments": ["Spring", "Summer heat", "Autumn leaf season", "Winter", "Monsoon", "Mother's Day"]
}
```

```json
{
 "id": "handyman-repairs",
 "label": "Handyman and home repairs",
 "kind": "service",
 "parent": "local",
 "match": ["handyman", "home repairs", "odd jobs", "furniture assembly", "tv mounting", "drywall repair", "home maintenance", "small repairs", "door repair", "shelf installation", "property maintenance", "fix it"],
 "show": "The handyman at a real job: wall anchors going in for a TV mount, a patched wall before paint, flat-pack assembled, the tidy space after with tools packed",
 "proof": ["Hourly or fixed-job price stated", "Insured, with cover named", "Own before/after", "Job list done in one visit", "Review with permission"],
 "wants": "Someone reliable for the small jobs other trades won't take, a fixed price, a clean finish and several jobs done in one visit",
 "doubts": "No-shows for small jobs, minimum charges that surprise, sloppy finishes, damage to walls or floors",
 "cliches": ["Cartoon toolbelt", "Hammer and screwdriver crossed", "Stock man winking with a drill"],
 "angles": ["Your to-do list, done in one visit", "TV on the wall, cables hidden", "Fixed price per job, before we start", "The small fixes before guests arrive"],
 "carousels": ["One visit, five jobs -> each job before and after -> book", "Wall anchors explained: which wall, which anchor, what weight"],
 "videoArc": "A list on the fridge -> handyman arrives -> shelf, door and TV fixed in quick cuts -> list ticked off -> tidy room -> book a visit card",
 "typeVoices": ["workwear-slab", "sturdy-grotesk", "rounded-friendly"],
 "moments": ["Spring cleaning", "Moving season", "Before Eid", "Christmas", "Back to school", "New Year"]
}
```

```json
{
 "id": "e-bikes-micromobility",
 "label": "E-bikes and bike shop",
 "kind": "hybrid",
 "parent": "automotive",
 "match": ["e-bike", "e-bikes", "ebike", "electric bike", "cargo bike", "bike shop", "bicycle shop", "e-scooter", "electric scooter", "bike repair", "commuter bike", "pedelec", "cycling"],
 "show": "The real bike on a real commute: a parent with kids in a cargo bike, the battery clicked out and charged at a desk, the mechanic truing a wheel in the shop",
 "proof": ["Range tested on a stated route", "Safety standard and motor class", "Warranty and service plan", "Test ride offered", "Rider review with permission"],
 "wants": "A bike that handles their commute and hills, a battery that lasts the week, a shop that services it and an honest range figure",
 "doubts": "Range that halves in winter, battery replacement cost, theft, no local service, cheap bikes that break",
 "cliches": ["Bike floating over a green leaf", "Stock cyclist on an empty mountain road", "Lightning bolt battery icons"],
 "angles": ["Our test route, real range shown", "School run without the car", "What a yearly service includes", "Book a test ride this weekend"],
 "carousels": ["Which bike: commute -> cargo -> folding -> what each costs to run -> test ride", "Battery care -> charging -> winter -> storage -> lifespan"],
 "videoArc": "Morning traffic jam -> rider glides past on a bike lane -> hill climb with assist -> parks and unclips the battery -> charging at the desk -> test ride booking card",
 "typeVoices": ["swiss-grotesk", "bold-geo", "geometric-tech"],
 "moments": ["Spring", "Bike to work day", "Summer", "Back to school", "Black Friday", "Christmas"],
 "regulated": "State motor power and speed class truthfully; range only from a stated test"
}
```

```json
{
 "id": "sustainable-goods",
 "label": "Sustainable and zero-waste products",
 "kind": "product",
 "parent": "ecommerce",
 "match": ["sustainable", "zero waste", "eco-friendly", "refill", "refillery", "plastic-free", "reusable", "upcycled", "compostable", "low waste", "eco store", "circular", "secondhand"],
 "show": "The product in daily use: refills poured into a customer's own jar, the reusable item after a year of wear, the packaging opened with nothing to throw away",
 "proof": ["Material and certification named precisely", "What happens to packaging at end of life", "Supplier or maker shown", "Repair or take-back terms", "Customer review with permission"],
 "wants": "Things that work as well as the usual product, honest claims, prices that make sense over time and less rubbish in the bin",
 "doubts": "Greenwashing, vague 'eco' labels, products that wear out fast, higher prices for the same thing",
 "cliches": ["Product on moss with a leaf", "Globe in cupped hands", "Green everything with a recycling symbol"],
 "angles": ["After a year of daily use", "What 'compostable' means here, exactly", "Bring your own jar: how refill works", "What we haven't fixed yet"],
 "carousels": ["One product's life: material -> made -> used -> repaired -> end of life", "Five labels decoded -> what each really means"],
 "videoArc": "Overflowing bin under a sink -> customer refills a jar at the counter -> product used through a week -> worn item repaired -> empty bin -> shop card",
 "typeVoices": ["warm-serif", "quiet-minimal", "personal-note"],
 "moments": ["Earth Day", "Plastic Free July", "Black Friday", "Christmas", "Spring cleaning", "World Environment Day"],
 "regulated": "No vague green claims: name the material, the certification and the part of the product it covers (EU, UK CMA)"
}
```

```json
{
 "id": "live-commerce-seller",
 "label": "Marketplace and live-selling shop",
 "kind": "digital",
 "parent": "ecommerce",
 "match": ["live selling", "live shopping", "live sale", "tiktok shop", "shopee", "lazada", "tokopedia", "marketplace seller", "online seller", "reseller", "dropship", "flash sale", "mine na"],
 "show": "The seller live on a phone at their real table, products held up close to the lens, stock shelves behind, orders packed and labelled in a pile the same night",
 "proof": ["Shop rating and sold counts as shown in the app", "Real stock and packing shown", "Return and cash-on-delivery terms", "Customer unboxing with permission", "Live schedule"],
 "wants": "A good deal they can see is real, fast shipping, easy returns and a seller who answers in the comments",
 "doubts": "Fake or different items, slow shipping, sizes that don't fit, sellers that vanish, prices inflated before the 'discount'",
 "cliches": ["Exploding sale price graphics", "Fake countdown timer", "Stock shopping bags in a studio"],
 "angles": ["Live tonight at {time}: what we'll show", "Packed the same night, watch us", "Real size on a real person", "Your questions from last live, answered"],
 "carousels": ["How to buy in our live -> join -> comment -> checkout -> track", "This week's restock -> one item per slide with real close-ups"],
 "videoArc": "Seller goes live with a greeting -> item held close to camera -> comment questions read out -> size shown on a person -> orders packed at night -> next live schedule card",
 "typeVoices": ["festive-pop", "condensed-punch", "rounded-friendly"],
 "moments": ["11.11", "12.12", "Payday sales", "Ramadan", "Black Friday", "Lunar New Year"],
 "regulated": "A sale price must be measured against a real earlier price; no fake countdowns"
}
```

```json
{
 "id": "dance-martial-arts",
 "label": "Dance and martial arts studio",
 "kind": "venue",
 "parent": "fitness",
 "match": ["dance studio", "dance classes", "dance school", "ballet", "salsa", "hip hop dance", "martial arts", "karate", "taekwondo", "jiu jitsu", "bjj", "muay thai", "kickboxing", "mma"],
 "show": "A real class in the studio: the instructor correcting a stance, kids bowing in, a routine run at full speed, belt grading or a showcase on stage",
 "proof": ["Instructor's grade, lineage or training", "Class timetable by level", "Free trial class", "Grading or showcase results", "Parent or student review with permission"],
 "wants": "Classes at their level, a teacher who notices them, a friendly room for beginners, and for kids, discipline and confidence they can see",
 "doubts": "Being the only beginner, injury, long contracts, instructors with made-up credentials, classes too big to get attention",
 "cliches": ["Silhouette high kick at sunset", "Stock ballerina in spotlight", "Flames behind a fighter"],
 "angles": ["Your first class, minute by minute", "One correction that changed this student's kick", "Grading day, from nerves to new belt", "Beginners' class: everyone starts here"],
 "carousels": ["The path: trial -> beginner -> first grading -> intermediate -> showcase", "Five things to bring to a first class -> one per slide"],
 "videoArc": "Nervous beginner at the door -> warm-up together -> instructor corrects a stance -> drill at speed -> class bows out smiling -> free trial card",
 "typeVoices": ["arena-condensed", "expressive-grotesk", "bold-geo"],
 "moments": ["New Year", "Back to school", "Summer camps", "Grading weeks", "Christmas showcase", "School holidays"]
}
```

```json
{
 "id": "fashion-designer-atelier",
 "label": "Fashion designer and made-to-measure atelier",
 "kind": "hybrid",
 "parent": "fashion",
 "match": ["fashion designer", "atelier", "made to measure", "bespoke tailoring", "couture", "bridal couture", "custom dresses", "aso ebi", "ankara", "occasion wear", "bespoke suits", "designer label", "custom outfit"],
 "show": "The designer pinning fabric on a client at a fitting, the sketch next to the finished garment, hand embroidery close, the client wearing it at the real event",
 "proof": ["Fittings and timeline stated", "Fabric named and shown", "Real client wearing it, with permission", "Price range per garment type", "Alterations policy"],
 "wants": "A garment that fits perfectly, ready on time for the event, fabric that looks expensive and a designer who listens",
 "doubts": "Missed deadlines before a wedding, 'what I ordered vs what I got', poor finishing, prices rising after the deposit",
 "cliches": ["Runway stock with flashes", "Needle and thread clip art", "Model on a white void"],
 "angles": ["From sketch to the wedding day", "Three fittings, and why each matters", "This fabric, up close", "Order by {date} for the season"],
 "carousels": ["The process: consultation -> sketch -> fabric -> first fitting -> final fitting -> event", "How to brief a designer -> one tip per slide"],
 "videoArc": "Sketch on paper -> fabric cut on the table -> fitting with pins -> embroidery close-up -> client turns in the mirror -> book a consultation card",
 "typeVoices": ["didone-luxe", "editorial-serif", "studio-pair"],
 "moments": ["Wedding season", "Eid", "Christmas", "Graduation", "New Year's Eve", "Diwali"]
}
```

```json
{
 "id": "driving-school",
 "label": "Driving school",
 "kind": "service",
 "parent": "education",
 "match": ["driving school", "driving lessons", "driving instructor", "learn to drive", "driving test", "road test", "driving licence", "driving license", "automatic lessons", "intensive driving course", "driving institute"],
 "show": "The instructor beside a learner in the real car on a real street, the dual controls, a parking manoeuvre practised, the moment the learner gets the test result",
 "proof": ["Instructor licence or approval", "Lesson price and package contents", "Pass results reported with the count behind them", "Car models used", "Learner review with permission"],
 "wants": "A patient instructor, lessons at times that fit, a pass at the first or second attempt and fair package pricing",
 "doubts": "Shouting instructors, packages padded with lessons they don't need, cancelled slots, high fail rates",
 "cliches": ["Car keys dangling", "L-plate clip art", "Stock teen giving thumbs up in a car"],
 "angles": ["The roundabout everyone fears, broken down", "What happens in your first lesson", "Mock test before the real one", "Passed today: the learner's own words"],
 "carousels": ["Lesson plan: controls -> junctions -> roundabouts -> parking -> mock test -> test day", "Five reasons people fail the test -> how we practise each"],
 "videoArc": "Nervous learner adjusts the mirror -> instructor explains a junction -> smooth turn on a real road -> parking practice -> test result moment -> book a lesson card",
 "typeVoices": ["sturdy-grotesk", "rounded-friendly", "bold-geo"],
 "moments": ["Summer holidays", "Exam season", "New Year", "Back to school", "Birthdays", "Graduation"],
 "regulated": "Pass rates only with the number of tests behind them; never 'guaranteed pass'"
}
```

```json
{
 "id": "nursery-childcare",
 "label": "Nursery, preschool and childcare",
 "kind": "venue",
 "parent": "education",
 "match": ["nursery", "preschool", "daycare", "day care", "childcare", "kindergarten", "early years", "montessori", "play school", "after school club", "creche", "toddler classes"],
 "show": "Teachers and children at real activities in the setting: messy play, reading corner, garden time, lunch at small tables; children's faces only with parent consent",
 "proof": ["Licence and latest inspection grade", "Staff-to-child ratio and qualifications", "Daily routine", "Fees and hours", "Parent review with permission"],
 "wants": "A safe, warm place where their child is known by name, qualified staff, daily updates and hours that fit work",
 "doubts": "Safety and safeguarding, staff turnover, sick children mixing, children left in front of screens, waiting lists",
 "cliches": ["ABC blocks and crayons clip art", "Stock child with a graduation cap", "Rainbow everything"],
 "angles": ["A day here, hour by hour", "Who looks after your child, by name", "What we send you every afternoon", "Settling-in week, step by step"],
 "carousels": ["The day: drop-off -> circle time -> play -> lunch -> nap -> garden -> pickup", "Questions to ask on any nursery visit -> our answers"],
 "videoArc": "Morning drop-off with a wave -> circle time song -> hands in paint -> garden play -> parent reads the daily update -> book a visit card",
 "typeVoices": ["rounded-friendly", "humanist-care", "chunky-serif"],
 "moments": ["Back to school", "Admissions season", "Summer camps", "Children's Day", "Mother's Day", "Christmas"],
 "regulated": "Show children only with written parent consent; state the real inspection grade"
}
```

```json
{
 "id": "printing-signage",
 "label": "Printing and signage",
 "kind": "service",
 "parent": "b2b",
 "match": ["printing", "print shop", "printing press", "signage", "signs", "business cards", "banners", "large format printing", "vehicle wraps", "packaging printing", "flyers", "shop signage", "3d signage"],
 "show": "Real jobs on the press or plotter, a proof checked under light, a shop sign being fitted at night, the vehicle wrap peeled smooth, a stack of finished boxes",
 "proof": ["Proof approved before printing", "Turnaround stated per product", "Materials and finishes named", "Real client jobs with permission", "Reprint policy"],
 "wants": "Colours that match, deadlines met for launches and events, a proof before printing and someone who fixes a file problem",
 "doubts": "Colours off-brand, missed event dates, low-res prints, signs that fade or peel, hidden setup fees",
 "cliches": ["CMYK splash explosion", "Blank mockup business card on marble", "Stock printer with paper flying"],
 "angles": ["From file to fitted sign in one week", "Why we send a proof first", "This wrap, peel by peel", "Same-day prints before your event"],
 "carousels": ["A sign job: survey -> design proof -> fabrication -> fitting -> lit at night", "Paper and finish guide -> matte -> gloss -> soft-touch -> foil"],
 "videoArc": "File on screen -> proof checked under light -> press running -> cutting and finishing -> sign fitted on a shopfront -> lit at night -> quote card",
 "typeVoices": ["swiss-grotesk", "condensed-punch", "sturdy-grotesk"],
 "moments": ["Ramadan / Diwali packaging season", "Election season", "Back to school", "Christmas", "Exhibition season", "New Year"]
}
```

```json
{
 "id": "freight-logistics",
 "label": "Freight forwarding and logistics",
 "kind": "service",
 "parent": "b2b",
 "match": ["freight forwarding", "freight forwarder", "logistics company", "shipping company", "sea freight", "air freight", "customs clearance", "warehousing", "3pl", "fulfilment centre", "cargo", "container shipping", "last mile"],
 "show": "The real warehouse floor with racking and staff picking, a container loaded and sealed, the customs paperwork desk, the tracking screen a client sees",
 "proof": ["Licences and memberships held", "Lanes and transit times stated", "Tracking screens shown", "Client case with permission", "Insurance options explained"],
 "wants": "Goods arriving when promised, clear landed cost, customs handled without surprises and one contact who answers",
 "doubts": "Demurrage and hidden charges, goods stuck in customs, damage without claims help, nobody answering during a delay",
 "cliches": ["Globe with glowing flight paths", "Stock container ship at sunset", "Handshake over a map"],
 "angles": ["Where your container is right now, on the screen", "Landed cost, every line", "Customs: what holds goods and how we prevent it", "Inside our warehouse at peak season"],
 "carousels": ["A shipment: booking -> pickup -> port -> customs -> warehouse -> delivered", "Five charges importers miss -> each explained"],
 "videoArc": "Order confirmed -> forklift loads pallets -> container sealed -> customs papers stamped -> tracking map updates -> delivery at the client's dock -> quote card",
 "typeVoices": ["swiss-grotesk", "sturdy-grotesk", "geometric-tech"],
 "moments": ["Peak season", "Lunar New Year shutdown", "Black Friday", "Ramadan", "Year end", "Fiscal year start"]
}
```

```json
{
 "id": "mortgage-broker",
 "label": "Mortgage broker and home finance",
 "kind": "service",
 "parent": "finance",
 "match": ["mortgage broker", "mortgage advisor", "mortgage adviser", "home loan", "home finance", "remortgage", "first time buyer", "mortgage pre-approval", "islamic home finance", "buy to let mortgage", "refinance"],
 "show": "The adviser with a couple at a desk going through real documents, a pre-approval letter, the keys handed over at the new home with the adviser in the photo",
 "proof": ["Regulator registration number", "How the broker is paid (fee or commission)", "Lender panel size stated", "Case study with permission", "Required risk warning"],
 "wants": "The best rate they can actually get, someone to handle paperwork, honest advice on what they can afford and a quick approval",
 "doubts": "Hidden broker fees, being steered to one lender, rates that change at the end, rejections late in the purchase",
 "cliches": ["House-shaped piggy bank", "Key on a calculator", "Stock couple holding a cardboard house"],
 "angles": ["What a lender looks at first", "How we're paid, in plain words", "From pre-approval to keys: the steps", "Fixed or variable: a real comparison"],
 "carousels": ["Buying: budget -> documents -> pre-approval -> offer -> valuation -> completion", "Five things that delay a mortgage -> how to avoid each"],
 "videoArc": "Couple at a laptop with listings -> adviser call with documents -> pre-approval letter arrives -> viewing -> keys handed over -> book a free call card with the risk warning",
 "typeVoices": ["classic-trust", "swiss-grotesk", "humanist-care"],
 "moments": ["Spring moving season", "New Year", "Interest rate announcements", "Property expo season", "Fiscal year end", "Back to school"],
 "regulated": "UK: show the 'your home may be repossessed' warning; state registration; no rate without its terms"
}
```

```json
{
 "id": "brewery-winery",
 "label": "Brewery, winery and taproom",
 "kind": "hybrid",
 "parent": "restaurant",
 "match": ["brewery", "craft beer", "taproom", "microbrewery", "winery", "vineyard", "wine bar", "distillery", "craft spirits", "cider", "brewpub", "wine tasting"],
 "show": "The brewer at the real tanks, grain or grapes in hand, the pour at the taproom bar, friends at a table over food, the label on the can or bottle",
 "proof": ["Style, ABV and ingredients stated", "Brewer or winemaker named", "Tasting notes in plain words", "Events calendar", "Competition medals actually won"],
 "wants": "Something worth trying, a taproom with good company and food, new releases to look forward to and staff who explain",
 "doubts": "Overpriced hype, beers that taste the same, poor food, rowdy rooms",
 "cliches": ["Splash of beer in slow motion", "Hops on rustic wood", "Stock friends clinking glasses at sunset"],
 "angles": ["Brew day for this release", "Three styles for someone new to craft beer", "Taproom quiz night this week", "What changed in this year's harvest"],
 "carousels": ["Grain to glass -> mash -> boil -> ferment -> condition -> pour", "Tasting flight guide -> one glass per slide"],
 "videoArc": "Grain poured into the mash tun -> steam and stirring -> tanks and the brewer tasting -> can or bottle filled -> pour at the taproom -> visit card with age notice",
 "typeVoices": ["heritage-slab", "chunky-serif", "condensed-punch"],
 "moments": ["Oktoberfest", "Summer", "Christmas", "Harvest season", "St Patrick's Day", "New Year's Eve"],
 "regulated": "Adults only: no under-25 looking people, no link to driving or performance; age-gate ads; never for Gulf audiences"
}
```

```json
{
 "id": "property-management",
 "label": "Property management",
 "kind": "service",
 "parent": "real-estate",
 "match": ["property management", "property manager", "letting agent", "rental management", "tenant management", "landlord services", "building management", "facilities management", "rent collection", "block management", "owners association"],
 "show": "The manager at a real property: inspection checklist on a tablet, a repair being fixed, the owner's monthly report on screen, the handover of keys to a tenant",
 "proof": ["Licence or association membership", "Fee as a share of rent, stated", "Sample monthly owner report", "Response time for repairs", "Owner review with permission"],
 "wants": "Rent on time, good tenants, repairs handled without calls at night, and a clear monthly report",
 "doubts": "Empty months, bad tenants, inflated repair bills, a manager who answers slowly, hidden fees",
 "cliches": ["Keys in a hand on a white background", "House icon with a shield", "Stock landlord on a sofa with a laptop"],
 "angles": ["What an owner's monthly report shows", "From vacant to let: the steps", "Repairs: who calls whom, and how fast", "Our fee, and what's inside it"],
 "carousels": ["Tenant journey: listing -> viewing -> checks -> contract -> move-in -> inspections", "Five costs landlords forget -> each one"],
 "videoArc": "Vacant flat -> photos and listing -> viewing with a tenant -> contract signed -> repair fixed fast -> owner reads the report -> free appraisal card",
 "typeVoices": ["classic-trust", "swiss-grotesk", "sturdy-grotesk"],
 "moments": ["Moving season", "New Year", "Summer", "Back to school", "Tax return deadlines", "Year end"]
}
```

```json
{
 "id": "optician",
 "label": "Optician and eye care",
 "kind": "hybrid",
 "parent": "healthcare",
 "match": ["optician", "optometrist", "eye test", "eye exam", "eye care", "opticians", "contact lenses", "prescription glasses", "optical store", "kids eye test", "vision test"],
 "show": "The optometrist running a real eye test, the frame wall, a customer trying frames at the mirror with the optician, lenses fitted in the workshop",
 "proof": ["Optometrist registration", "What the eye test checks", "Lens options and prices", "Frame warranty", "Customer review with permission"],
 "wants": "An accurate prescription, frames that suit their face, lenses explained without upselling and glasses ready fast",
 "doubts": "Upselling expensive coatings, wrong prescriptions, frames that break, children's eye tests missed",
 "cliches": ["Eye chart as wallpaper", "Glasses floating with lens flare", "Stock model in clear frames on a white void"],
 "angles": ["What happens in a full eye test", "Lens coatings: which ones are worth it", "Frames for your face shape, tried on", "Kids' eyes before the school term"],
 "carousels": ["The eye test: history -> vision -> eye pressure -> retina photo -> prescription", "Lens guide -> single vision -> varifocal -> blue light claims -> sun"],
 "videoArc": "Customer squints at a phone -> eye test in the room -> frames tried at the mirror -> lenses cut and fitted -> clear vision moment -> book an eye test card",
 "typeVoices": ["humanist-care", "swiss-grotesk", "quiet-minimal"],
 "moments": ["Back to school", "World Sight Day", "Summer", "New Year", "Black Friday", "Exam season"],
 "regulated": "Eye tests are health services: no cure claims; blue-light benefits only as evidence supports"
}
```

```json
{
 "id": "pool-services",
 "label": "Pool building and maintenance",
 "kind": "service",
 "parent": "local",
 "match": ["pool cleaning", "pool maintenance", "pool service", "swimming pool construction", "pool builder", "pool repair", "pool renovation", "pool pump", "pool tiles", "pool contractor", "pool installation"],
 "show": "The technician testing water at a real pool, the green pool turned clear, the excavation and steel of a new build, the finished pool lit at dusk",
 "proof": ["Own before/after of a real pool", "Licence and insurance", "Maintenance visit checklist", "Build timeline stages", "Owner review with permission"],
 "wants": "Clear, safe water all season, equipment that doesn't break, visits on schedule, and for a new pool, a builder who finishes on time",
 "doubts": "Green water between visits, chemical burns, pumps replaced unnecessarily, build delays and leaks",
 "cliches": ["Stock model on a float", "Perfect turquoise water with no pool around it", "Splash clip art"],
 "angles": ["Green to clear in three visits", "What a weekly visit checks", "A pool build, week by week", "Pre-summer service slots"],
 "carousels": ["New pool: design -> dig -> steel -> plumbing -> tiles -> fill -> first swim", "Water test: chlorine -> pH -> alkalinity -> what each does"],
 "videoArc": "Green pool on arrival -> water test strip close-up -> brushing and vacuum -> filter cleaned -> clear water the next week -> service plan card",
 "typeVoices": ["sturdy-grotesk", "bold-geo", "workwear-slab"],
 "moments": ["Summer heat", "Spring", "School holidays", "Winter closing", "Eid holidays", "Christmas"]
}
```

```json
{
 "id": "language-school",
 "label": "Language school",
 "kind": "service",
 "parent": "education",
 "match": ["language school", "english classes", "english course", "spoken english", "arabic classes", "spanish classes", "french classes", "german classes", "language courses", "language centre", "esl", "learn english", "language institute"],
 "show": "A small real class mid-conversation, the teacher correcting pronunciation, a placement test, learners using the language outside: ordering, a job interview role-play",
 "proof": ["Teacher qualifications", "Levels mapped to a known framework", "Class size and hours", "Placement test offered", "Learner story with permission"],
 "wants": "To speak with confidence quickly, a class at their level, a teacher who corrects them, and a certificate if they need one",
 "doubts": "Classes too big to speak, mixed levels, grammar drills with no speaking, promised fluency that never arrives",
 "cliches": ["Speech bubbles with flags", "Stock students laughing at a laptop", "Globe with graduation cap"],
 "angles": ["Your first class: you'll speak in ten minutes", "Which level are you? Take the test", "The mistake every learner makes, fixed", "Practise for the interview, not the textbook"],
 "carousels": ["Levels: beginner -> elementary -> intermediate -> upper -> advanced -> what you can do at each", "Five phrases for your first week at work -> one per slide"],
 "videoArc": "Learner hesitates at a café counter -> class role-play of the same scene -> teacher fixes a word -> learner orders confidently -> placement test card",
 "typeVoices": ["rounded-friendly", "multiscript-soft", "humanist-care"],
 "moments": ["Back to school", "New Year", "Summer break", "Exam season", "Ramadan learning", "International Mother Language Day"]
}
```

```json
{
 "id": "home-care-elderly",
 "label": "Home care and elderly care",
 "kind": "service",
 "parent": "healthcare",
 "match": ["home care", "elderly care", "senior care", "caregiver", "home nursing", "care home", "nursing home", "dementia care", "home health aide", "companion care", "live-in care", "respite care"],
 "show": "A carer with an older person at home doing real things: a walk, a meal, medication checked from a box, the family on a video call; faces only with consent",
 "proof": ["Licence and inspection rating", "Carer vetting and training", "Care plan example", "Hourly or weekly price", "Family review with permission"],
 "wants": "A kind, trained carer who stays the same person, safety at home, updates for the family, and dignity for their parent",
 "doubts": "Rotating strangers, missed visits, neglect, costs that climb, a parent who refuses help",
 "cliches": ["Wrinkled hands holding a heart", "Stock grandparent laughing at a tablet", "Sunset walk in silhouette"],
 "angles": ["The same carer, every morning", "What a care plan looks like", "How we vet and train our carers", "What families see in the daily update"],
 "carousels": ["Starting care: call -> home visit -> care plan -> carer introduced -> first week -> review", "Signs a parent may need help at home -> each sign"],
 "videoArc": "Morning knock on the door -> carer greets by name -> breakfast together -> medication checked -> short walk -> family call -> free assessment card",
 "typeVoices": ["humanist-care", "warm-serif", "classic-trust"],
 "moments": ["World Alzheimer's Day", "Christmas", "Eid", "Winter", "Mother's Day", "Father's Day"],
 "regulated": "Care services follow health ad rules; show people only with consent; no medical outcome claims"
}
```

```json
{
 "id": "device-repair",
 "label": "Phone and laptop repair",
 "kind": "service",
 "parent": "local",
 "match": ["phone repair", "mobile repair", "screen replacement", "laptop repair", "computer repair", "battery replacement", "iphone repair", "data recovery", "tablet repair", "repair shop", "console repair", "water damage repair"],
 "show": "The technician at the bench opening a real phone, the cracked screen next to the new one, a battery swapped, the device handed back working while the customer waits",
 "proof": ["Repair warranty in months", "Parts grade stated (original or compatible)", "Price list per model", "Repair time while you wait", "Customer review with permission"],
 "wants": "A fast fix at a fair price, their data safe, good parts, and a warranty if it fails again",
 "doubts": "Cheap parts swapped in, data snooping or loss, repairs that fail in a week, being told to buy a new device",
 "cliches": ["Shattered screen explosion graphic", "Wrench and phone icon", "Stock technician with a magnifier"],
 "angles": ["Screen fixed while you have a coffee", "Original or compatible parts: the difference", "Your data stays yours: how we handle it", "Worth repairing? Our honest answer"],
 "carousels": ["The repair: diagnosis -> quote -> repair -> test -> handover -> warranty", "Battery health: signs -> check -> swap -> care tips"],
 "videoArc": "Cracked phone handed over -> heat pad and opening -> old screen out -> new screen fitted -> touch test -> handed back with warranty card",
 "typeVoices": ["dev-mono", "sturdy-grotesk", "geometric-tech"],
 "moments": ["New phone launches", "Back to school", "Black Friday", "Summer", "Exam season", "Christmas"]
}
```

```json
{
 "id": "party-balloons-decor",
 "label": "Party decor and balloon studio",
 "kind": "hybrid",
 "parent": "local",
 "match": ["balloons", "balloon decor", "balloon arch", "party decor", "party supplies", "birthday decor", "baby shower decor", "gender reveal", "event decor", "party planner", "balloon bouquet", "party setup"],
 "show": "The real setup going up in a living room or hall: the arch built balloon by balloon, the backdrop with the child's name, the room before and after, the family's first look",
 "proof": ["Real setups shown with permission", "Package contents and sizes", "Setup and removal times", "Delivery areas", "Customer review with permission"],
 "wants": "A setup that looks like the photo, on time before guests, colours that match the theme and someone who clears it away",
 "doubts": "Smaller than pictured, balloons that pop or droop by evening, late setup, extra charges for delivery",
 "cliches": ["Confetti explosion graphic", "Stock child blowing candles", "Floating balloons on a white void"],
 "angles": ["Two hours before the party: our setup", "Exactly what each package includes", "Same room, before and after", "Themes this season"],
 "carousels": ["Setup: brief -> colours -> build -> backdrop -> table -> first look", "Package guide -> small -> medium -> grand -> what each includes"],
 "videoArc": "Empty living room -> team carries in balloon bags -> arch built in timelapse -> name backdrop placed -> child walks in and gasps -> booking card",
 "typeVoices": ["festive-pop", "rounded-friendly", "chunky-serif"],
 "moments": ["Birthdays", "Eid", "Graduation", "National Day", "Christmas", "New Year's Eve"]
}
```
