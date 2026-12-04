# Sectors: Round 10, Gulf, regional and new-economy businesses (group C)

Research date: 2026-12-02. Method: web searches (standard mode) over regulator
pages, trade guides and platform help centres, plus the patterns already
recorded for the 86 Round 9 sectors. Regulator points below were checked
against the sources listed; where a source was a secondary summary it is
marked as such and the rule is written conservatively (what to avoid, not
what is allowed). Everything is written in our own words; no brand is named
inside the sector entries.

Duplicates checked against the existing 86 and skipped (the existing sector
already covers them): off-plan real estate (`real-estate-developer`), luxury
car rental (`car-rental`), car detailing / PPF (`auto-repair-detailing`),
abaya / modest fashion (`modest-fashion`), oud and perfume / bakhoor
(`fragrance`), gold and jewellery (`jewellery`), karak / tea café (`cafe`,
"karak" added as a match term), ramen / izakaya (`restaurant`), convenience
store (`grocery-store`), cram school / tuition (`education-tutoring`),
wedding planner (`wedding-events`), coworking (`coworking-space`), pharmacy
(`pharmacy`), insurance broker (`insurance`), fintech app (`fintech-banking`),
gaming café (`esports-gaming`), pilates studio (`yoga-pilates`), laundry app
(`laundry-tailoring`), specialty coffee roaster (`coffee-tea-brand`), interior
fit-out (`interior-design`), solar installer (`solar-energy-products`),
recruitment agency (`recruitment-hr`), NGO / charity (`nonprofit-charity`).

Sources (regulation and practice):

| Topic | Source | Licence / use |
|---|---|---|
| Medical ads on social media (Dubai) | DHA, Standards for Medical Advertisement Content in Social Media (2022); Khaleej Times and Gulf News summaries | Facts only, paraphrased |
| Health ad approval (UAE federal) | MOHAP, Guidelines for Health Advertisement Approval | Facts only, paraphrased |
| Holiday home permits (Dubai, Abu Dhabi) | Dubai DET holiday-homes customer journey; Gulf News on Abu Dhabi licence numbers on listings; Property Finder help centre | Facts only, paraphrased |
| Hajj and Umrah operators | Pakistan MoRA Hajj Policy 2026 and 2027-30; Arab News on verifying approved operators; Saudi haj.gov.sa operator check | Facts only, paraphrased |
| Coding bootcamp outcomes | CIRR standards; National Consumers League on bootcamp claims | Facts only, paraphrased |
| Medical tourism | Patient-facing guides from hospital accreditation bodies; DHA before/after rules applied by analogy | Facts only, paraphrased |

```json
{
 "id": "holiday-homes",
 "label": "Holiday homes and short-let rentals",
 "kind": "venue",
 "parent": "hospitality",
 "match": ["holiday homes", "holiday home", "short let", "short-term rental", "vacation rental", "vacation home", "airbnb host", "holiday apartment", "short stay", "chalet rental", "beach house rental", "furnished apartments"],
 "show": "The real unit as a guest finds it: the made bed with the actual view, the kitchen set for a family, the pool or balcony, the building lobby and the walk to the beach or metro",
 "proof": ["Holiday home permit number on every listing", "Guest review quoted with permission", "Exact distance to the beach, metro or landmark", "Check-in steps and who answers at night", "Cleaning checklist used between stays"],
 "wants": "A place that matches the photos, easy self check-in, clean linen, a host who answers fast and a fair total price with fees shown",
 "doubts": "Photos that lie, hidden cleaning or deposit fees, noisy building, no one answering at 2am, a permit that isn't real",
 "cliches": ["Empty wide-angle room stretched to look huge", "Champagne on the bed", "Stock couple in bathrobes"],
 "angles": ["The view from this exact balcony", "Check in at midnight without calling anyone", "Everything in the price, shown before you book", "Five minutes on foot to the beach, filmed"],
 "carousels": ["Arrival -> lobby -> door code -> living room -> bedroom -> view -> book", "What our cleaners check between every guest -> one step per slide -> book"],
 "videoArc": "Suitcase rolls into the real lobby -> door opens on the living room -> slow walk to the balcony view -> kitchen and bedroom details -> walk to the beach or metro -> permit and booking link card",
 "typeVoices": ["quiet-minimal", "warm-serif", "luxe-kufi"],
 "moments": ["Winter sun season", "Eid holidays", "Summer holidays", "New Year's Eve", "School holidays", "Christmas"],
 "regulated": "Dubai and Abu Dhabi need the unit's own holiday home permit number on every listing and ad"
}
```

