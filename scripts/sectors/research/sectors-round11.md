# Sectors: Round 11, thin and missing categories

Written 2026-12-07 from general knowledge of how these businesses win
customers and from the patterns of the earlier rounds. No web research was run
for this round and no source is claimed; advertising points are written
conservatively (what to avoid, never what is allowed). Brand-neutral. Kept in
scripts/sectors/research/, beside the build that reads it.

```json
{
 "id": "painting-decorating",
 "label": "Painting and decorating",
 "kind": "service",
 "parent": "local",
 "match": [
  "painting contractor",
  "house painting",
  "house painters",
  "painting services",
  "painters and decorators",
  "wall painting",
  "exterior painting",
  "interior painting",
  "wallpaper installation"
 ],
 "show": "The real job in a lived-in home: floors and furniture covered, a clean cut-in line at the ceiling, a sample patch on the wall, the finished room in daylight",
 "proof": [
  "Before and after from one spot",
  "Written quote listing coats and paint",
  "Named paint system on the tin",
  "Customer review quoted with permission"
 ],
 "wants": "Neat edges, covered furniture, a firm price and a finish date the painter keeps",
 "doubts": "Will they leave a mess, thin the paint, add costs later or vanish half way?",
 "cliches": [
  "Spotless painter smiling with a roller",
  "Rainbow paint splashes",
  "Couple with paint on their noses"
 ],
 "angles": [
  "How we cover your home before a tin opens",
  "What the quote includes, coat by coat",
  "Why this wall peeled and what stops it"
 ],
 "carousels": [
  "Prep, prime, coat, finish -> one step per slide",
  "Damp, flaking, cracks -> what each needs before paint"
 ],
 "videoArc": "Sheets go down -> filler and sanding -> a clean cut-in line close up -> second coat -> covers lifted on the finished room",
 "typeVoices": [
  "sturdy-grotesk",
  "workwear-slab",
  "warm-serif"
 ],
 "moments": [
  "Eid",
  "Diwali",
  "Spring",
  "Moving season",
  "Wedding season",
  "Christmas"
 ]
}
```

```json
{
 "id": "flooring-tiling",
 "label": "Flooring and tiling",
 "kind": "service",
 "parent": "local",
 "match": [
  "flooring company",
  "floor installation",
  "tile installation",
  "tiling services",
  "wooden flooring",
  "vinyl flooring",
  "laminate flooring",
  "tiler",
  "epoxy flooring",
  "floor sanding"
 ],
 "show": "The floor being laid in a real room: level checked, spacers in joints, the cut around a door frame, sample boards on the client's floor, the finish in daylight",
 "proof": [
  "Close shots of level and grout lines",
  "Material name and thickness",
  "Written quote with measured area",
  "Finished jobs shown with permission"
 ],
 "wants": "A flat floor that lasts, honest measuring, little dust and a clear finish date",
 "doubts": "Hollow tiles, uneven joins, wasted material billed to them, a room unusable for weeks",
 "cliches": [
  "Render of an empty mansion floor",
  "Bare feet on a fake floor",
  "Tools staged on white"
 ],
 "angles": [
  "Why the base matters more than the tile",
  "Wood, vinyl or tile for this room",
  "How we measure so you don't overbuy"
 ],
 "carousels": [
  "Room per slide -> the material that suits it",
  "Old floor out -> base levelled -> laying -> grout"
 ],
 "videoArc": "Old floor lifted -> level run across the base -> first tile set -> a tight cut -> grout wiped to show the room",
 "typeVoices": [
  "sturdy-grotesk",
  "swiss-grotesk",
  "workwear-slab"
 ],
 "moments": [
  "Spring",
  "Moving season",
  "Eid",
  "Diwali",
  "Summer",
  "New Year"
 ]
}
```

```json
{
 "id": "windows-doors-glazing",
 "label": "Windows, doors and glazing",
 "kind": "hybrid",
 "parent": "local",
 "match": [
  "windows and doors",
  "double glazing",
  "upvc windows",
  "aluminium windows",
  "glazing company",
  "glass work",
  "window installation",
  "door installation",
  "shower glass",
  "window replacement"
 ],
 "show": "The real frame going in: the survey measure, glass lifted with suction handles, the sealed edge close up, the new window closed against street noise",
 "proof": [
  "Profile and glass specification",
  "Written warranty terms",
  "Photos of fitted work on real houses",
  "Energy label where the product holds one"
 ],
 "wants": "Less noise, dust and heat, a window that closes properly and installers who tidy up",
 "doubts": "Leaks after rain, thin profiles sold as thick, long waits and damaged walls",
 "cliches": [
  "Family smiling through a window",
  "Render of a perfect villa",
  "Snowflakes on every pane"
 ],
 "angles": [
  "What changes when the old frame comes out",
  "How to read a glass specification",
  "One day, one window wall"
 ],
 "carousels": [
  "Measure -> make -> fit -> seal -> test",
  "Noise, heat, dust, security -> which glass answers each"
 ],
 "videoArc": "Old frame removed -> new frame levelled -> glass set -> sealant run in one line -> window shuts and the street goes quiet",
 "typeVoices": [
  "swiss-grotesk",
  "sturdy-grotesk",
  "geometric-tech"
 ],
 "moments": [
  "Summer heat",
  "First cold snap",
  "Monsoon",
  "Spring",
  "Moving season",
  "Winter"
 ]
}
```

```json
{
 "id": "locksmith",
 "label": "Locksmith",
 "kind": "service",
 "parent": "local",
 "match": [
  "locksmith",
  "locksmith services",
  "lockout",
  "lock replacement",
  "key cutting",
  "locked out",
  "car key programming",
  "safe opening",
  "rekeying",
  "lock repair"
 ],
 "show": "The locksmith at a real door with the tool roll open, the new cylinder in the palm, the key turning, the marked van at the kerb",
 "proof": [
  "Photo ID the customer can check",
  "Price range stated before attending",
  "Trade membership only if held",
  "Customer review quoted with permission"
 ],
 "wants": "Someone fast, a price said on the phone and a door opened without damage",
 "doubts": "A price that triples at the door, a lock drilled for no reason, a stranger with their keys",
 "cliches": [
  "Masked burglar in black",
  "Giant golden key",
  "Hooded figure and padlock icons"
 ],
 "angles": [
  "What we ask before we come out",
  "When a lock needs replacing and when not",
  "Keys lost: what to do in order"
 ],
 "carousels": [
  "Call -> ID shown -> opened -> new key",
  "Three locks on one door -> what each does"
 ],
 "videoArc": "Phone call at a closed door -> van arrives -> ID shown -> lock worked close up -> door swings open",
 "typeVoices": [
  "sturdy-grotesk",
  "condensed-punch",
  "classic-trust"
 ],
 "moments": [
  "Moving season",
  "Summer holidays",
  "Christmas",
  "Eid holidays",
  "Winter",
  "Back to school"
 ]
}
```

```json
{
 "id": "appliance-repair",
 "label": "Home appliance repair",
 "kind": "service",
 "parent": "local",
 "match": [
  "appliance repair",
  "washing machine repair",
  "fridge repair",
  "refrigerator repair",
  "oven repair",
  "dishwasher repair",
  "microwave repair",
  "appliance technician",
  "dryer repair"
 ],
 "show": "The technician with the back panel off in the customer's kitchen, the failed part beside the new one, the machine running again",
 "proof": [
  "Old part shown to the customer",
  "Warranty on the repair as written",
  "Visit fee stated up front",
  "Customer review quoted with permission"
 ],
 "wants": "A visit soon, an honest repair-or-replace answer and the machine working again",
 "doubts": "A visit fee for nothing, used parts sold as new, the fault back next week",
 "cliches": [
  "Thumbs up at a spotless machine",
  "Cartoon spanners",
  "Family crying over laundry"
 ],
 "angles": [
  "The noise that means a bearing is going",
  "Repair or replace, how we decide",
  "What the visit fee covers"
 ],
 "carousels": [
  "Symptom per slide -> likely cause -> what to check before calling"
 ],
 "videoArc": "Machine making the noise -> panel off -> worn part held up -> new part fitted -> drum spins quietly",
 "typeVoices": [
  "sturdy-grotesk",
  "humanist-care",
  "workwear-slab"
 ],
 "moments": [
  "Summer heat",
  "Ramadan",
  "Eid",
  "Christmas",
  "Winter",
  "Wedding season"
 ]
}
```

```json
{
 "id": "carpentry-joinery",
 "label": "Carpentry, fitted kitchens and wardrobes",
 "kind": "hybrid",
 "parent": "local",
 "match": [
  "carpentry",
  "joinery",
  "carpenter",
  "fitted kitchens",
  "fitted wardrobes",
  "kitchen cabinets",
  "modular kitchen",
  "custom cabinetry",
  "joiner",
  "bespoke joinery"
 ],
 "show": "The workshop and the fit: boards on the saw, edge banding close up, drawers soft-closing, the finished kitchen in a client's home with things in it",
 "proof": [
  "Board and hardware brands named",
  "Drawing signed off before cutting",
  "Finished fits shown with permission",
  "Workshop visit offered"
 ],
 "wants": "Storage that fits the odd corner, a drawing to approve and a fitting date that holds",
 "doubts": "Swollen boards, doors out of line, a fit nothing like the render, endless delays",
 "cliches": [
  "Showroom kitchen with only lemons",
  "Render passed off as a job",
  "Sawdust sprinkled for effect"
 ],
 "angles": [
  "The corner nobody could use, now a cupboard",
  "What is inside the cabinet",
  "From sketch to fitted"
 ],
 "carousels": [
  "Measure -> drawing -> cutting -> fitting -> handover",
  "Board types -> where each belongs"
 ],
 "videoArc": "Tape across an awkward wall -> sketch -> saw cut -> cabinet lifted in -> drawer closes softly",
 "typeVoices": [
  "warm-serif",
  "workwear-slab",
  "swiss-grotesk"
 ],
 "moments": [
  "Eid",
  "Diwali",
  "Wedding season",
  "Moving season",
  "New Year",
  "Spring"
 ]
}
```