```json
{
 "id": "dates-arabic-sweets",
 "label": "Dates and Arabic sweets",
 "kind": "product",
 "parent": "grocery",
 "match": ["dates", "medjool", "ajwa", "sukkari", "khalas", "stuffed dates", "arabic sweets", "kunafa", "baklava", "maamoul", "date boxes", "date shop", "luqaimat", "halwa"],
 "show": "The real dates or sweets close: a split date showing the flesh, kunafa cut from the tray, maamoul pressed in the wooden mould, the gift box opened on a majlis table",
 "proof": ["Variety and origin named (farm or region)", "Harvest season stated", "Made fresh daily, with the kitchen shown", "Box sizes and what is inside, counted", "Customer gifting review with permission"],
 "wants": "Fresh, soft dates of a named variety, sweets made that day, a box that looks generous enough to gift and arrives on time for Ramadan or Eid",
 "doubts": "Dry or old stock, sugar-coated cheap dates in a fancy box, sweets made days ago, boxes half empty under the tissue",
 "cliches": ["Glowing crescent and lantern over every product", "Gold sparkle overlays", "Stock desert dunes"],
 "angles": ["This week's harvest, opened in front of you", "One variety, three ways to serve at iftar", "What is really inside a gift box", "Kunafa cut minutes before delivery"],
 "carousels": ["Five varieties -> taste, texture and best use each -> which to gift -> order", "From farm to box -> sorting -> packing -> sealing -> delivered for iftar"],
 "videoArc": "Hands open a box -> a date split to show soft flesh -> stuffed with nuts -> kunafa cheese pull from the tray -> box closed with a ribbon -> delivery cut-off for Ramadan card",
 "typeVoices": ["luxe-kufi", "warm-serif", "multiscript-soft"],
 "moments": ["Ramadan", "Eid ul Fitr", "Eid ul Adha", "Date harvest season", "National Day", "Wedding season"]
}
```

```json
{
 "id": "aesthetic-clinic",
 "label": "Aesthetic and dermatology clinic",
 "kind": "service",
 "parent": "healthcare",
 "match": ["aesthetic clinic", "aesthetics clinic", "medical aesthetics", "botox", "fillers", "dermal fillers", "laser hair removal", "skin booster", "hydrafacial", "cosmetic dermatology", "anti-aging clinic", "lip filler", "cosmetic clinic", "derma clinic"],
 "show": "The licensed doctor or nurse consulting a client at a mirror, the treatment room and device, the skin analysis screen; aftercare explained in plain words, never a needle in the lips",
 "proof": ["Practitioner's licence and specialty named", "Unedited before/after, same person, same light, with written consent", "Device or product approval stated", "Consultation and aftercare steps", "Results vary disclaimer"],
 "wants": "A qualified doctor, natural-looking results, honest advice on what will not help, clear prices per area and real aftercare",
 "doubts": "Overfilled faces, unqualified injectors, edited before/after photos, pressure to buy packages, side effects nobody mentions",
 "cliches": ["Syringe beside a lip", "Flawless retouched model face", "Rose petals and spa stones"],
 "angles": ["What your first consultation really covers", "When we tell you not to treat", "The doctor behind the needle", "Aftercare: the first 48 hours"],
 "carousels": ["Myth -> truth about fillers -> what it can and can't do -> who it suits -> book a consultation", "Laser course: patch test -> session -> between sessions -> results vary -> book"],
 "videoArc": "Doctor greets a client -> skin analysis on screen -> plan explained at the mirror -> treatment room prepared -> aftercare card handed over -> licence and consultation booking card",
 "typeVoices": ["humanist-care", "quiet-minimal", "didone-luxe"],
 "moments": ["Wedding season", "Summer", "Eid", "Winter skin", "New Year", "Mother's Day"],
 "regulated": "Health ads need regulator approval; no 'best', 'safest', 'no side effects'; before/after only unedited with consent"
}
```

```json
{
 "id": "medical-tourism",
 "label": "Medical and dental tourism",
 "kind": "service",
 "parent": "healthcare",
 "match": ["medical tourism", "dental tourism", "health tourism", "hair transplant", "smile makeover abroad", "veneers abroad", "treatment abroad", "dental holiday", "fue hair transplant", "cosmetic surgery abroad", "medical travel"],
 "show": "The clinic's real operating or treatment room, the surgeon or dentist with the patient, the airport pickup car and hotel, the coordinator explaining the day-by-day plan",
 "proof": ["Clinic licence and accreditation named", "Surgeon's qualifications and specialty", "Day-by-day itinerary in writing", "What the package includes and excludes", "Aftercare and follow-up once home"],
 "wants": "A qualified surgeon, a clear all-in price, someone who handles airport, hotel and translation, and a plan for problems after flying home",
 "doubts": "Butchered results, a different doctor on the day, hidden extras, nobody to call once home, rushed treatment to fit a flight",
 "cliches": ["Perfect white teeth stock smile", "Passport and stethoscope flat-lay", "Before/after with different lighting"],
 "angles": ["Day one to day five, exactly", "Who you meet before anyone treats you", "What the package covers, line by line", "When something goes wrong after you fly home"],
 "carousels": ["Your trip: arrival -> consultation -> treatment day -> recovery -> check-up -> fly home -> aftercare", "Questions to ask any clinic abroad -> one per slide -> our answers"],
 "videoArc": "Patient lands and is met at arrivals -> hotel check-in -> consultation with the surgeon -> treatment room ready -> recovery check -> follow-up video call from home -> book a consultation card",
 "typeVoices": ["humanist-care", "classic-trust", "swiss-grotesk"],
 "moments": ["New Year", "Summer holidays", "Wedding season", "Winter", "Christmas", "Eid"],
 "regulated": "Same health ad rules as at home: no guaranteed results; unedited before/after with consent only"
}
```

```json
{
 "id": "pro-visa-services",
 "label": "PRO, visa and typing services",
 "kind": "service",
 "parent": "professional",
 "match": ["pro services", "typing centre", "typing center", "visa services", "golden visa", "visa renewal", "emirates id", "family visa", "attestation", "document clearing", "labour card", "residence visa", "iqama", "amer centre"],
 "show": "The counter or desk with a real file in progress, the checklist of documents for one visa type, the staff member on the phone with a client, the stamped passport handed back",
 "proof": ["Government-authorised centre or licence number", "Exact document list per service", "Processing steps with typical stages", "Fees shown as government fee plus service fee", "Client message of thanks with permission"],
 "wants": "To know exactly which papers to bring, one visit instead of five, a clear total with government fees split out, and updates without chasing",
 "doubts": "Rejected applications, surprise fees, being told the wrong documents, a centre that disappears with the passport",
 "cliches": ["Passport and airplane clip art", "Handshake over a desk", "Stock smiling family at an airport"],
 "angles": ["The exact papers for a family visa", "Government fee and our fee, side by side", "Renewing before it lapses: the dates that matter", "Done in one visit: here is how"],
 "carousels": ["Family visa: who qualifies -> documents -> medical -> ID -> stamping -> what it costs", "Five reasons applications get rejected -> how we check each one"],
 "videoArc": "Client arrives with a folder -> staff checks each document against a list -> forms typed -> tracking update on a phone -> passport handed back -> document checklist card",
 "typeVoices": ["swiss-grotesk", "multiscript-soft", "classic-trust"],
 "moments": ["Summer travel season", "Back to school", "Visa amnesty periods", "New Year", "Ramadan timings", "Eid holidays"],
 "regulated": "Only claim government authorisation actually held; never promise approval, the authority decides"
}
```

```json
{
 "id": "business-setup",
 "label": "Business setup and free zone company formation",
 "kind": "service",
 "parent": "professional",
 "match": ["business setup", "company formation", "company setup", "free zone", "freezone", "trade licence", "trade license", "mainland company", "llc formation", "company registration", "offshore company", "corporate tax registration", "bank account opening"],
 "show": "An adviser walking a founder through licence options on screen, the real trade licence document, the office or flexi-desk, the bank account opening meeting",
 "proof": ["Authorised agent status with the free zone or authority", "Package contents listed (licence, visas, desk)", "Typical timeline by step", "Renewal costs shown, not only year one", "Founder story told with permission"],
 "wants": "The right licence for the activity, a total cost with visas and renewal, a bank account that opens, and answers after payment",
 "doubts": "Cheap year-one packages with expensive renewals, wrong activity on the licence, bank account refusals, hidden office costs",
 "cliches": ["Skyline with a rocket", "Handshake and gold key", "Stock man in suit with briefcase"],
 "angles": ["Mainland or free zone: which fits your activity", "Year one and year two costs, both shown", "The bank account step nobody warns you about", "From application to licence: the real steps"],
 "carousels": ["Pick activity -> pick jurisdiction -> documents -> licence -> visa -> bank account -> renewal", "Five costs people forget when setting up -> each one -> ask us"],
 "videoArc": "Founder on a laptop with questions -> adviser call comparing two options -> documents uploaded -> licence PDF arrives -> bank meeting -> first invoice sent -> book a free consultation card",
 "typeVoices": ["swiss-grotesk", "classic-trust", "geometric-tech"],
 "moments": ["New Year", "Q1 planning", "Corporate tax deadlines", "Startup week", "GITEX and tech week", "Fiscal year start"],
 "regulated": "No guaranteed bank account or visa approval; state renewal fees alongside first-year prices"
}
```