```json
{
 "id": "water-filtration",
 "label": "Water filters and water delivery",
 "kind": "hybrid",
 "parent": "local",
 "match": [
  "water purifier",
  "water filter",
  "water filtration",
  "water delivery",
  "reverse osmosis",
  "water softener",
  "bottled water delivery",
  "ro plant",
  "water dispenser service"
 ],
 "show": "The real unit under a sink or the delivery at a door: the old cartridge beside the new, a glass filling, sealed bottles on the van",
 "proof": [
  "Lab test report with its date",
  "Certification only if held",
  "Filter change schedule",
  "Customer review quoted with permission"
 ],
 "wants": "Water they trust, delivery on the day and filter changes without chasing",
 "doubts": "Is it really tested, are bottles refilled unclean, will filters cost more later?",
 "cliches": [
  "Blue splash renders",
  "Scary germ close-ups",
  "Baby held up to a glass"
 ],
 "angles": [
  "What our last water test measured",
  "What an old cartridge looks like",
  "How a bottle is washed before refill"
 ],
 "carousels": [
  "Intake -> each filter stage -> test -> your tap"
 ],
 "videoArc": "Grey old cartridge pulled out -> new one fitted -> tap runs -> glass fills -> test sheet held beside it",
 "typeVoices": [
  "swiss-grotesk",
  "humanist-care",
  "geometric-tech"
 ],
 "moments": [
  "Summer heat",
  "Monsoon",
  "Ramadan",
  "Moving season",
  "School holidays",
  "New Year"
 ],
 "regulated": "No health or cure claims for water; state only what a test report shows"
}
```

```json
{
 "id": "hearing-care",
 "label": "Hearing care and audiology",
 "kind": "service",
 "parent": "healthcare",
 "match": [
  "hearing aid",
  "hearing aids",
  "audiologist",
  "audiology",
  "hearing test",
  "hearing care",
  "hearing clinic",
  "tinnitus",
  "ear care clinic"
 ],
 "show": "A real hearing test in the booth, the audiologist explaining the chart, a hearing aid small on a fingertip, talk around a family table",
 "proof": [
  "Audiologist's registration",
  "Trial period terms as written",
  "Follow-up fittings included",
  "Patient story only with consent"
 ],
 "wants": "To follow talk at the table again, discreetly, without being pushed to a costly device",
 "doubts": "Whistling devices, high prices, looking old, being sold more than they need",
 "cliches": [
  "Hand cupped behind an ear",
  "Elderly couple on a beach",
  "Sound wave graphics"
 ],
 "angles": [
  "What happens in a hearing test",
  "The first week with a hearing aid",
  "Signs your family notices first"
 ],
 "carousels": [
  "Test -> results explained -> options -> fitting -> follow-up"
 ],
 "videoArc": "Muffled dinner talk -> booth test -> audiologist traces the chart -> device fitted -> same table, a clear laugh",
 "typeVoices": [
  "humanist-care",
  "classic-trust",
  "multiscript-soft"
 ],
 "moments": [
  "Eid",
  "Christmas",
  "Father's Day",
  "Mother's Day",
  "New Year",
  "Winter"
 ],
 "regulated": "No promise to restore hearing; follow local medical advertising rules"
}
```

```json
{
 "id": "fertility-clinic",
 "label": "Fertility clinic",
 "kind": "service",
 "parent": "healthcare",
 "match": [
  "fertility clinic",
  "ivf",
  "ivf centre",
  "fertility treatment",
  "egg freezing",
  "icsi",
  "fertility specialist",
  "reproductive medicine",
  "fertility centre"
 ],
 "show": "A consultation room with a doctor listening, lab staff in clean wear at the microscope, a quiet waiting area, a care coordinator on the phone",
 "proof": [
  "Doctors' qualifications",
  "Lab accreditation only if held",
  "Success figures only as published with their basis",
  "Written fee schedule"
 ],
 "wants": "Honest odds, a doctor who explains, privacy and costs known before they start",
 "doubts": "False hope, hidden fees per cycle, being treated as a number, others finding out",
 "cliches": [
  "Baby feet in hands",
  "Glowing embryo art",
  "Couple crying over a test stick"
 ],
 "angles": [
  "What the first consultation covers",
  "Questions to ask any clinic",
  "What one cycle costs, line by line"
 ],
 "carousels": [
  "Consultation -> tests -> plan -> treatment -> waiting -> follow-up"
 ],
 "videoArc": "Door closes on a private room -> doctor draws the steps -> lab hands at work -> coordinator calls with the next date",
 "typeVoices": [
  "humanist-care",
  "quiet-minimal",
  "garamond-calm"
 ],
 "moments": [
  "New Year",
  "Mother's Day",
  "Father's Day",
  "Spring",
  "Winter",
  "Ramadan"
 ],
 "regulated": "No pregnancy guarantees or unqualified success rates; no patient images without consent"
}
```

```json
{
 "id": "diagnostic-lab",
 "label": "Diagnostic lab and imaging",
 "kind": "service",
 "parent": "healthcare",
 "match": [
  "diagnostic lab",
  "diagnostic centre",
  "pathology lab",
  "blood test",
  "home sample collection",
  "imaging centre",
  "mri scan",
  "ultrasound centre",
  "health checkup"
 ],
 "show": "A phlebotomist with sealed tubes and labels at a home visit, the analyser in the lab, a report open on a phone, the scan room explained",
 "proof": [
  "Accreditation certificate if held",
  "Report time stated",
  "Pathologist's name and qualification",
  "Published price list"
 ],
 "wants": "A correct report on time, a gentle collector and a price known before the needle",
 "doubts": "Mixed samples, late reports, unclean kits, tests they didn't need",
 "cliches": [
  "Blue glove holding a random tube",
  "DNA helix art",
  "Worried face at a laptop"
 ],
 "angles": [
  "How your sample is labelled and tracked",
  "How to prepare for this test",
  "Between collection and report"
 ],
 "carousels": [
  "Fasting, water, medicines -> what a test needs",
  "Collect -> transport -> analyse -> review -> report"
 ],
 "videoArc": "Doorbell -> sealed kit opened -> label matched to name -> tube into the cool box -> report on the phone",
 "typeVoices": [
  "swiss-grotesk",
  "humanist-care",
  "classic-trust"
 ],
 "moments": [
  "Ramadan",
  "New Year",
  "Monsoon",
  "Winter",
  "Back to school",
  "Year end"
 ],
 "regulated": "No diagnosis or fear selling in ads; follow local medical advertising rules"
}
```

```json
{
 "id": "nutritionist-dietitian",
 "label": "Dietitian and nutrition coaching",
 "kind": "service",
 "parent": "healthcare",
 "match": [
  "dietitian",
  "nutritionist",
  "diet consultant",
  "nutrition coaching",
  "diet clinic",
  "nutrition consultation",
  "clinical nutrition",
  "weight management clinic"
 ],
 "show": "The dietitian building a plate from the client's everyday food, a food diary open, a grocery label read together, a follow-up call",
 "proof": [
  "Qualification and registration",
  "A sample day of a real plan",
  "Client note shared with consent",
  "What follow-up includes"
 ],
 "wants": "A plan with food they already eat, no hunger or shame, and someone who checks in",
 "doubts": "Crash diets, one printed chart for all, supplements pushed, weight coming back",
 "cliches": [
  "Tape measure round an apple",
  "Before and after bodies",
  "Sad salad"
 ],
 "angles": [
  "Your usual dinner, adjusted not replaced",
  "Reading one label together",
  "What the first session asks"
 ],
 "carousels": [
  "Breakfast, lunch, tea, dinner -> a swap for each",
  "Myth -> what the evidence supports"
 ],
 "videoArc": "A real family meal -> portions rearranged -> diary ticked -> label checked in a shop -> follow-up call",
 "typeVoices": [
  "humanist-care",
  "warm-serif",
  "rounded-friendly"
 ],
 "moments": [
  "Ramadan",
  "New Year",
  "Eid",
  "Wedding season",
  "Diwali",
  "Back to school"
 ],
 "regulated": "No weight-loss guarantees, body shaming or before/after weight claims"
}
```

```json
{
 "id": "child-therapy",
 "label": "Speech and child development therapy",
 "kind": "service",
 "parent": "healthcare",
 "match": [
  "speech therapy",
  "speech therapist",
  "occupational therapy",
  "child development centre",
  "paediatric therapy",
  "autism centre",
  "early intervention",
  "developmental delay",
  "special needs therapy"
 ],
 "show": "A therapist on the floor with picture cards and blocks, a parent learning the game to play at home, a calm sensory corner, small hands at work",
 "proof": [
  "Therapists' qualifications and registration",
  "How progress is reviewed",
  "Parent words only with consent",
  "Session structure explained"
 ],
 "wants": "Someone patient with their child, clear goals and things to do at home",
 "doubts": "Being blamed, no visible plan, long fees with no review, their child being filmed",
 "cliches": [
  "Puzzle-piece symbols",
  "Sad child alone",
  "Superhero capes"
 ],
 "angles": [
  "One game to try at home tonight",
  "What a first assessment looks like",
  "How we set a goal and review it"
 ],
 "carousels": [
  "Everyday moment per slide -> what to say -> why it helps"
 ],
 "videoArc": "Cards on a mat -> therapist waits -> child points -> parent copies the game -> goal sheet updated",
 "typeVoices": [
  "rounded-friendly",
  "humanist-care",
  "multiscript-soft"
 ],
 "moments": [
  "Back to school",
  "School holidays",
  "Ramadan",
  "Eid",
  "Summer holidays",
  "New Year"
 ],
 "regulated": "No cure claims; never show a child without written parental consent"
}
```