```json
{
 "id": "hajj-umrah",
 "label": "Hajj and Umrah operators",
 "kind": "service",
 "parent": "travel",
 "match": ["umrah packages", "hajj packages", "umrah operator", "hajj operator", "hajj and umrah", "umrah tour", "umrah visa", "hajj group", "umrah group", "ziyarat", "makkah hotel", "madinah hotel"],
 "show": "The group leader briefing pilgrims, the actual hotel and its walk to the Haram, the bus and the Ziyarat stops, the guide teaching the rites before departure",
 "proof": ["Ministry licence or approved operator number", "Hotel names and real walking distance", "Group size and guide named", "What the package includes, line by line", "Pilgrim's words of thanks with permission"],
 "wants": "A licensed operator, hotels as close as promised, a scholar or guide who teaches the rites, care for elders and no stranded pilgrims",
 "doubts": "Unlicensed operators, hotels far from what was sold, cancelled flights, money taken and no visa, elders left without help",
 "cliches": ["Kaaba photo as decoration on a price list", "Glowing crescent and stars", "Stock pilgrims with sale stickers"],
 "angles": ["How far the hotel really is, walked and timed", "Your guide teaches the rites before you fly", "Package contents, nothing hidden", "Check our licence before you pay anyone"],
 "carousels": ["Before you fly -> visa -> training session -> flight -> hotel -> rites with the guide -> Ziyarat -> home", "How to check any operator is licensed -> each step -> our numbers"],
 "videoArc": "Training session in the office -> group at the airport -> hotel lobby and timed walk to the Haram -> guide with elders -> Ziyarat bus -> licence and booking card",
 "typeVoices": ["luxe-kufi", "classic-trust", "multiscript-soft"],
 "moments": ["Hajj season", "Ramadan", "Umrah season", "School holidays", "Winter Umrah", "Rabi ul Awwal"],
 "regulated": "Show the operator's approved licence; never sell Hajj without an official quota; treat holy sites with respect"
}
```

```json
{
 "id": "catering",
 "label": "Catering and majlis food service",
 "kind": "service",
 "parent": "restaurant",
 "match": ["catering", "catering services", "caterer", "event catering", "corporate catering", "majlis catering", "food trays", "buffet catering", "live cooking station", "party catering", "office lunches", "outdoor catering"],
 "show": "The team setting a real buffet or majlis spread on site, chefs at a live station, trays leaving the kitchen labelled, the table full before guests arrive",
 "proof": ["Food safety licence and kitchen shown", "Sample menu per head with what is included", "Events served, named with permission", "Tasting session offered", "Setup and cleanup steps stated"],
 "wants": "Food that arrives hot and on time, enough for every guest, staff who set up and clear away, and a per-head price agreed in writing",
 "doubts": "Running out of food, late delivery, cold dishes, extra charges for staff or equipment, a tasting that doesn't match the event",
 "cliches": ["Silver cloche on white tablecloth", "Stock chef tossing flames", "Empty banquet hall"],
 "angles": ["One hour before the guests: our setup", "What a per-head price includes here", "Tasting first, then you decide", "Iftar for the whole office, delivered on time"],
 "carousels": ["Event day: prep -> loading -> setup -> service -> cleanup -> book a tasting", "Three menus for three budgets -> what each includes -> enquire"],
 "videoArc": "Kitchen prep at dawn -> trays sealed and labelled -> van unloads at the venue -> buffet set in timelapse -> guests served at a live station -> tasting booking card",
 "typeVoices": ["warm-serif", "luxe-kufi", "sturdy-grotesk"],
 "moments": ["Ramadan iftar", "Eid", "Wedding season", "Christmas party season", "National Day", "Year end"]
}
```

```json
{
 "id": "beauty-retailer",
 "label": "Beauty retailer and K-beauty store",
 "kind": "hybrid",
 "parent": "beauty",
 "match": ["k-beauty", "korean skincare", "j-beauty", "beauty store", "beauty retailer", "cosmetics store", "beauty shop", "skincare store", "authentic korean", "beauty boutique", "multi-brand beauty", "korean beauty"],
 "show": "The shelves and testers in the real store, staff matching a routine to a customer's skin, products lined up by step, texture swatches on a hand, the order packed with samples",
 "proof": ["Authorised stockist or import papers", "Batch and expiry dates shown", "Ingredients named per product", "Staff routine picks for a skin type", "Customer review with permission"],
 "wants": "Authentic products, fresh stock, honest advice for their skin type, the full routine in one order and samples to try",
 "doubts": "Fakes and grey imports, expired stock, a store that pushes whatever is on margin, irritation from the wrong product",
 "cliches": ["Glass skin model retouched", "Pastel product pile with sparkles", "Cherry blossom on everything"],
 "angles": ["How to tell an authentic tube from a fake", "A routine for oily skin in a humid summer", "This week's restock, with expiry dates", "Ask our staff: one skin, one routine"],
 "carousels": ["Routine by step -> cleanser -> toner -> serum -> moisturiser -> sunscreen -> shop the set", "Spot a fake -> packaging -> batch code -> texture -> where we buy"],
 "videoArc": "Customer describes her skin -> staff picks three products from the shelf -> textures swatched on a hand -> expiry dates checked -> order packed with samples -> shop or visit card",
 "typeVoices": ["rounded-friendly", "quiet-minimal", "multiscript-soft"],
 "moments": ["11.11", "Black Friday", "Summer", "Winter skin", "Valentine's Day", "Eid"]
}
```