```json
{
 "id": "traditional-medicine",
 "label": "Traditional and complementary medicine",
 "kind": "service",
 "parent": "healthcare",
 "match": [
  "ayurveda",
  "ayurvedic clinic",
  "acupuncture",
  "traditional chinese medicine",
  "tcm clinic",
  "homeopathy",
  "hijama",
  "cupping therapy",
  "herbal clinic",
  "unani"
 ],
 "show": "The practitioner taking a full history, single-use needles or cups opened in front of the client, labelled herbs weighed, a clean treatment room",
 "proof": [
  "Practitioner's licence or registration",
  "Sterile single-use items shown",
  "Ingredients listed",
  "Referral to a doctor when needed"
 ],
 "wants": "Time to be heard, a clean room and a practitioner honest about limits",
 "doubts": "Unsterile tools, unknown ingredients, miracle claims, being told to stop medicine",
 "cliches": [
  "Glowing meridian art",
  "Lotus and mystic smoke",
  "Miracle cure banners"
 ],
 "angles": [
  "What happens in a first visit",
  "How we keep tools clean",
  "When we send you to a doctor"
 ],
 "carousels": [
  "History -> examination -> treatment -> aftercare"
 ],
 "videoArc": "Questions asked and written -> sealed pack opened -> treatment in a quiet room -> aftercare card handed over",
 "typeVoices": [
  "warm-serif",
  "garamond-calm",
  "humanist-care"
 ],
 "moments": [
  "Winter",
  "Monsoon",
  "Ramadan",
  "New Year",
  "Lunar New Year",
  "Spring"
 ],
 "regulated": "No cure or disease claims; never advise stopping prescribed treatment"
}
```

```json
{
 "id": "architecture-firm",
 "label": "Architecture practice",
 "kind": "service",
 "parent": "professional",
 "match": [
  "architect",
  "architecture firm",
  "architecture studio",
  "architectural design",
  "architectural services",
  "house plans",
  "building permit drawings",
  "architects"
 ],
 "show": "Real process: a site visit, trace paper over the plan, a card model in hand, drawings on the builder's table, the finished building with people in it",
 "proof": [
  "Registration or council membership",
  "Built projects photographed",
  "Drawings and approvals handled",
  "Client named with permission"
 ],
 "wants": "A design that fits their plot, budget and family, and drawings that pass approval",
 "doubts": "Renders that can't be built, fees that grow, an architect who ignores how they live",
 "cliches": [
  "Hard hat on rolled blueprints",
  "Impossible glass render",
  "Hands forming a roof"
 ],
 "angles": [
  "One plot constraint and how we solved it",
  "What you get at each stage",
  "How the sun decided this window"
 ],
 "carousels": [
  "Brief -> site -> sketch -> model -> drawings -> built"
 ],
 "videoArc": "Walking the empty plot -> sketch on trace paper -> card model turned in light -> site visit -> the lived-in room",
 "typeVoices": [
  "swiss-grotesk",
  "editorial-serif",
  "quiet-minimal"
 ],
 "moments": [
  "New Year",
  "Spring",
  "Eid",
  "Diwali",
  "Summer",
  "Year end"
 ]
}
```

```json
{
 "id": "translation-services",
 "label": "Translation and interpreting",
 "kind": "service",
 "parent": "professional",
 "match": [
  "translation services",
  "translation agency",
  "legal translation",
  "certified translation",
  "interpreter",
  "interpreting services",
  "document translation",
  "localisation agency",
  "sworn translator"
 ],
 "show": "A translator marking a real page beside the source, a reviewer's second pass, the stamped certified copy, an interpreter in a meeting room",
 "proof": [
  "Certification or sworn status as held",
  "Second-reviewer step",
  "Confidentiality terms",
  "Languages and fields stated"
 ],
 "wants": "Accepted first time by the office that asked, on time, with papers kept private",
 "doubts": "Rejected documents, machine text sold as human, names misspelt, a missed deadline",
 "cliches": [
  "Flags in speech bubbles",
  "Globe with letters",
  "Dictionary pile"
 ],
 "angles": [
  "The spelling slip that gets papers rejected",
  "What certified means here",
  "Who checks the translation"
 ],
 "carousels": [
  "Send -> quote -> translate -> review -> certify -> deliver"
 ],
 "videoArc": "Source page photographed -> name checked against the passport -> second reader marks -> stamp pressed -> copy handed over",
 "typeVoices": [
  "classic-trust",
  "swiss-grotesk",
  "multiscript-soft"
 ],
 "moments": [
  "Back to school",
  "Graduation",
  "Year end",
  "Summer",
  "New Year",
  "Eid"
 ]
}
```

```json
{
 "id": "study-abroad-consultancy",
 "label": "Study abroad consultancy",
 "kind": "service",
 "parent": "education",
 "match": [
  "study abroad",
  "education consultant",
  "education consultancy",
  "student visa",
  "overseas education",
  "university admissions consultant",
  "study in uk",
  "study in canada",
  "study in australia",
  "study visa"
 ],
 "show": "A counsellor going through real course options with a student and parent, an application checklist, a mock visa interview, a deadline calendar",
 "proof": [
  "Registration or university representation as held",
  "Fee schedule stated",
  "Student story with consent",
  "Official source links for visa rules"
 ],
 "wants": "An honest shortlist within budget, every deadline met and nothing false in the file",
 "doubts": "Visa promises, hidden commissions, forged papers, money lost on refusal",
 "cliches": [
  "Cap thrown before landmarks",
  "Plane trail over a globe",
  "Passport fanned with cash"
 ],
 "angles": [
  "What a visa officer checks",
  "The real yearly cost, line by line",
  "Deadlines for the next intake"
 ],
 "carousels": [
  "Course -> offer -> funds -> visa -> travel"
 ],
 "videoArc": "Parent and student with questions -> shortlist circled -> documents ticked -> mock interview -> offer email opened",
 "typeVoices": [
  "classic-trust",
  "humanist-care",
  "swiss-grotesk"
 ],
 "moments": [
  "Graduation",
  "Exam season",
  "Back to school",
  "New Year",
  "Summer",
  "Year end"
 ],
 "regulated": "Never promise a visa or admission; fees and outcomes only as documented"
}
```

```json
{
 "id": "cybersecurity-services",
 "label": "Cybersecurity services",
 "kind": "service",
 "parent": "b2b",
 "match": [
  "cybersecurity services",
  "cyber security company",
  "penetration testing",
  "pentest",
  "security audit",
  "soc service",
  "incident response",
  "vulnerability assessment",
  "managed security"
 ],
 "show": "Analysts at real screens with client data hidden, a findings report with severity marks, a whiteboard of the network, a staff training session",
 "proof": [
  "Certifications held by named staff",
  "Redacted sample report",
  "Retest terms as written",
  "Confidentiality process"
 ],
 "wants": "To know what is exposed, what to fix first and to pass the audit a customer asks for",
 "doubts": "Scanner output sold as testing, fear selling, jargon, testers who break production",
 "cliches": [
  "Hooded hacker in the dark",
  "Green code rain",
  "Glowing padlock shields"
 ],
 "angles": [
  "One finding in plain words",
  "What a test covers and what it doesn't",
  "First hour after a suspected breach"
 ],
 "carousels": [
  "Scope -> test -> findings -> fix -> retest"
 ],
 "videoArc": "Scope signed -> analyst works -> a red finding marked -> developer fixes -> retest closes it",
 "typeVoices": [
  "dev-mono",
  "swiss-grotesk",
  "geometric-tech"
 ],
 "moments": [
  "Year end",
  "Black Friday",
  "New Year planning",
  "Fiscal year end",
  "Ramadan",
  "Summer"
 ],
 "regulated": "Never promise a system can't be breached; show no real client data"
}
```

```json
{
 "id": "funeral-services",
 "label": "Funeral services",
 "kind": "service",
 "parent": "local",
 "match": [
  "funeral home",
  "funeral services",
  "funeral director",
  "cremation services",
  "burial services",
  "memorial services",
  "repatriation of remains",
  "funeral planning"
 ],
 "show": "Quiet real details: the director listening at a table, flowers being arranged, the chapel or prayer space prepared, a plain price list",
 "proof": [
  "Licence or association membership",
  "Itemised price list",
  "Hours staff answer, as stated",
  "Family words only with consent"
 ],
 "wants": "Someone calm who handles paperwork, respects their customs and says the cost clearly",
 "doubts": "Being upsold while grieving, unclear charges, a rushed service, customs ignored",
 "cliches": [
  "White lily on black",
  "Clouds and light rays",
  "Weeping figures"
 ],
 "angles": [
  "What to do in the first hours",
  "What the price includes",
  "Planning ahead, in plain words"
 ],
 "carousels": [
  "Who to call -> documents -> arrangements -> the day -> after"
 ],
 "videoArc": "A quiet table and tea -> director writes the wishes -> flowers set -> room prepared -> doors opened",
 "typeVoices": [
  "garamond-calm",
  "quiet-minimal",
  "classic-trust"
 ],
 "moments": [
  "Winter",
  "Spring",
  "Ramadan",
  "All Souls' Day",
  "Mother's Day",
  "Father's Day"
 ],
 "regulated": "Plain and respectful: no urgency, discounts or images of the deceased"
}
```

```json
{
 "id": "music-school",
 "label": "Music school and lessons",
 "kind": "service",
 "parent": "education",
 "match": [
  "music school",
  "music lessons",
  "piano lessons",
  "guitar lessons",
  "violin lessons",
  "singing lessons",
  "music academy",
  "vocal coaching",
  "drum lessons",
  "music classes"
 ],
 "show": "A real lesson: the teacher correcting a wrist, a practice log, a student playing a short piece, the instrument rack, a small recital",
 "proof": [
  "Teachers' training and playing background",
  "Exam board entries as held",
  "Student clip with consent",
  "Trial lesson terms"
 ],
 "wants": "To hear progress, a patient teacher and a time that fits school and work",
 "doubts": "Is my child too young, will they quit, must we buy an instrument first?",
 "cliches": [
  "Floating music notes",
  "Child in a bow tie at a grand piano",
  "Rockstar silhouettes"
 ],
 "angles": [
  "The first four bars, week one and later",
  "Practice without a fight",
  "Which instrument suits this age"
 ],
 "carousels": [
  "First lesson -> first tune -> practice habit -> first recital"
 ],
 "videoArc": "A hesitant first note -> teacher adjusts the hand -> practice at home -> same tune played through -> small applause",
 "typeVoices": [
  "warm-serif",
  "rounded-friendly",
  "editorial-serif"
 ],
 "moments": [
  "Back to school",
  "School holidays",
  "Christmas",
  "Summer camps",
  "New Year",
  "Graduation"
 ]
}
```