```json
{
 "id": "coding-bootcamp",
 "label": "Coding bootcamp and tech academy",
 "kind": "service",
 "parent": "education",
 "match": ["coding bootcamp", "learn to code", "coding school", "software engineering course", "data science course", "full stack course", "web development course", "ux course", "cybersecurity course", "tech academy", "career switch", "programming course"],
 "show": "Learners at real screens pair-programming, a mentor reviewing code, a demo day where a graduate presents a project, the actual curriculum on a wall",
 "proof": ["Outcomes report with method stated (who counted, when)", "Curriculum and hours", "Instructors' real roles", "Graduate projects shown with permission", "Payment and refund terms"],
 "wants": "Skills employers ask for, mentors who answer, a portfolio to show, honest odds of a job and a schedule that fits around work",
 "doubts": "Inflated placement rates, outdated curriculum, no job after paying a lot, being left alone with videos",
 "cliches": ["Green code rain", "Hoodie hacker in the dark", "Rocket launching from a laptop"],
 "angles": ["A week in the course, hour by hour", "What our outcomes report counts and doesn't", "A graduate's first project, explained by them", "Is this right for you? Three honest questions"],
 "carousels": ["Week 1 -> week 4 -> week 8 -> project -> demo day -> next cohort date", "How to read any bootcamp's job numbers -> one test per slide"],
 "videoArc": "Learner stuck on a bug at night -> mentor call screen-share -> fix runs -> team stand-up -> demo day presentation -> next cohort and info session card",
 "typeVoices": ["dev-mono", "geometric-tech", "swiss-grotesk"],
 "moments": ["New Year", "Cohort start and close dates", "Graduation", "Back to school", "Black Friday", "Summer break"],
 "regulated": "Job or salary figures only from a published outcomes report with its method; never 'job guaranteed'"
}
```

```json
{
 "id": "event-venue",
 "label": "Event venue and party space",
 "kind": "venue",
 "parent": "hospitality",
 "match": ["event venue", "event space", "party venue", "conference venue", "venue hire", "rooftop venue", "private dining room", "function room", "meeting venue", "party hall", "event hall", "venue rental"],
 "show": "The same room in three real setups (theatre, banquet, party) at its true size, the stage and AV, the entrance guests see, the team resetting between events",
 "proof": ["Capacity per layout, stated", "Floor plan and AV list", "Past events shown with permission", "What the hire fee includes", "Availability calendar"],
 "wants": "A room that fits the guest count, working AV, flexible catering, an easy arrival and a coordinator on the day",
 "doubts": "Rooms smaller than photos, extra fees for basics, noise from next door, AV that fails, a coordinator who vanishes",
 "cliches": ["Empty room with fish-eye lens", "Stock crowd with confetti", "Champagne tower"],
 "angles": ["One room, three setups", "What the hire fee covers", "Walk the guest's route from the car park", "Dates still open this season"],
 "carousels": ["Theatre -> classroom -> banquet -> cocktail -> what changes -> enquire", "Planning checklist: guests -> layout -> AV -> food -> timings -> book a visit"],
 "videoArc": "Empty room at dawn -> crew sets a banquet in timelapse -> AV test on stage -> guests arrive through the real entrance -> reset to a party layout -> book a site visit card",
 "typeVoices": ["editorial-serif", "deco-elegant", "swiss-grotesk"],
 "moments": ["Christmas party season", "Wedding season", "Year end", "Ramadan iftar", "Graduation", "Event and conference season"]
}
```

```json
{
 "id": "edtech-app",
 "label": "Education and learning app",
 "kind": "digital",
 "parent": "education",
 "match": ["edtech", "learning app", "language app", "exam prep app", "study app", "e-learning platform", "online learning platform", "tutoring app", "kids learning app", "flashcards", "lms", "quiz app"],
 "show": "A learner using the real app on a phone at a bus stop or desk, the actual lesson screen, a streak or progress screen, a parent checking a child's report",
 "proof": ["Real screens from the app", "Curriculum or exam board the content follows", "Store rating as shown in the store", "Free tier and price stated", "Learner story with permission"],
 "wants": "Short lessons that fit their day, progress they can see, content that matches their exam or level, and a fair price after the trial",
 "doubts": "Gamified fluff that teaches nothing, paywalls after day three, content not matched to their syllabus, kids' data",
 "cliches": ["Floating phone with confetti", "Graduation cap icon", "Stock child with headphones smiling at a tablet"],
 "angles": ["Ten minutes on the bus, one lesson done", "What the free plan really includes", "Built on your exam's syllabus", "A parent's weekly report, shown"],
 "carousels": ["Pick a goal -> placement test -> daily lesson -> review -> progress -> start free", "Three study mistakes -> how the app fixes each"],
 "videoArc": "Learner opens the app on the commute -> one lesson in real screens -> a hard question answered -> streak updates -> parent sees the report -> download card",
 "typeVoices": ["rounded-friendly", "geometric-tech", "multiscript-soft"],
 "moments": ["Back to school", "Exam season", "New Year", "Summer break", "Result days", "Ramadan learning"],
 "regulated": "Apps for children: follow child data and ad rules; no claims of grades or scores without evidence"
}
```