```json
{
 "id": "art-craft-classes",
 "label": "Art and craft classes",
 "kind": "venue",
 "parent": "education",
 "match": [
  "art classes",
  "art studio classes",
  "pottery classes",
  "painting classes",
  "craft workshop",
  "drawing lessons",
  "ceramics studio",
  "art workshops",
  "paint and sip"
 ],
 "show": "Hands in clay or paint at a shared table, aprons on hooks, work drying on shelves, the teacher showing one stroke, a piece taken home",
 "proof": [
  "Teacher's own work",
  "Students' pieces shown with consent",
  "What one seat includes",
  "Class size stated"
 ],
 "wants": "A relaxed couple of hours, something made by hand and no need to be good",
 "doubts": "I'm not artistic, is it crowded, are materials extra, will my piece survive the kiln?",
 "cliches": [
  "Gallery piece sold as a first try",
  "Paint splash backdrops",
  "Staged group with clean aprons"
 ],
 "angles": [
  "A true first attempt, wobbles and all",
  "From wet clay to your shelf",
  "What one seat includes"
 ],
 "carousels": [
  "Wedge -> centre -> pull -> trim -> glaze"
 ],
 "videoArc": "Clay on the wheel -> teacher steadies hands -> a wobbly bowl rises -> glaze dip -> bowl on a kitchen table",
 "typeVoices": [
  "personal-note",
  "warm-serif",
  "expressive-grotesk"
 ],
 "moments": [
  "Christmas",
  "Valentine's Day",
  "School holidays",
  "Mother's Day",
  "Birthdays",
  "Summer holidays"
 ]
}
```

```json
{
 "id": "kids-sports-academy",
 "label": "Children's sports academy",
 "kind": "venue",
 "parent": "fitness",
 "match": [
  "sports academy",
  "football academy",
  "cricket academy",
  "swimming lessons",
  "swim school",
  "kids football",
  "junior coaching",
  "swimming academy",
  "kids sports"
 ],
 "show": "Real sessions: small groups, a coach kneeling to explain, water confidence at the pool edge, bibs and cones, parents at the side",
 "proof": [
  "Coach certificates and checks as held",
  "Group size stated",
  "First aid cover",
  "Parent words with consent"
 ],
 "wants": "Their child safe, included and getting better, at a time that fits school",
 "doubts": "One coach for too many, only the talented get attention, unsafe pitch or pool",
 "cliches": [
  "Child lifting a gold trophy",
  "Stadium floodlights",
  "Pro athlete posters"
 ],
 "angles": [
  "The first thing we teach in water",
  "What if a child only watches",
  "Our group size and why"
 ],
 "carousels": [
  "Age group per slide -> what they learn -> session length"
 ],
 "videoArc": "Child hesitates at the edge -> coach holds out hands -> first float -> a grin -> towel handover to parent",
 "typeVoices": [
  "rounded-friendly",
  "arena-condensed",
  "bold-geo"
 ],
 "moments": [
  "School holidays",
  "Summer camps",
  "Back to school",
  "New Year",
  "Eid holidays",
  "Spring"
 ],
 "regulated": "Show children only with written parental consent"
}
```

```json
{
 "id": "vocational-training",
 "label": "Vocational and skills institute",
 "kind": "service",
 "parent": "education",
 "match": [
  "vocational training",
  "skills institute",
  "technical institute",
  "trade school",
  "electrician course",
  "welding course",
  "beautician course",
  "culinary school",
  "skill development"
 ],
 "show": "Trainees doing the real task with an instructor: a weld, a wiring board, a plated dish, the workshop bench, protective gear worn properly",
 "proof": [
  "Awarding body accreditation as held",
  "Practical hours stated",
  "Graduate story with consent",
  "Fee and instalments in writing"
 ],
 "wants": "A skill employers pay for, practice on real tools and a certificate that counts",
 "doubts": "Mostly theory, a certificate nobody accepts, promised jobs that don't exist",
 "cliches": [
  "Graduation cap clip art",
  "Engineer in a spotless hard hat",
  "Stacks of cash"
 ],
 "angles": [
  "One day in the workshop",
  "Who accepts the certificate",
  "What you will have used by the end"
 ],
 "carousels": [
  "Module per slide -> the task you can do after it"
 ],
 "videoArc": "Gear on -> instructor demonstrates -> trainee tries and corrects -> finished joint or dish -> module list",
 "typeVoices": [
  "workwear-slab",
  "sturdy-grotesk",
  "classic-trust"
 ],
 "moments": [
  "Exam season",
  "Graduation",
  "Back to school",
  "New Year",
  "Summer",
  "Year end"
 ],
 "regulated": "No job or salary guarantees; accreditation only as held"
}
```

```json
{
 "id": "thrift-vintage",
 "label": "Vintage and thrift store",
 "kind": "hybrid",
 "parent": "fashion",
 "match": [
  "vintage clothing",
  "thrift store",
  "thrift shop",
  "preloved",
  "second hand clothes",
  "vintage store",
  "consignment store",
  "thrifted fashion",
  "vintage finds"
 ],
 "show": "Single real pieces: label and stitching close up, a tape measure across, the actual flaw, the rail restocked, a piece worn by a real person",
 "proof": [
  "Condition grading explained",
  "Flaws photographed",
  "Measurements listed",
  "How authenticity is checked"
 ],
 "wants": "A one-off in good condition that fits, at a fair price, before someone else gets it",
 "doubts": "Hidden stains, vintage sizing that runs small, fakes and no returns",
 "cliches": [
  "Mannequin in a forest",
  "Fake film grain on new stock",
  "Unsorted piles called curated"
 ],
 "angles": [
  "One piece, its label and its flaw",
  "This week's drop",
  "How to measure yourself for vintage"
 ],
 "carousels": [
  "Front -> label -> flaw -> measurements -> price"
 ],
 "videoArc": "Box opened -> a jacket lifted -> brush and steam -> tape across the chest -> hung on the rail",
 "typeVoices": [
  "heritage-slab",
  "personal-note",
  "editorial-serif"
 ],
 "moments": [
  "Back to school",
  "Black Friday",
  "First cold snap",
  "Summer",
  "Eid",
  "Christmas"
 ]
}
```

```json
{
 "id": "art-gallery-artist",
 "label": "Artist and art gallery",
 "kind": "hybrid",
 "parent": "local",
 "match": [
  "art gallery",
  "original artwork",
  "fine artist",
  "paintings for sale",
  "art prints",
  "commissioned portraits",
  "contemporary art",
  "calligraphy art",
  "sculptor"
 ],
 "show": "The work at true size on a wall, brush or knife detail, the artist's table, a piece being wrapped, the signature and edition number",
 "proof": [
  "Medium, size and edition stated",
  "Authenticity certificate if issued",
  "Exhibitions only as held",
  "Artist's own words"
 ],
 "wants": "A piece that means something, seen at its real size, delivered safely",
 "doubts": "Original or a print, how big is it really, will it arrive damaged?",
 "cliches": [
  "Mockup frame in a fake loft",
  "Beret and palette",
  "Wine glasses before blurred art"
 ],
 "angles": [
  "The story of one piece",
  "How big it is, beside a chair",
  "From first sketch to signature"
 ],
 "carousels": [
  "Detail -> full piece -> in a room -> the facts"
 ],
 "videoArc": "Blank corner of canvas -> knife drags colour -> step back to the whole work -> signature -> wrapped for its buyer",
 "typeVoices": [
  "quiet-minimal",
  "editorial-serif",
  "garamond-calm"
 ],
 "moments": [
  "Christmas",
  "Eid",
  "Diwali",
  "Valentine's Day",
  "New Year",
  "Wedding season"
 ]
}
```

```json
{
 "id": "musical-instruments",
 "label": "Musical instrument shop",
 "kind": "hybrid",
 "parent": "ecommerce",
 "match": [
  "musical instruments",
  "instrument shop",
  "music store",
  "guitar shop",
  "piano showroom",
  "drum kits",
  "keyboards and synths",
  "violin shop",
  "instrument repair"
 ],
 "show": "A player trying the instrument in the shop, a neck being set up on the bench, the sound heard rather than described, the wall of real stock",
 "proof": [
  "Authorised dealer status only if held",
  "Setup included as stated",
  "Warranty terms",
  "In-house repair bench"
 ],
 "wants": "The right first instrument or upgrade, set up properly, with someone who can fix it",
 "doubts": "Beginner junk that won't stay in tune, fakes, no help after the sale",
 "cliches": [
  "Flames behind a guitar",
  "Floating notes",
  "Rock star leap"
 ],
 "angles": [
  "Two similar guitars, hear the difference",
  "What a setup changes",
  "A first instrument that stays in tune"
 ],
 "carousels": [
  "Budget level per slide -> what it includes -> who it suits"
 ],
 "videoArc": "Out of tune strum -> bench adjustment -> tuner turns green -> same chord rings -> player nods",
 "typeVoices": [
  "expressive-grotesk",
  "heritage-slab",
  "condensed-punch"
 ],
 "moments": [
  "Christmas",
  "Back to school",
  "Eid",
  "Birthdays",
  "Black Friday",
  "School holidays"
 ]
}
```

```json
{
 "id": "garden-centre",
 "label": "Garden centre and plant shop",
 "kind": "hybrid",
 "parent": "local",
 "match": [
  "garden centre",
  "plant nursery",
  "plant shop",
  "indoor plants",
  "houseplants",
  "saplings",
  "nursery plants",
  "planters and pots",
  "garden store"
 ],
 "show": "Real plants on real benches: roots in a hand, a repot at the counter, the plant on a windowsill, delivery crates, staff pointing at a leaf",
 "proof": [
  "Light and water needs on the label",
  "Grown locally only if true",
  "Replacement terms",
  "Staff advice offered"
 ],
 "wants": "A plant that survives their light and heat, with care they can follow",
 "doubts": "Dies in a week, arrives broken, wrong plant for a flat with little sun",
 "cliches": [
  "Jungle room nobody could keep",
  "Sparkling watering can",
  "Stock hands cupping a seedling"
 ],
 "angles": [
  "Plants for the darkest corner",
  "Why leaves turn yellow",
  "What to plant this month"
 ],
 "carousels": [
  "Room per slide -> its light -> the plant that copes"
 ],
 "videoArc": "Roots checked -> pot filled -> watered at the counter -> set on a windowsill -> a new leaf",
 "typeVoices": [
  "warm-serif",
  "rounded-friendly",
  "personal-note"
 ],
 "moments": [
  "Spring",
  "Monsoon",
  "Mother's Day",
  "Moving season",
  "Christmas",
  "Summer"
 ]
}
```