```json
{
 "id": "padel-racket-club",
 "label": "Padel and racket club",
 "kind": "venue",
 "parent": "fitness",
 "match": ["padel club", "padel courts", "padel court", "padel academy", "book a court", "pickleball", "tennis academy", "squash club", "racket club", "padel coaching", "padel tournament", "padel booking"],
 "show": "Real players mid-rally on the club's courts, a coach correcting a grip, the booking screen with open slots, the café and changing rooms between games",
 "proof": ["Court count and opening hours", "Coaches' certifications", "Booking app screens", "League and tournament results", "Member words with permission"],
 "wants": "Easy court booking at good times, players at their level, coaching that fixes their game, and a club they enjoy staying at",
 "doubts": "No courts at peak time, mismatched games, overpriced packages, a club that feels cliquey to beginners",
 "cliches": ["Ball frozen on fire", "Stock pro player in a studio", "Sweat splash slow-motion with no court"],
 "angles": ["First time? Here is your first hour", "Open courts tonight", "One fix our coach gives every beginner", "League night: find your level"],
 "carousels": ["Beginner's path -> intro class -> social games -> league -> coaching -> book", "Five shots every new player learns -> one per slide"],
 "videoArc": "Friends arrive after work -> rally on a lit court -> coach stops play to fix a grip -> same shot lands -> drinks at the club café -> book a court card",
 "typeVoices": ["arena-condensed", "bold-geo", "sturdy-grotesk"],
 "moments": ["New Year fitness", "Winter season", "Ramadan nights", "Summer", "National sports day", "Tournament weekends"]
}
```

```json
{
 "id": "pet-care-services",
 "label": "Pet grooming, boarding and vet care",
 "kind": "service",
 "parent": "local",
 "match": ["pet grooming", "dog grooming", "cat grooming", "pet boarding", "dog daycare", "pet hotel", "veterinary clinic", "vet clinic", "veterinarian", "mobile grooming", "pet spa", "dog walking", "pet sitting"],
 "show": "The groomer with a real dog on the table, the before and after of a matted coat, the boarding play area, the vet examining a pet with the owner beside",
 "proof": ["Groomer or vet qualifications", "Real before/after of a client's pet with permission", "Vaccination policy for boarding", "Price per breed or size", "Owner review with permission"],
 "wants": "A calm, safe place for their pet, a groomer who listens, updates while they are away and no injuries or stress",
 "doubts": "Rough handling, cuts and nicks, sick dogs mixing with theirs, being overcharged for matting, no updates",
 "cliches": ["Dog in sunglasses with confetti", "Stock puppy on white", "Paw print clip art"],
 "angles": ["Matted coat to comfortable, step by step", "Live photos while you're away", "What we check before any dog joins daycare", "Grooming for nervous dogs: how we go slowly"],
 "carousels": ["Groom day: check-in -> bath -> dry -> cut -> nails -> pickup", "Signs your dog needs a groom -> each sign -> book"],
 "videoArc": "Owner hands over a scruffy dog -> gentle bath -> blow-dry close-up -> careful trim -> reveal to the owner -> book a groom card",
 "typeVoices": ["rounded-friendly", "humanist-care", "chunky-serif"],
 "moments": ["Summer heat", "Christmas", "Eid holidays", "World Pet Day", "Shedding season", "School holidays"],
 "regulated": "Vet services follow veterinary advertising rules: no cure claims"
}
```

```json
{
 "id": "cloud-kitchen",
 "label": "Cloud kitchen and delivery-only brand",
 "kind": "hybrid",
 "parent": "restaurant",
 "match": ["cloud kitchen", "dark kitchen", "ghost kitchen", "delivery only", "delivery-only", "virtual restaurant", "virtual brand", "order on delivery apps", "home kitchen", "food delivery brand", "tiffin service"],
 "show": "The real kitchen line cooking an order, the packed bag sealed, the food opened at a desk or sofa as it actually arrives, steam and sauce intact",
 "proof": ["Food safety licence and kitchen shown", "Delivery app rating as shown", "Packaging that keeps food hot, shown", "Delivery areas listed", "Repeat customer review with permission"],
 "wants": "Food that arrives hot and looks like the photo, a fair price after app fees, generous portions and delivery to their area",
 "doubts": "Soggy food, tiny portions, a brand with no real kitchen, photos that don't match, long delivery times",
 "cliches": ["Studio food styled with glue and lacquer", "Scooter on a map illustration", "Stock delivery rider smiling"],
 "angles": ["What it looks like when it reaches you", "Inside our kitchen at the dinner rush", "Order direct, skip the app fee", "Late-night menu for your area"],
 "carousels": ["The order: ticket -> cook -> pack -> seal -> ride -> unboxed at home", "Menu by craving -> one dish per slide -> order"],
 "videoArc": "Ticket prints in the kitchen -> wok fire and plating into the box -> bag sealed -> rider picks up -> opened at home with sauce intact -> order link card",
 "typeVoices": ["condensed-punch", "chunky-serif", "festive-pop"],
 "moments": ["Ramadan suhoor", "Football World Cup", "Exam season", "Rainy season", "Weekend nights", "New Year"]
}
```