```json
{
 "id": "mattress-sleep",
 "label": "Mattresses and sleep products",
 "kind": "product",
 "parent": "ecommerce",
 "match": [
  "mattress",
  "mattresses",
  "sleep products",
  "orthopaedic mattress",
  "memory foam",
  "pillows and mattresses",
  "bed in a box",
  "spring mattress",
  "mattress store"
 ],
 "show": "The cut layers of the real mattress, a person lying on their side, unboxing in an ordinary bedroom, the edge pressed by a hand",
 "proof": [
  "Layer materials and thickness",
  "Trial and warranty terms as written",
  "Certification only if held",
  "Buyer review with permission"
 ],
 "wants": "To wake without aches, not sleep hot, and be able to return it if it's wrong",
 "doubts": "Too soft or hard, sagging within a year, returns that are impossible",
 "cliches": [
  "Person floating on clouds",
  "Stretching in perfect sunlight",
  "Wine glass bounce test"
 ],
 "angles": [
  "What is inside, layer by layer",
  "Side or back sleeper",
  "How the trial and return work"
 ],
 "carousels": [
  "Layer per slide -> what it does"
 ],
 "videoArc": "Mattress cut open -> layers fanned -> box carried upstairs -> unrolled on the bed -> someone settles on their side",
 "typeVoices": [
  "quiet-minimal",
  "rounded-friendly",
  "swiss-grotesk"
 ],
 "moments": [
  "Black Friday",
  "New Year",
  "Moving season",
  "Wedding season",
  "Eid",
  "Summer heat"
 ],
 "regulated": "No medical claims such as curing back pain"
}
```

```json
{
 "id": "workwear-uniforms",
 "label": "Uniforms and workwear supplier",
 "kind": "hybrid",
 "parent": "b2b",
 "match": [
  "uniform supplier",
  "uniforms",
  "workwear",
  "school uniforms",
  "corporate uniforms",
  "safety wear",
  "ppe supplier",
  "uniform manufacturer",
  "chef wear"
 ],
 "show": "Staff wearing the kit at work, logo embroidery close up, size sets laid out for fitting, packed orders labelled by department",
 "proof": [
  "Fabric weight and blend",
  "Safety marks only as certified",
  "Sample before bulk",
  "Reorder records kept"
 ],
 "wants": "Kit that survives washing, sizes that fit everyone and delivery before the start date",
 "doubts": "Fading colours, late bulk orders, bulk that doesn't match the sample",
 "cliches": [
  "Smiling team with folded arms",
  "Flat white mockups only",
  "Hard hats thrown in the air"
 ],
 "angles": [
  "The same shirt after many washes",
  "How size sets work",
  "Order early for the new term"
 ],
 "carousels": [
  "Sample -> fit -> approve -> produce -> deliver"
 ],
 "videoArc": "Logo stitched -> collar tugged -> size rail for staff -> boxes labelled -> a team on shift in the kit",
 "typeVoices": [
  "sturdy-grotesk",
  "workwear-slab",
  "swiss-grotesk"
 ],
 "moments": [
  "Back to school",
  "New Year",
  "Summer heat",
  "First cold snap",
  "National Day",
  "Fiscal year start"
 ]
}
```

```json
{
 "id": "food-truck",
 "label": "Food truck and street food",
 "kind": "venue",
 "parent": "restaurant",
 "match": [
  "food truck",
  "food cart",
  "street food stall",
  "food stall",
  "mobile kitchen",
  "pop up food",
  "night market stall",
  "food kiosk"
 ],
 "show": "The truck with its hatch open, food hitting the griddle, the handover through the window, tonight's pitch and the queue as it is",
 "proof": [
  "Food permit or hygiene grade as held",
  "Today's location and hours",
  "Prep done in the open",
  "Customer words with permission"
 ],
 "wants": "Hot food made in front of them, a clear price board and knowing where you are",
 "doubts": "Where are you today, is it clean, will you have sold out?",
 "cliches": [
  "Neon vintage truck render",
  "Flames bigger than the food",
  "Fake crowd"
 ],
 "angles": [
  "Where we park this week",
  "One item from raw to wrapper",
  "The sauce we make each morning"
 ],
 "carousels": [
  "Day per slide -> place and hours"
 ],
 "videoArc": "Shutter up -> griddle sizzle -> build close up -> passed through the hatch -> first bite on the kerb",
 "typeVoices": [
  "condensed-punch",
  "chunky-serif",
  "festive-pop"
 ],
 "moments": [
  "Summer",
  "Ramadan",
  "Eid",
  "National Day",
  "School holidays",
  "New Year's Eve"
 ]
}
```

```json
{
 "id": "butcher-seafood",
 "label": "Butcher and fishmonger",
 "kind": "venue",
 "parent": "grocery",
 "match": [
  "butcher",
  "butchery",
  "meat shop",
  "fishmonger",
  "seafood market",
  "fresh meat delivery",
  "fish shop",
  "qurbani",
  "meat delivery",
  "halal butcher"
 ],
 "show": "The counter as it is today, a clean cut by the butcher, fish on ice with its source, the order wrapped and labelled, the cold box on the bike",
 "proof": [
  "Source farm or landing site if known",
  "Halal certification only if held",
  "Cut to order",
  "Hygiene grade as shown"
 ],
 "wants": "Fresh meat or fish cut for how they cook, weighed honestly and kept cold on delivery",
 "doubts": "Old stock, short weight, unclear origin, a warm parcel",
 "cliches": [
  "Steak with fire and flying salt",
  "Smiling cartoon cow",
  "Rustic props around a plastic cut"
 ],
 "angles": [
  "Ask for this cut for that dish",
  "How to tell fish is fresh",
  "From order to cold box"
 ],
 "carousels": [
  "Dish per slide -> the cut and how to cook it"
 ],
 "videoArc": "Ice shovelled -> fish laid out -> knife along the bone -> scale reading -> parcel into the cold box",
 "typeVoices": [
  "heritage-slab",
  "sturdy-grotesk",
  "warm-serif"
 ],
 "moments": [
  "Eid ul Adha",
  "Ramadan",
  "Christmas",
  "Summer",
  "Lunar New Year",
  "Eid ul Fitr"
 ],
 "regulated": "No graphic slaughter imagery; halal or origin claims only if certified"
}
```

```json
{
 "id": "ice-cream-gelato",
 "label": "Ice cream and gelato shop",
 "kind": "venue",
 "parent": "cafe",
 "match": [
  "ice cream",
  "gelato",
  "ice cream shop",
  "gelato shop",
  "frozen yogurt",
  "kulfi",
  "soft serve",
  "ice cream parlour",
  "sorbet"
 ],
 "show": "The scoop being pulled, the pans as they are, a batch churning, a cone in real light starting to melt, the counter on a warm evening",
 "proof": [
  "Made on site only if true",
  "Real ingredients named",
  "Allergens listed",
  "Opening hours"
 ],
 "wants": "A flavour worth the walk, real ingredients and a family treat tonight",
 "doubts": "Made here or from a tub, any allergens, open late?",
 "cliches": [
  "Plastic-perfect scoops",
  "Impossible scoop tower",
  "Snow graphics"
 ],
 "angles": [
  "This week's flavour and what is in it",
  "From fruit to pan",
  "Late hours on warm nights"
 ],
 "carousels": [
  "Flavour per slide -> ingredients -> allergens"
 ],
 "videoArc": "Fruit cut -> base poured -> paddle churns -> scoop curls -> first lick before it drips",
 "typeVoices": [
  "rounded-friendly",
  "chunky-serif",
  "festive-pop"
 ],
 "moments": [
  "Summer",
  "School holidays",
  "Eid",
  "Ramadan iftar",
  "Birthdays",
  "Diwali"
 ]
}
```

```json
{
 "id": "chocolate-confectionery",
 "label": "Chocolatier and confectionery",
 "kind": "product",
 "parent": "restaurant",
 "match": [
  "chocolatier",
  "chocolate shop",
  "artisan chocolate",
  "handmade chocolates",
  "confectionery",
  "candy shop",
  "chocolate boxes",
  "truffles",
  "sweets brand"
 ],
 "show": "Tempered chocolate on the slab, a piece snapped to show the inside, the box filled by hand, the ingredient list beside it",
 "proof": [
  "Cocoa origin if known",
  "Small batches only if true",
  "Allergens and best-before",
  "Buyer review with permission"
 ],
 "wants": "A gift that looks and tastes special and arrives unmelted",
 "doubts": "Waxy taste, melted in the post, small box for the price, unclear allergens",
 "cliches": [
  "Liquid chocolate ribbons",
  "Cocoa dust explosions",
  "Hearts everywhere"
 ],
 "angles": [
  "What is inside each piece",
  "How we ship in heat",
  "Build your own box"
 ],
 "carousels": [
  "Piece per slide -> filling -> who would love it"
 ],
 "videoArc": "Chocolate swept on marble -> moulds filled -> tapped out glossy -> one snapped -> lid placed on the box",
 "typeVoices": [
  "didone-luxe",
  "warm-serif",
  "chunky-serif"
 ],
 "moments": [
  "Eid",
  "Valentine's Day",
  "Christmas",
  "Diwali",
  "Mother's Day",
  "Wedding season"
 ]
}
```