```json
{
 "id": "home-services-marketplace",
 "label": "Home services booking app",
 "kind": "digital",
 "parent": "local",
 "match": ["home services app", "book a cleaner", "on-demand services", "home services platform", "handyman app", "service marketplace", "book a technician", "home maintenance app", "services at home", "salon at home", "book online in minutes"],
 "show": "A real professional arriving at a home after a booking, the app screens from choose to confirm, the pro's verified profile, the finished job rated in the app",
 "proof": ["Vetting steps for every pro", "Real app screens with prices", "Ratings as shown in the app", "Service guarantee terms in writing", "Cities and areas covered"],
 "wants": "A vetted person at the time they chose, prices shown up front, someone to complain to if it goes wrong and easy rebooking",
 "doubts": "Strangers in their home, no-shows, prices that change at the door, the app blaming the pro and the pro blaming the app",
 "cliches": ["Superhero technician cartoon", "Floating phone with service icons", "Stock family on sofa thumbs-up"],
 "angles": ["How we check every pro before their first job", "The price you see is the price you pay", "Booked at nine, fixed by noon", "What happens if you're not happy"],
 "carousels": ["Booking: pick service -> time -> pro profile -> arrival -> job done -> rate", "Our vetting -> ID -> interview -> trial job -> training -> first booking"],
 "videoArc": "Leak at home -> booking in the app in real screens -> pro's profile and arrival time -> pro at the door -> job done -> rating and guarantee card",
 "typeVoices": ["rounded-friendly", "geometric-tech", "sturdy-grotesk"],
 "moments": ["Spring cleaning", "Summer heat", "Before Eid", "Moving season", "Monsoon", "Christmas"]
}
```

```json
{
 "id": "creator-personal-brand",
 "label": "Creator and personal brand",
 "kind": "digital",
 "parent": "agency",
 "match": ["content creator", "influencer", "personal brand", "creator brand", "youtuber", "podcaster", "newsletter writer", "ugc creator", "creator merch", "my channel", "media kit", "brand collaborations"],
 "show": "The creator at their real desk, set or location mid-shoot, the behind-the-scenes of making one piece, audience comments read on screen, their merch or product in use",
 "proof": ["Platform stats as shown on screen", "Past brand collaborations named with permission", "Audience location and age from analytics", "Real comments with permission", "Ad disclosure on paid posts"],
 "wants": "Followers want the person, not polish: honest takes and a reason to come back; brands want real reach and a creator who delivers on time",
 "doubts": "Bought followers, undisclosed ads, the creator selling anything for money, inflated media kit numbers",
 "cliches": ["Ring light selfie with neon sign", "Fake viral counter animation", "Stock laptop and coffee flat-lay"],
 "angles": ["How this video was made in one afternoon", "What I won't promote and why", "Reading your comments from last week", "The tool I actually use, shown in use"],
 "carousels": ["Behind one post: idea -> script -> shoot -> edit -> post -> what happened", "Media kit: audience -> formats -> past work -> rates on request"],
 "videoArc": "Creator talks to camera with a hook -> cut to the messy setup -> shoot moment -> edit timeline -> the finished clip -> follow or subscribe card",
 "typeVoices": ["expressive-grotesk", "personal-note", "condensed-punch"],
 "moments": ["New Year", "Black Friday", "Ramadan", "Back to school", "Summer", "Year-end recap reels"],
 "regulated": "Paid posts must be labelled as ads (FTC, ASA, UAE media council); never hide a sponsor"
}
```

```json
{
 "id": "yacht-boat-charter",
 "label": "Yacht and boat charter",
 "kind": "service",
 "parent": "travel",
 "match": ["yacht charter", "yacht rental", "boat rental", "boat tour", "yacht party", "dhow cruise", "fishing trip", "sunset cruise", "catamaran", "private yacht", "boat hire", "speedboat"],
 "show": "The actual boat at the marina with its real deck and cabin, the crew welcoming a group aboard, swimming stop, sunset from the deck with the city skyline behind",
 "proof": ["Boat name, size and licensed capacity", "Captain's licence and safety kit", "What the hourly price includes", "Real group photos with permission", "Departure point and route map"],
 "wants": "A clean boat that matches the photos, a safe crew, a fair hourly price with fuel and drinks clear, and a smooth day for their group",
 "doubts": "A smaller, older boat than shown, hidden fuel or marina fees, overcrowding, poor safety, cancelled trips with no refund",
 "cliches": ["Champagne spray on deck", "Drone shot of a boat that isn't theirs", "Stock models in bikinis"],
 "angles": ["The boat you'll board, every corner", "Two hours on board, minute by minute", "What the price includes", "Safety briefing before we leave the dock"],
 "carousels": ["Your trip: meet at the marina -> boarding -> cruise -> swim stop -> sunset -> back", "Pick your boat: size -> guests -> price -> best for"],
 "videoArc": "Group walks the pontoon -> crew welcome and safety briefing -> engine starts and skyline appears -> swim stop -> sunset on deck -> booking card with departure point",
 "typeVoices": ["quiet-minimal", "deco-elegant", "editorial-serif"],
 "moments": ["Winter season", "New Year's Eve", "Birthdays", "National Day", "Eid holidays", "Fishing season"],
 "regulated": "Never show more guests than the licensed capacity; life jackets on children aboard"
}
```

```json
{
 "id": "attractions-experiences",
 "label": "Attractions, tours and experiences",
 "kind": "venue",
 "parent": "travel",
 "match": ["desert safari", "theme park", "water park", "escape room", "trampoline park", "city tour", "experiences", "attraction", "adventure park", "zipline", "indoor play", "museum", "aquarium", "hot air balloon"],
 "show": "Real visitors mid-experience: the dune drive, the slide drop, the escape room clue, a family at the end with the photo, the queue and entrance as they actually are",
 "proof": ["What the ticket includes and how long it lasts", "Age, height and safety rules", "Real guest footage with permission", "Opening hours and peak times", "Review score as shown on the platform"],
 "wants": "A day worth the ticket, short queues, something for every age in the group, safety they can trust and clear pickup or parking",
 "doubts": "Long queues, add-ons that double the price, rides closed on the day, safety corners cut, a tour that is mostly shopping stops",
 "cliches": ["Screaming face close-up with fake fire", "Stock family jumping on a beach", "Drone shot over a different place"],
 "angles": ["Our quietest hours this week", "Everything included, shown before you pay", "First time? Here's the route through the park", "The moment everyone screams"],
 "carousels": ["Your day: arrive -> first ride -> lunch -> show -> last ride -> photo", "Which experience fits your group -> ages -> time -> price"],
 "videoArc": "Pickup or entrance -> first thrill moment -> family laugh -> food break -> best moment of the day -> ticket and opening hours card",
 "typeVoices": ["festive-pop", "bold-geo", "arena-condensed"],
 "moments": ["School holidays", "Winter season", "Eid holidays", "Summer holidays", "Halloween", "National Day"]
}
```

```json
{
 "id": "meal-plan-delivery",
 "label": "Healthy meal plans and meal prep delivery",
 "kind": "hybrid",
 "parent": "fitness",
 "match": ["meal plan", "meal plans", "meal prep", "healthy meals", "calorie meal plan", "keto meal plan", "diet meals", "meal subscription", "healthy food delivery", "fitness meals", "macro meals", "diet delivery"],
 "show": "The week's real meals laid out in their boxes, the nutritionist building a plan, chefs portioning by weight, the cooler bag at the door at dawn",
 "proof": ["Nutritionist named with qualification", "Calories and macros on every label", "Kitchen licence and hygiene shown", "Menu rotation for the month", "Subscriber words with permission"],
 "wants": "Food that tastes good on day 20, accurate calories, flexibility to pause or swap, and delivery before they leave for work",
 "doubts": "Bland repeat meals, wrong calorie counts, portions that leave them hungry, hard-to-cancel subscriptions, weight-loss promises",
 "cliches": ["Measuring tape around a salad", "Before/after body photos", "Stock woman laughing at a salad"],
 "angles": ["Monday to Friday, every box shown", "How we weigh every portion", "Pause or swap any day before noon", "What a nutritionist changes in week two"],
 "carousels": ["A week of meals -> one day per slide -> calories each -> start a plan", "How a plan is built: goal -> calories -> macros -> menu -> delivery"],
 "videoArc": "Chef portions on a scale -> boxes sealed and labelled with macros -> cooler bag packed -> doorstep delivery at dawn -> lunch opened at work -> plan options card",
 "typeVoices": ["bold-geo", "rounded-friendly", "humanist-care"],
 "moments": ["New Year fitness", "Ramadan", "Summer", "After Eid", "Back to school", "Wedding season"],
 "regulated": "No weight-loss amounts or health cure claims; calories must match the label"
}
```