```json
{
 "id": "juice-salad-bar",
 "label": "Juice, smoothie and salad bar",
 "kind": "venue",
 "parent": "cafe",
 "match": [
  "juice bar",
  "smoothie bar",
  "salad bar",
  "fresh juice",
  "acai bowls",
  "cold pressed juice",
  "healthy cafe",
  "juice shop",
  "salad shop"
 ],
 "show": "Whole fruit and greens at the counter, the press running, the bowl built in front of the customer, a cup with condensation at lunch",
 "proof": [
  "Ingredients listed per item",
  "Pressed to order only if true",
  "Allergens shown",
  "Hygiene grade as held"
 ],
 "wants": "Something fresh, quick and filling on a work break, with no hidden sugar",
 "doubts": "Syrup and ice instead of fruit, tiny portion, pre-made all day",
 "cliches": [
  "Detox miracle talk",
  "Fruit splashing mid-air",
  "Tape measure beside a glass"
 ],
 "angles": [
  "Exactly what goes in this cup",
  "Lunch ready on your break",
  "Fruit in season now"
 ],
 "carousels": [
  "Item per slide -> ingredients in order"
 ],
 "videoArc": "Crate opened -> fruit halved -> press runs -> poured to the line -> handed over, lid on",
 "typeVoices": [
  "rounded-friendly",
  "bold-geo",
  "expressive-grotesk"
 ],
 "moments": [
  "Summer heat",
  "New Year",
  "Ramadan iftar",
  "Back to school",
  "Summer",
  "Spring"
 ],
 "regulated": "No detox, cure or weight-loss claims"
}
```

```json
{
 "id": "musician-performer",
 "label": "Musician, band and DJ",
 "kind": "service",
 "parent": "local",
 "match": [
  "musician",
  "band for hire",
  "dj services",
  "wedding band",
  "live music",
  "singer songwriter",
  "dj for events",
  "qawwali group",
  "music artist"
 ],
 "show": "The act actually playing: sound check, hands on the deck or strings, a real room reacting, the set list taped to the floor",
 "proof": [
  "Clips from real gigs",
  "What the booking includes",
  "Equipment brought",
  "Client words with permission"
 ],
 "wants": "To hear them before booking, know the price and trust they'll turn up and read the room",
 "doubts": "Do they sound like the demo, will they be late, are speakers extra?",
 "cliches": [
  "Silhouette with raised hands",
  "Equaliser bars",
  "Smoke and lasers that won't be there"
 ],
 "angles": [
  "A short honest clip from a real set",
  "What arrives with us",
  "How we build a set list with you"
 ],
 "carousels": [
  "Event type per slide -> set length -> what we bring"
 ],
 "videoArc": "Cases carried in -> cables run -> sound check line -> first song -> the room joins in",
 "typeVoices": [
  "expressive-grotesk",
  "condensed-punch",
  "deco-elegant"
 ],
 "moments": [
  "Wedding season",
  "New Year's Eve",
  "Christmas party season",
  "Summer",
  "Graduation",
  "Eid"
 ]
}
```

```json
{
 "id": "podcast-media",
 "label": "Podcast and independent media",
 "kind": "digital",
 "parent": "local",
 "match": [
  "podcast",
  "podcast show",
  "media publication",
  "online magazine",
  "news newsletter",
  "independent media",
  "digital publication",
  "podcast network"
 ],
 "show": "The real recording table with its mics, one strong line from the episode on screen, question notes, the editor trimming audio",
 "proof": [
  "Guest named with permission",
  "Sources linked",
  "Release schedule kept",
  "Corrections posted openly"
 ],
 "wants": "One idea worth their commute, from a host they trust, on a regular day",
 "doubts": "Is it all adverts, is it researched, why this show over another?",
 "cliches": [
  "Retro microphone stock",
  "Sound waves over a headshot",
  "Shocked viral faces"
 ],
 "angles": [
  "The one moment from this episode",
  "What we checked before publishing",
  "Start with these episodes"
 ],
 "carousels": [
  "Question -> the answer in the guest's words -> listen"
 ],
 "videoArc": "Mics adjusted -> a question asked -> the guest pauses and answers -> the line captioned -> episode page",
 "typeVoices": [
  "editorial-serif",
  "expressive-grotesk",
  "swiss-grotesk"
 ],
 "moments": [
  "New Year",
  "Back to school",
  "Summer",
  "Year end",
  "Ramadan",
  "Christmas"
 ],
 "regulated": "Label sponsored content; quote guests only as they spoke"
}
```

```json
{
 "id": "metal-fabrication",
 "label": "Manufacturing and metal fabrication",
 "kind": "service",
 "parent": "b2b",
 "match": [
  "metal fabrication",
  "cnc machining",
  "fabrication workshop",
  "precision engineering",
  "sheet metal",
  "machine shop",
  "injection moulding",
  "industrial manufacturing",
  "foundry"
 ],
 "show": "The shop floor as it runs: a part on the machine, calipers on a finished piece, the drawing beside it, batches tagged on a rack",
 "proof": [
  "Quality certification only if held",
  "Machine list and capacity",
  "Inspection report sample",
  "Material certificates"
 ],
 "wants": "Parts to drawing, repeatable, delivered when promised, with a quick quote",
 "doubts": "Out of tolerance batches, late delivery stopping their line, a shop that can't scale",
 "cliches": [
  "Welding sparks stock",
  "Interlocking gears",
  "Engineer pointing at nothing"
 ],
 "angles": [
  "One part from drawing to inspection",
  "What we can and can't make",
  "How we check a batch"
 ],
 "carousels": [
  "Drawing -> setup -> first article -> inspection -> dispatch"
 ],
 "videoArc": "Drawing on the bench -> tool path starts -> chips fly -> calipers read -> crate strapped for dispatch",
 "typeVoices": [
  "swiss-grotesk",
  "sturdy-grotesk",
  "dev-mono"
 ],
 "moments": [
  "Year end",
  "Fiscal year start",
  "New Year planning",
  "Budget announcements",
  "Summer",
  "Lunar New Year"
 ],
 "regulated": "State tolerances and certifications only as held; show no client's protected design"
}
```

```json
{
 "id": "contract-manufacturing",
 "label": "Private label and contract manufacturing",
 "kind": "service",
 "parent": "b2b",
 "match": [
  "private label",
  "contract manufacturing",
  "white label manufacturer",
  "oem manufacturer",
  "odm manufacturer",
  "toll manufacturing",
  "custom formulation",
  "third party manufacturing"
 ],
 "show": "Sample batches on the bench with labels, the filling line, a quality technician checking, a founder approving a sample",
 "proof": [
  "Manufacturing certification only if held",
  "Minimum order and lead time",
  "Sample process",
  "Testing reports"
 ],
 "wants": "A small enough first order, bulk that matches the sample and a product under their name",
 "doubts": "High minimums, copied formulas, bulk that differs, slow replies",
 "cliches": [
  "Handshake over a conveyor",
  "Globe with arrows",
  "Rows of blank bottle renders"
 ],
 "angles": [
  "From your idea to a sample",
  "What the minimum order means",
  "What you own and what we own"
 ],
 "carousels": [
  "Brief -> sample -> approve -> pack -> produce -> ship"
 ],
 "videoArc": "Founder's notes -> bench sample mixed -> labels tried -> line filling -> cartons sealed",
 "typeVoices": [
  "swiss-grotesk",
  "geometric-tech",
  "classic-trust"
 ],
 "moments": [
  "New Year planning",
  "Ramadan",
  "Black Friday",
  "Year end",
  "Lunar New Year",
  "Summer"
 ],
 "regulated": "Certifications and testing only as documented"
}
```

```json
{
 "id": "packaging-supplier",
 "label": "Packaging supplier",
 "kind": "hybrid",
 "parent": "b2b",
 "match": [
  "packaging supplier",
  "packaging company",
  "corrugated boxes",
  "custom boxes",
  "packaging materials",
  "food packaging",
  "carton manufacturer",
  "paper bags supplier",
  "mailer boxes"
 ],
 "show": "The box doing its job: folded by hand, stacked, drop tested, holding the customer's product; board and print swatches",
 "proof": [
  "Board grade stated",
  "Food-contact compliance only if certified",
  "Sample before the run",
  "Lead time and minimums"
 ],
 "wants": "Boxes that fit, protect and look right, in a quantity they can store, on time",
 "doubts": "Crushed goods, colour off from the proof, late stock before a busy season",
 "cliches": [
  "Pile of blank cardboard",
  "Leaf stickers as eco claims",
  "Floating box renders"
 ],
 "angles": [
  "Why this box uses this board",
  "Order before the gift season",
  "The right size saves space and breakage"
 ],
 "carousels": [
  "Product type per slide -> box style -> board"
 ],
 "videoArc": "Flat blank folded -> product slides in -> dropped from table height -> opened intact -> pallet wrapped",
 "typeVoices": [
  "swiss-grotesk",
  "sturdy-grotesk",
  "bold-geo"
 ],
 "moments": [
  "Eid",
  "Christmas",
  "Black Friday",
  "Diwali",
  "Lunar New Year",
  "Wedding season"
 ],
 "regulated": "Eco or recyclable claims only where specific and true"
}
```

```json
{
 "id": "wholesale-distributor",
 "label": "Wholesale and distribution",
 "kind": "hybrid",
 "parent": "b2b",
 "match": [
  "wholesale",
  "wholesaler",
  "distributor",
  "distribution company",
  "bulk supplier",
  "trade supplier",
  "fmcg distributor",
  "b2b supplier",
  "stockist enquiries"
 ],
 "show": "The warehouse aisle with real stock, a picker checking the order sheet, the loading bay, a shop owner receiving the delivery",
 "proof": [
  "Authorised distributorship only if held",
  "Delivery days and areas",
  "Return and expiry terms",
  "Minimum order"
 ],
 "wants": "Stock when promised, fair trade prices, fresh dates and terms in writing",
 "doubts": "Short deliveries, near-expiry goods, shifting prices, nobody answering",
 "cliches": [
  "Forklift render",
  "Network map lines",
  "Cartons floating round a globe"
 ],
 "angles": [
  "How an order leaves the warehouse",
  "Delivery days by area",
  "How we handle expiry dates"
 ],
 "carousels": [
  "Order -> pick -> check -> load -> deliver"
 ],
 "videoArc": "Order message arrives -> shelf picked -> count checked -> van loaded -> shop shelf filled",
 "typeVoices": [
  "sturdy-grotesk",
  "swiss-grotesk",
  "workwear-slab"
 ],
 "moments": [
  "Ramadan",
  "Eid",
  "Christmas",
  "Diwali",
  "Back to school",
  "Lunar New Year"
 ]
}
```

```json
{
 "id": "equipment-rental",
 "label": "Equipment and machinery rental",
 "kind": "service",
 "parent": "b2b",
 "match": [
  "equipment rental",
  "machinery rental",
  "equipment hire",
  "plant hire",
  "generator rental",
  "crane rental",
  "scaffolding hire",
  "tool hire",
  "excavator rental",
  "forklift rental"
 ],
 "show": "The actual machine checked in the yard, loaded on the trailer, working on site with an operator in proper gear",
 "proof": [
  "Service and inspection records",
  "Operator licences as held",
  "Rate and what it includes",
  "Breakdown replacement terms"
 ],
 "wants": "The right machine on site on time, working, with a clear day or week rate",
 "doubts": "Breakdowns that stop work, surprise fuel and transport charges, uncertified operators",
 "cliches": [
  "Clean machine on white",
  "Crane silhouette at sunset",
  "Hard hat clip art"
 ],
 "angles": [
  "What we check before it leaves",
  "Day rate, what is in and out",
  "Choosing the right size"
 ],
 "carousels": [
  "Job per slide -> machine -> what it needs on site"
 ],
 "videoArc": "Checklist on the machine -> loaded and chained -> site gate opens -> first lift -> handover signed",
 "typeVoices": [
  "sturdy-grotesk",
  "workwear-slab",
  "condensed-punch"
 ],
 "moments": [
  "Summer",
  "Monsoon",
  "Year end",
  "Fiscal year start",
  "Winter",
  "Spring"
 ]
}
```

```json
{
 "id": "medical-equipment-supplier",
 "label": "Medical equipment supplier",
 "kind": "hybrid",
 "parent": "b2b",
 "match": [
  "medical equipment",
  "medical supplies",
  "surgical instruments",
  "hospital equipment",
  "medical device distributor",
  "mobility aids",
  "wheelchair supplier",
  "oxygen concentrator",
  "lab equipment supplier"
 ],
 "show": "A technician setting up the device with clinic staff, serial labels, the service bench, a mobility aid adjusted for its user",
 "proof": [
  "Regulatory registration only as held",
  "Warranty and service terms",
  "Installation and training as stated",
  "Manufacturer authorisation if held"
 ],
 "wants": "Certified kit that arrives, gets installed and is serviced quickly when it fails",
 "doubts": "Grey-market devices, no spares, slow service, missing papers",
 "cliches": [
  "Stethoscope on a keyboard",
  "Glowing medical icons",
  "Doctor with folded arms"
 ],
 "angles": [
  "What installation and training cover",
  "Adjusting a wheelchair properly",
  "How a service call works"
 ],
 "carousels": [
  "Select -> deliver -> install -> train -> service"
 ],
 "videoArc": "Crate opened -> serial checked -> device set up -> nurse tries it -> service sticker applied",
 "typeVoices": [
  "swiss-grotesk",
  "classic-trust",
  "humanist-care"
 ],
 "moments": [
  "Fiscal year start",
  "Year end",
  "Winter",
  "Monsoon",
  "Budget announcements",
  "Ramadan"
 ],
 "regulated": "No treatment claims beyond the device's registration"
}
```

```json
{
 "id": "farm-produce",
 "label": "Farm and farm-direct produce",
 "kind": "hybrid",
 "parent": "grocery",
 "match": [
  "farm fresh",
  "family farm",
  "farm to table",
  "vegetable box",
  "organic farm",
  "orchard",
  "farm shop",
  "mango farm",
  "farm produce",
  "honey farm"
 ],
 "show": "Today's harvest in the field in the farmer's hands, soil on the roots, crates being packed, the box on a kitchen table",
 "proof": [
  "Farm location",
  "Harvest date",
  "Organic certification only if held",
  "Growing method in plain words"
 ],
 "wants": "Produce picked recently, honestly grown, arriving in good shape in season",
 "doubts": "Is it really from the farm, bruised on arrival, sprayed, dearer than the market?",
 "cliches": [
  "Stock farmer at golden sunset",
  "Identical perfect vegetables",
  "Cartoon barn"
 ],
 "angles": [
  "What came out of the ground today",
  "Why this fruit isn't ready yet",
  "This week's box"
 ],
 "carousels": [
  "Field -> pick -> wash -> pack -> door"
 ],
 "videoArc": "Dawn in the field -> fruit twisted off -> crate filled -> box taped -> opened on a kitchen table",
 "typeVoices": [
  "warm-serif",
  "heritage-slab",
  "personal-note"
 ],
 "moments": [
  "Summer",
  "Monsoon",
  "Spring",
  "Ramadan",
  "Christmas",
  "Harvest season"
 ],
 "regulated": "Organic or pesticide-free claims only with certification or proof"
}
```

```json
{
 "id": "agri-inputs",
 "label": "Seeds, fertiliser and farm inputs",
 "kind": "hybrid",
 "parent": "b2b",
 "match": [
  "agri inputs",
  "fertiliser",
  "fertilizer",
  "seed company",
  "pesticide dealer",
  "crop protection",
  "agriculture supplies",
  "drip irrigation",
  "animal feed supplier",
  "agro dealer"
 ],
 "show": "An agronomist in a farmer's field turning a leaf, a soil sample, the labelled bag with its batch number, the dealer counter in season",
 "proof": [
  "Registration numbers on pack",
  "Trial results only as recorded",
  "Dosage from the label",
  "Farmer words with consent"
 ],
 "wants": "Genuine stock, the right dose at the right time and advice they can act on",
 "doubts": "Counterfeit seed, money wasted on the wrong product, no help when the crop suffers",
 "cliches": [
  "Giant vegetables",
  "Wheat field thumbs up",
  "Cash growing from soil"
 ],
 "angles": [
  "Spot this on a leaf, do this",
  "How to check a bag is genuine",
  "What to do before sowing"
 ],
 "carousels": [
  "Crop stage per slide -> what to check"
 ],
 "videoArc": "Boots between rows -> leaf turned over -> soil pulled -> bag label read -> measured dose mixed",
 "typeVoices": [
  "sturdy-grotesk",
  "workwear-slab",
  "multiscript-soft"
 ],
 "moments": [
  "Sowing season",
  "Harvest season",
  "Monsoon",
  "Spring",
  "Winter",
  "Budget announcements"
 ],
 "regulated": "No yield guarantees; follow label dosage and safety rules"
}
```

```json
{
 "id": "dairy-livestock",
 "label": "Dairy and livestock farm",
 "kind": "hybrid",
 "parent": "grocery",
 "match": [
  "dairy farm",
  "fresh milk",
  "livestock farm",
  "poultry farm",
  "cattle farm",
  "goat farm",
  "milk delivery",
  "farm eggs",
  "desi ghee farm",
  "livestock for sale"
 ],
 "show": "Clean sheds with animals at ease, milking and chilling equipment, bottles sealed and dated, eggs checked and boxed",
 "proof": [
  "Test results with date",
  "Vaccination records",
  "Chilling and delivery times",
  "Farm visit offered"
 ],
 "wants": "Pure milk or healthy animals from a farm they could visit",
 "doubts": "Added water, unclean sheds, stale delivery, sick animals sold",
 "cliches": [
  "Smiling cartoon cow",
  "Alpine meadow that isn't theirs",
  "Milk splash renders"
 ],
 "angles": [
  "From milking to your door",
  "How we test the milk",
  "Visit day at the farm"
 ],
 "carousels": [
  "Feed -> milking -> chilling -> bottling -> delivery"
 ],
 "videoArc": "Shed at dawn -> milking begins -> tank temperature shown -> bottle sealed and dated -> doorstep",
 "typeVoices": [
  "warm-serif",
  "heritage-slab",
  "rounded-friendly"
 ],
 "moments": [
  "Ramadan",
  "Eid ul Adha",
  "Summer heat",
  "Winter",
  "Diwali",
  "Back to school"
 ],
 "regulated": "No health claims; purity claims only with test results"
}
```

```json
{
 "id": "self-storage",
 "label": "Self storage",
 "kind": "venue",
 "parent": "local",
 "match": [
  "self storage",
  "storage units",
  "storage facility",
  "storage space rental",
  "personal storage",
  "business storage",
  "mini storage",
  "document storage"
 ],
 "show": "A real unit with stacked boxes and a tape measure, the lit corridor, the lock in the customer's hand, a van at the loading door",
 "proof": [
  "Unit sizes shown with real contents",
  "Security as installed",
  "Access hours",
  "Price and notice terms"
 ],
 "wants": "A dry, secure space they can reach, in a size that fits without overpaying",
 "doubts": "Damp or pests, price jumps after the first month, no access when needed",
 "cliches": [
  "Overflowing cartoon cupboard",
  "Giant padlock render",
  "Couple pointing at an empty unit"
 ],
 "angles": [
  "What fits in this size",
  "Pack so nothing gets damp or crushed",
  "The price after the first month"
 ],
 "carousels": [
  "Unit size per slide -> what fits"
 ],
 "videoArc": "Boxes in a hallway -> van at the door -> unit filled in order -> own lock clicks -> a clear hallway at home",
 "typeVoices": [
  "sturdy-grotesk",
  "swiss-grotesk",
  "bold-geo"
 ],
 "moments": [
  "Moving season",
  "Summer",
  "Year end",
  "Back to school",
  "Graduation",
  "Spring cleaning"
 ]
}
```

```json
{
 "id": "passenger-transport",
 "label": "Passenger and school transport",
 "kind": "service",
 "parent": "local",
 "match": [
  "passenger transport",
  "bus rental",
  "coach hire",
  "school transport",
  "staff transport",
  "shuttle service",
  "van with driver",
  "minibus hire",
  "pick and drop service"
 ],
 "show": "The actual vehicle inside and out, the driver's morning check, seat belts, passengers boarding at a marked stop",
 "proof": [
  "Vehicle permit and insurance as held",
  "Driver licence checks",
  "Maintenance log",
  "Tracking only if fitted"
 ],
 "wants": "On time every day, safe drivers, a clean vehicle and one number that answers",
 "doubts": "Late pickups, unchecked drivers, overcrowding, a different van than shown",
 "cliches": [
  "Stock bus on an empty highway",
  "Cartoon school bus",
  "Globe with route lines"
 ],
 "angles": [
  "The check before the first pickup",
  "What happens if a vehicle breaks down",
  "Routes with seats open"
 ],
 "carousels": [
  "Route per slide -> pickup times -> seats"
 ],
 "videoArc": "Tyres and lights checked at dawn -> doors open -> belts click -> drop at the gate -> parent messaged",
 "typeVoices": [
  "sturdy-grotesk",
  "classic-trust",
  "humanist-care"
 ],
 "moments": [
  "Back to school",
  "Hajj season",
  "Wedding season",
  "School holidays",
  "Summer",
  "Ramadan"
 ],
 "regulated": "Safety claims only as documented; show children only with consent"
}
```

```json
{
 "id": "motorcycle-dealer",
 "label": "Motorcycle and scooter dealer",
 "kind": "hybrid",
 "parent": "automotive",
 "match": [
  "motorcycle dealer",
  "motorbike showroom",
  "bike dealership",
  "scooter dealer",
  "motorcycles for sale",
  "two wheeler",
  "motorbike service",
  "used motorcycles"
 ],
 "show": "The bike on the shop floor at eye level, controls and tyres close up, a rider in full gear, the service bay, keys handed over",
 "proof": [
  "Authorised dealer status if held",
  "Service history for used bikes",
  "On-road price breakdown",
  "Warranty terms"
 ],
 "wants": "A reliable bike they can afford, with spares and service nearby",
 "doubts": "Hidden registration costs, tampered used bikes, parts that take weeks",
 "cliches": [
  "Wheelie action shots",
  "Flames and speed lines",
  "Rider without a helmet"
 ],
 "angles": [
  "What the on-road price includes",
  "Check these on a used bike",
  "First service, what happens"
 ],
 "carousels": [
  "Rider need per slide -> model type -> running cost"
 ],
 "videoArc": "Cover pulled off -> engine starts -> jacket zipped, helmet on -> keys passed -> rides out slowly",
 "typeVoices": [
  "condensed-punch",
  "sturdy-grotesk",
  "bold-geo"
 ],
 "moments": [
  "Eid",
  "Diwali",
  "Back to school",
  "Summer",
  "New Year",
  "Black Friday"
 ],
 "regulated": "Always show helmets; no stunts or speeding; finance terms stated"
}
```

```json
{
 "id": "roadside-towing",
 "label": "Towing and roadside assistance",
 "kind": "service",
 "parent": "automotive",
 "match": [
  "towing service",
  "tow truck",
  "roadside assistance",
  "car recovery",
  "breakdown service",
  "vehicle recovery",
  "mobile mechanic",
  "jump start service",
  "flatbed towing"
 ],
 "show": "The recovery truck at the roadside with hazards on, straps fitted properly, a battery being tested, the driver calling ahead",
 "proof": [
  "Area and hours covered",
  "Price quoted before dispatch",
  "Recovery insurance as held",
  "Customer words with permission"
 ],
 "wants": "Someone who comes, a price known on the phone and no damage to the car",
 "doubts": "Long waits, a bill that changes at the roadside, scratched bumpers",
 "cliches": [
  "Panicking driver beside a smoking engine",
  "Cartoon tow truck",
  "Car chase lighting"
 ],
 "angles": [
  "Where to stand while you wait",
  "What we ask on the first call",
  "Flat battery or something else"
 ],
 "carousels": [
  "Call -> location -> price -> arrival -> loaded"
 ],
 "videoArc": "Hazards blinking -> truck pulls in behind -> battery tested -> straps tightened -> car lifted level",
 "typeVoices": [
  "condensed-punch",
  "sturdy-grotesk",
  "workwear-slab"
 ],
 "moments": [
  "Summer heat",
  "Monsoon",
  "First cold snap",
  "Eid holidays",
  "Christmas",
  "School holidays"
 ]
}
```

```json
{
 "id": "campsite-glamping",
 "label": "Campsite and glamping",
 "kind": "venue",
 "parent": "travel",
 "match": [
  "glamping",
  "campsite",
  "camping site",
  "desert camp",
  "riverside camp",
  "eco camp",
  "camping resort",
  "tented camp",
  "caravan park"
 ],
 "show": "The actual tent and bed, the washroom block, the path at night with its lamps, the fire pit, the weather as it is",
 "proof": [
  "What a night includes",
  "Safety and guide cover",
  "Road access described",
  "Guest words with permission"
 ],
 "wants": "A night outdoors that is comfortable, safe and looks like the photos",
 "doubts": "Toilets, heat or cold, insects, phone signal, how rough is the road?",
 "cliches": [
  "Tent under a fake galaxy",
  "Only marshmallow close-ups",
  "Wilderness that isn't the site"
 ],
 "angles": [
  "The washroom, honestly",
  "What to pack this month",
  "The drive in, filmed"
 ],
 "carousels": [
  "Arrive -> tent -> dinner -> night -> morning"
 ],
 "videoArc": "Track to the gate -> tent flap opens on the bed -> fire lit -> lamps along the path -> morning view",
 "typeVoices": [
  "warm-serif",
  "heritage-slab",
  "personal-note"
 ],
 "moments": [
  "Winter season",
  "Summer",
  "Eid holidays",
  "School holidays",
  "National Day",
  "Spring"
 ]
}
```

```json
{
 "id": "faith-community",
 "label": "Mosque, church and faith community",
 "kind": "venue",
 "parent": "local",
 "match": [
  "church",
  "mosque",
  "temple",
  "gurdwara",
  "masjid",
  "parish",
  "congregation",
  "islamic centre",
  "church community",
  "place of worship"
 ],
 "show": "The real community: doors open before a gathering, volunteers laying mats or chairs, a food drive table, a children's class, the notice board",
 "proof": [
  "Times and address",
  "Registered charity number if held",
  "How donations are used",
  "Safeguarding contact"
 ],
 "wants": "To know the times, feel welcome as a newcomer and see where help goes",
 "doubts": "Will I be welcome, what do I wear, where does the money go?",
 "cliches": [
  "Rays of light from the sky",
  "Stock praying hands",
  "A crowd that isn't theirs"
 ],
 "angles": [
  "First visit, what to expect",
  "This week's times",
  "What last month's drive provided"
 ],
 "carousels": [
  "Arrive -> where to go -> the gathering -> after"
 ],
 "videoArc": "Doors unlocked -> chairs or mats set -> people greeting -> a shared meal table -> next date on the board",
 "typeVoices": [
  "garamond-calm",
  "multiscript-soft",
  "classic-trust"
 ],
 "moments": [
  "Ramadan",
  "Eid",
  "Christmas",
  "Easter",
  "Diwali",
  "New Year"
 ],
 "regulated": "No pressure to give; never show worshippers or children without consent"
}
```

```json
{
 "id": "animal-rescue",
 "label": "Animal rescue and shelter",
 "kind": "service",
 "parent": "local",
 "match": [
  "animal rescue",
  "animal shelter",
  "pet adoption",
  "stray rescue",
  "animal welfare",
  "adopt a dog",
  "adopt a cat",
  "wildlife rescue"
 ],
 "show": "One real animal and its volunteer, the clean kennel, feeding time, the vet check, the day it goes home",
 "proof": [
  "Registration if held",
  "Vet records",
  "How donations were spent",
  "Adoption follow-up"
 ],
 "wants": "To meet the right animal, trust the group and see their donation at work",
 "doubts": "Is the animal healthy, is the group genuine, can I manage this pet?",
 "cliches": [
  "Sad eyes behind bars with piano music",
  "Cartoon paws",
  "Graphic injury photos"
 ],
 "angles": [
  "Meet one animal as it really is",
  "What a month of food covers",
  "Foster before you adopt"
 ],
 "carousels": [
  "Rescue -> vet -> recovery -> foster -> home"
 ],
 "videoArc": "A cautious nose -> volunteer waits -> vet check -> first play -> carried out with the new family",
 "typeVoices": [
  "rounded-friendly",
  "humanist-care",
  "personal-note"
 ],
 "moments": [
  "World Animal Day",
  "Winter",
  "Summer heat",
  "Christmas",
  "Ramadan",
  "Monsoon"
 ],
 "regulated": "No graphic suffering; donation uses only as recorded"
}
```

```json
{
 "id": "tattoo-piercing",
 "label": "Tattoo and piercing studio",
 "kind": "service",
 "parent": "local",
 "match": [
  "tattoo studio",
  "tattoo artist",
  "tattoo shop",
  "piercing studio",
  "body piercing",
  "fine line tattoo",
  "custom tattoo",
  "tattoo removal"
 ],
 "show": "A sterile setup opened in front of the client, the stencil on skin, the artist working in gloves, the healed piece weeks later",
 "proof": [
  "Studio licence or hygiene registration",
  "Single-use needles shown",
  "Healed work, not only fresh",
  "Aftercare sheet"
 ],
 "wants": "An artist whose style matches, a clean studio and a piece that heals well",
 "doubts": "Infection, blurred lines later, pain, an unclear price",
 "cliches": [
  "Skull and flame wallpaper",
  "Only fresh filtered work",
  "Tough-guy poses"
 ],
 "angles": [
  "Fresh and healed side by side",
  "How the station is set up",
  "Booking and deposit, plainly"
 ],
 "carousels": [
  "Idea -> sketch -> stencil -> session -> healed"
 ],
 "videoArc": "Wrapped station -> needle pack opened -> stencil peeled -> the first line -> the piece healed",
 "typeVoices": [
  "condensed-punch",
  "heritage-slab",
  "expressive-grotesk"
 ],
 "moments": [
  "New Year",
  "Summer",
  "Valentine's Day",
  "Year end",
  "Halloween",
  "Birthdays"
 ],
 "regulated": "Adults only; no minors; follow local hygiene rules and show no filtered results"
}
```
