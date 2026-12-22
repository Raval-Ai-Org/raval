import type { Place, Rule } from "./types";

const CALIFORNIA_PRICES: Rule = {
  text: "California's hidden fees law (SB 478) says an advertised price must include every mandatory charge except government taxes and reasonable shipping. Restaurants may show a mandatory fee separately only if it is clear wherever prices appear.",
  source: "California Attorney General",
  href: "https://oag.ca.gov/hiddenfees",
};

export const US_WEST: Place[] = [
  {
    slug: "california",
    name: "California",
    kind: "state",
    country: "united-states",
    region: "United States",
    dates: "Lunar New Year and Cinco de Mayo",
    lede: "One state, many markets. Plan posts for coast, valley and desert customers in English and Spanish, with prices shown the way state law asks.",
    intro:
      "A plan for California has to choose. Coastal cities pay for convenience and design, the Central Valley cares about value and family, and the desert empties and fills with the seasons. Almost everywhere, a large share of customers speak Spanish at home, and many brands still forget to talk to them.",
    areas: [
      [
        "Los Angeles and Orange County",
        "Looks matter, driving time matters more. Always name the neighbourhood.",
      ],
      ["Bay Area", "Busy, sceptical and online. Short facts beat slogans."],
      ["San Diego", "Outdoors, military families and visitors from across the border."],
      ["Sacramento and the Central Valley", "Farms, commuters and homeowners who compare quotes."],
      [
        "Wine country and the Central Coast",
        "Weekend trips. Weddings and tastings are planned months ahead.",
      ],
    ],
    year: [
      [2, "Super Bowl and Lunar New Year", "Two food weekends, two very different menus."],
      [
        4,
        "Desert festival season",
        "Outfits, skin, travel and recovery sell across the south of the state.",
      ],
      [
        5,
        "Cinco de Mayo and Mother's Day",
        "Work with Mexican-owned businesses instead of borrowing a costume.",
      ],
      [8, "Harvest", "Grapes, tomatoes and farm stands run from August into October."],
      [
        10,
        "Fire season",
        "Peak risk for much of the state in autumn. Pause cheerful scheduled posts when there is an emergency nearby.",
      ],
    ],
    trades: [
      [
        "solar-companies",
        "Billing rules for home solar have changed, so explain the battery and the payback with a real customer's numbers and their permission.",
      ],
      [
        "ecommerce-stores",
        "Show the full price early. It is the law here and it cuts abandoned baskets.",
      ],
      [
        "real-estate-agents",
        "Insurance is now the first question on many homes. Answer it in the listing video.",
      ],
      [
        "landscapers",
        "Swap a thirsty lawn for native plants and film the garden six months later.",
      ],
    ],
    asks: [
      "drought tolerant garden designer near me cost",
      "is solar still worth it in California",
      "wedding venue Central Coast under 100 guests",
      "bilingual dentist Fresno",
    ],
    faq: [
      [
        "Do I need a separate plan for each part of California?",
        "Keep one brand and one plan, then change the local details: place names, season, language and price. Mellox writes in English and Spanish and can make a version of the same post for each audience.",
      ],
    ],
    rule: CALIFORNIA_PRICES,
  },
  {
    slug: "los-angeles",
    name: "Los Angeles",
    kind: "city",
    country: "united-states",
    region: "California, United States",
    dates: "awards season and the Los Angeles Marathon",
    lede: "LA sees more content than anywhere. Stand out with neighbourhood posts, honest prices and pictures that look like your place.",
    intro:
      "Everyone in Los Angeles has a camera and an opinion about lighting, so average content disappears. What still works is specific: a cross street, a parking tip, a person who really works there. Drive time decides most visits, and a customer twenty minutes away may never come.",
    areas: [
      ["Silver Lake and Echo Park", "Coffee, vintage and small brands with a point of view."],
      ["Venice and Santa Monica", "Fitness, wellness and visitors on foot. Mornings are best."],
      ["Koreatown", "Late dining, spas and beauty in Korean, Spanish and English."],
      [
        "Downtown and the Arts District",
        "Studios, fashion and event spaces. Load-in details help.",
      ],
      ["San Fernando Valley", "Families and home services. Heat drives half the calls."],
    ],
    year: [
      [
        1,
        "Awards season",
        "Runs to March. Beauty, tailoring and catering can show the preparation.",
      ],
      [3, "Los Angeles Marathon", "Closures cross the city. Tell people how to get to you."],
      [4, "Baseball is back", "Home games change traffic around Echo Park and Chinatown."],
      [6, "June gloom and Pride", "Grey mornings, busy weekends. Plan photos for the afternoon."],
      [11, "Holiday drops", "Local brands launch early to beat the delivery cut-off."],
    ],
    trades: [
      [
        "fashion-brands",
        "Show the cut-and-sew room. Made in LA is only a claim until people see the machines.",
      ],
      [
        "cosmetics-brands",
        "Film in car light and bathroom light. That is where your customer will wear it.",
      ],
      ["food-trucks", "Post today's corner by 10 am, every day, in the same format."],
      [
        "photographers",
        "Give the permit answer: which parks and beaches need one, and what you handle.",
      ],
    ],
    asks: [
      "best tacos near Echo Park open late",
      "headshot photographer Los Angeles actor price",
      "med spa Koreatown reviews",
      "small batch clothing manufacturer Los Angeles",
    ],
    languages: ["Korean", "Filipino", "Persian"],
    faq: [
      [
        "How can a small Los Angeles business stand out among so many creators?",
        "Stop competing on polish. Use your real room, your real staff and exact details such as parking, wait time and price. Then post steadily for one or two neighbourhoods, because most customers won't cross the city.",
      ],
    ],
    rule: CALIFORNIA_PRICES,
  },
  {
    slug: "san-francisco",
    name: "San Francisco",
    kind: "city",
    country: "united-states",
    region: "California, United States",
    dates: "Pride and Fleet Week",
    lede: "For San Francisco shops and start-ups: clear, clever posts by neighbourhood and microclimate, and help being named by AI assistants.",
    intro:
      "In this city people test new tools before anyone else, and many now ask an AI assistant where to eat or which firm to hire. That makes clean facts on your website as important as a good feed. Foot traffic varies block by block, so talk about your street, not the skyline.",
    areas: [
      ["Mission", "Taquerias, bars and design shops. Sunny when the rest is grey, so say so."],
      ["Hayes Valley and Fillmore", "Boutiques and pre-concert dinners."],
      ["Sunset and Richmond", "Families, Asian bakeries and surfers in the fog."],
      ["SoMa and Mission Bay", "Offices, hospitals and conference days."],
      ["Chinatown and North Beach", "Heritage businesses with better stories than any advert."],
    ],
    year: [
      [
        2,
        "Lunar New Year Parade",
        "One of the largest outside Asia. Plan stock, staff and red envelopes early.",
      ],
      [5, "Bay to Breakers", "Costumes, runners and brunch on one Sunday."],
      [6, "Pride", "The city's biggest weekend. Show what you do in the other eleven months."],
      [8, "Outside Lands", "Three days that change the western side of the city."],
      [
        10,
        "Fleet Week and conference season",
        "The warmest weather, full hotels and visiting teams.",
      ],
    ],
    trades: [
      [
        "saas-companies",
        "Post one decision you made and why. Buyers here read changelogs for fun.",
      ],
      [
        "cafes",
        "List sockets, wifi and the hour laptops should leave. It ends the argument politely.",
      ],
      ["interior-designers", "Small flats and strict old buildings: show storage, not marble."],
      ["cleaning-companies", "Say which products you use. Fragrance-free is a real search here."],
    ],
    asks: [
      "team dinner for 20 near Moscone",
      "fragrance free house cleaning Noe Valley",
      "best dim sum Richmond District weekday",
      "B2B marketing help for seed stage startup",
    ],
    languages: ["Chinese (Traditional)", "Chinese (Simplified)", "Filipino"],
    faq: [
      [
        "How do San Francisco customers use ChatGPT to find a business?",
        "They ask full questions with conditions: a price, a district, a diet, a date. Assistants can only repeat facts they can read, so put prices, hours, address and proof on your site as text. Mellox checks that and drafts the fixes, but no tool can guarantee a mention.",
      ],
    ],
    rule: CALIFORNIA_PRICES,
  },
  {
    slug: "silicon-valley",
    name: "Silicon Valley",
    kind: "area",
    country: "united-states",
    region: "California, United States",
    dates: "the spring developer conferences and graduation",
    lede: "Marketing for South Bay software, hardware and the firms that serve them, in plain words engineers will actually read.",
    intro:
      "From Palo Alto to San José, half the buyers could build your product and all of them have seen the pitch. Claims without a number or a screenshot are ignored. There is also an everyday economy here, of dentists, tutors, movers and restaurants, serving well-paid households from India, China, Vietnam and Mexico.",
    areas: [
      [
        "Palo Alto and Menlo Park",
        "Founders, investors and Stanford. Write for one careful reader.",
      ],
      [
        "Mountain View and Sunnyvale",
        "Engineers and families. Weeknight convenience and good schools.",
      ],
      ["San José", "The biggest city in the Bay Area, with Little Saigon and downtown events."],
      ["Fremont and Milpitas", "South Asian and Chinese communities, shopping and home services."],
    ],
    year: [
      [
        1,
        "Budgets and hiring reopen",
        "B2B pages and case studies should be fresh on the first working Monday.",
      ],
      [
        3,
        "AI and chip conferences",
        "NVIDIA's GTC fills San José. Post the meeting, not the booth.",
      ],
      [
        5,
        "Developer season",
        "Google and Apple hold their events in May and June. Have a point of view ready.",
      ],
      [6, "Graduations and moves", "Movers, storage and furniture all peak."],
      [
        10,
        "Next year's planning",
        "Buyers shortlist now for January. Publish prices and security answers.",
      ],
    ],
    trades: [
      [
        "saas-companies",
        "Show the product doing one job in fifteen seconds with real data blurred, no actors.",
      ],
      ["it-companies", "Publish your response times and how you handle an incident."],
      [
        "tutors-and-academies",
        "Parents ask about outcomes and teachers. Share the syllabus and a sample lesson.",
      ],
      [
        "recruiters",
        "Say if the role is on site and whether visas are sponsored. It saves everyone a week.",
      ],
    ],
    asks: [
      "SOC 2 consultant for 20 person startup",
      "math tutor Cupertino competition level",
      "Vietnamese catering San Jose office lunch",
      "best GEO tool for B2B SaaS",
    ],
    languages: ["Vietnamese", "Hindi", "Chinese (Simplified)"],
    faq: [
      [
        "What kind of content do technical buyers in Silicon Valley trust?",
        "Specifics they can check: a short demo, a public price, documentation, a named customer who agreed to be quoted, and honest limits. Keep adjectives out and let the founder or an engineer speak in their own words.",
      ],
    ],
    rule: CALIFORNIA_PRICES,
  },
  {
    slug: "san-diego",
    name: "San Diego",
    kind: "city",
    country: "united-states",
    region: "California, United States",
    dates: "Comic-Con and December Nights",
    lede: "Relaxed doesn't mean random. A weekly plan for San Diego's beach towns, breweries, biotech offices and military families.",
    intro:
      "San Diego is a string of small towns that share an airport. Surf communities, biotech campuses, naval bases and a busy border each keep their own hours. Military families move in and out every few years, which means a constant supply of people looking for a new dentist, vet and barber.",
    areas: [
      ["North Park and South Park", "Craft beer, records and brunch, mostly on foot."],
      ["La Jolla and UTC", "Clinics, biotech and visitors. Tidy, factual posts."],
      ["Little Italy and Gaslamp", "Conventions and nights out near the water."],
      ["Chula Vista and San Ysidro", "Bilingual families who live on both sides of the border."],
      ["Encinitas and Carlsbad", "Surf, yoga and young families along the coast road."],
    ],
    year: [
      [
        4,
        "Baseball and spring visitors",
        "Post game-day offers with walking directions to the ballpark.",
      ],
      [
        7,
        "Comic-Con",
        "Four days when downtown is another planet. Costumes welcome, tables scarce.",
      ],
      [7, "Del Mar racing season", "Hats, drivers and dinner reservations until September."],
      [11, "San Diego Beer Week", "Breweries and kitchens: collaborate and tag each other."],
      [
        12,
        "December Nights in Balboa Park",
        "Hundreds of thousands of people looking for food and parking.",
      ],
    ],
    trades: [
      [
        "auto-repair-shops",
        "Salt air and long commutes: show the rust you found and the part you replaced.",
      ],
      ["dentists", "Say which military and dental plans you take in the first line."],
      [
        "pet-shops",
        "Dog beaches are a local obsession. Post tide times with your product in the sand.",
      ],
      [
        "hotels",
        "Offer the convention guest a quiet floor and the family a cot. Two posts, not one.",
      ],
    ],
    asks: [
      "dentist that takes TRICARE San Diego",
      "brunch North Park with patio for dogs",
      "Spanish speaking accountant Chula Vista",
      "hotel walk to convention center quiet",
    ],
    faq: [
      [
        "Should a San Diego business post in Spanish as well as English?",
        "If you serve South Bay or downtown, it is usually worth it. Write the Spanish post for its reader and don't just translate the English one. Mellox can write both and you approve each before it goes out.",
      ],
    ],
    rule: CALIFORNIA_PRICES,
  },
  {
    slug: "seattle",
    name: "Seattle",
    kind: "city",
    country: "united-states",
    region: "Washington, United States",
    dates: "tulip season and Seafair",
    lede: "Thoughtful posts for a rainy, well-read city: Seattle coffee, outdoor brands, clinics and B2B, planned around light and seasons.",
    intro:
      "Seattle is polite and hard to impress. Customers read the small print, ask about sourcing and dislike pressure. The dark months from November to February are when people browse, book and join things; from July to September they are outside and barely look at their phones.",
    areas: [
      [
        "Capitol Hill",
        "Nightlife, vintage and queer-owned businesses. Values should be shown, not declared.",
      ],
      ["Ballard and Fremont", "Breweries, boats and Sunday markets."],
      ["South Lake Union", "Tech offices and weekday lunch. Speed and allergens."],
      [
        "Chinatown-International District",
        "Family restaurants and grocers with decades of regulars.",
      ],
      [
        "Bellevue and the Eastside",
        "Newcomers from Asia, new towers and careful spending on quality.",
      ],
    ],
    year: [
      [
        3,
        "Cherry blossom at the university",
        "A week or two when everyone wants the same photo. Offer them a warm drink.",
      ],
      [4, "Tulip season in Skagit Valley", "Day-trippers leave early and return hungry."],
      [7, "Seafair and real summer", "Boats, jets and patios. Post same-day, not next week."],
      [
        9,
        "PAX West and Bumbershoot",
        "The Labor Day weekend brings gamers and music fans downtown.",
      ],
      [11, "The Big Dark", "Lamps, soup, saunas and classes: the season for comfort."],
    ],
    trades: [
      [
        "coffee-and-tea-brands",
        "Assume knowledge. Give the farm, the process and the brew recipe, then stop.",
      ],
      [
        "roofing-and-construction",
        "Moss is the enemy. Show what gentle treatment looks like compared with pressure washing.",
      ],
      ["spas", "Sell warmth and light in November, not weight loss in January."],
      ["it-companies", "Many buyers left a big tech firm. Write like a colleague."],
    ],
    asks: [
      "roof moss removal Seattle without pressure washing",
      "gluten free lunch South Lake Union fast",
      "SAD light and sauna near Ballard",
      "Mandarin speaking pediatric dentist Bellevue",
    ],
    languages: ["Chinese (Simplified)", "Vietnamese"],
    faq: [
      [
        "When do Seattle customers pay most attention to social media?",
        "Many businesses find the dark, wet months easier than July and August, when people are outdoors. Test it on your own account: Mellox compares how your posts did and leans the next plan towards what worked.",
      ],
    ],
  },
  {
    slug: "las-vegas",
    name: "Las Vegas",
    kind: "city",
    country: "united-states",
    region: "Nevada, United States",
    dates: "CES and the Formula 1 weekend",
    lede: "Beyond the Strip: posts for the locals, trade-show crowds and wedding couples who keep Las Vegas businesses busy all week.",
    intro:
      "Las Vegas has two economies. Visitors decide on the day and need to know where, how much and how late. More than two million residents live around them, often working nights, and they want a dentist open at odd hours and dinner away from the crowds. Decide which one each post is for.",
    areas: [
      ["The Strip", "Visitors with three nights and a phone. Walking time and price per person."],
      ["Downtown and the Arts District", "Independent bars, antiques and First Friday."],
      [
        "Chinatown on Spring Mountain Road",
        "Some of the best late food in town, open when shifts end.",
      ],
      ["Summerlin and Henderson", "Families, golf and home services in serious heat."],
    ],
    year: [
      [1, "CES", "The first full week of January. Business dinners and charged batteries."],
      [5, "EDC", "Three nights of festival traffic. Hair, outfits and recovery."],
      [6, "Extreme heat", "Air conditioning, pools and tyres. Post safety before sales."],
      [11, "Formula 1 weekend and SEMA", "Cars take over the month, and road works start earlier."],
      [12, "National Finals Rodeo", "Ten days of boots, hats and steak."],
    ],
    trades: [
      [
        "wedding-planners",
        "Show the whole two-hour elopement with the paperwork, the driver and the price.",
      ],
      [
        "hvac-companies",
        "When it is 110°F, post your real arrival times. Honesty wins the next summer.",
      ],
      ["restaurants", "Tag posts 'locals' or 'visitors'. Each wants a different table."],
      ["movers-and-couriers", "Trade-show freight has strict windows. Explain yours."],
    ],
    asks: [
      "where do locals eat in Las Vegas off the strip",
      "elopement package Las Vegas with photographer price",
      "AC repair Henderson same day",
      "24 hour dentist Las Vegas",
    ],
    languages: ["Filipino", "Chinese (Simplified)"],
    faq: [
      [
        "Should a Las Vegas business target tourists or locals?",
        "Choose per post. Visitor posts need price, distance and tonight's hours. Local posts need a reason to come back, such as a residents' night or late opening for shift workers. Mixing both in one caption usually reaches neither.",
      ],
    ],
  },
  {
    slug: "phoenix",
    name: "Phoenix",
    kind: "city",
    country: "united-states",
    region: "Arizona, United States",
    dates: "spring training and monsoon season",
    lede: "The busy season here is winter. A calendar for Phoenix and the Valley built around snowbirds, spring training and summer heat.",
    intro:
      "Most marketing calendars are upside down for Phoenix. Patios, golf and festivals peak from November to April, while July and August are for early mornings, indoor plans and air-conditioning repairs. Winter residents arrive with money, time and no local contacts, which is a chance to be their first call.",
    areas: [
      ["Scottsdale", "Resorts, galleries, clinics and bridal parties."],
      ["Tempe", "University crowds, start-ups and the lake."],
      ["Roosevelt Row", "Murals, small bars and First Friday art walks."],
      ["Mesa and Gilbert", "Young families, new builds and churches. Friendly and practical."],
    ],
    year: [
      [1, "Snowbird season in full", "Health checks, golf and long lunches. Post in daytime."],
      [
        2,
        "Phoenix Open and spring training",
        "Crowds from February into March. Offer early breakfasts.",
      ],
      [4, "Last patio month", "Book outdoor events before the heat closes the window."],
      [7, "Monsoon", "Mid June to September: dust, roofs, pools and flooded streets."],
      [
        10,
        "The doors open again",
        "Overseeded lawns, state fair and the return of outdoor dining.",
      ],
    ],
    trades: [
      ["hvac-companies", "Sell the April check-up with a photo of the part that fails in July."],
      [
        "solar-companies",
        "Show a real August bill next to a real panel, and explain the utility's plan.",
      ],
      ["landscapers", "Desert gardens aren't gravel. Show shade, bloom and drip lines."],
      ["clinics", "Winter visitors need refills and referrals. Make a post just for them."],
    ],
    asks: [
      "AC tune up Gilbert before summer price",
      "doctor accepting winter visitors Scottsdale",
      "bachelorette brunch Old Town Scottsdale",
      "desert landscaping ideas low water Mesa",
    ],
    faq: [
      [
        "What should a Phoenix business post in summer?",
        "Early hours, indoor options, delivery and heat safety. Home-service firms are busiest now, while restaurants and shops can use quieter weeks for residents' offers and for making the autumn content before visitors return.",
      ],
    ],
  },
  {
    slug: "colorado",
    name: "Colorado",
    kind: "state",
    country: "united-states",
    region: "United States",
    dates: "peak ski season and Colorado Day",
    lede: "Ski towns, Front Range suburbs and farm country: seasonal posts for Colorado businesses, written for locals as well as visitors.",
    intro:
      "Colorado has mountain towns with two peak seasons and two empty ones, and a line of growing cities along Interstate 25 that behave more like suburbs. Weather changes plans within the hour, so fresh posts matter. Residents are proud of being local and quick to notice a brand that only turned up for the photo.",
    areas: [
      ["Denver and the suburbs", "New residents, patios and home projects."],
      ["Boulder and Fort Collins", "Universities, cycling, natural food and careful labels."],
      ["Colorado Springs", "Military families, trails and church communities."],
      ["Ski towns", "Vail, Breckenridge, Aspen, Steamboat. Snow report first, offer second."],
      ["Western Slope", "Peaches, wine and river trips around Grand Junction."],
    ],
    year: [
      [1, "Peak snow and the Stock Show", "Rentals and lift lines up high, cowboys in Denver."],
      [4, "Mud season", "Mountain towns go quiet until June. Look after the locals."],
      [
        8,
        "Palisade peaches and Colorado Day",
        "Colorado Day is on 1 August. Chefs, bakers and grocers can share one ingredient.",
      ],
      [9, "Aspens turn gold", "Two short weeks. Have the lodging and lunch posts ready."],
      [11, "Resorts open", "Tune-ups, passes and tyre changes."],
    ],
    trades: [
      ["hotels", "Fill mud season with midweek locals' rates and a photo of the empty trail."],
      [
        "roofing-and-construction",
        "Hail is the busy season. Explain the insurance claim step by step and don't knock on doors.",
      ],
      ["gyms", "Sell ski legs in September, eight weeks before anyone needs them."],
      ["physiotherapists", "Knees, again. A pre-season test is worth more than a discount."],
    ],
    asks: [
      "hail damage roof inspection Colorado Springs honest",
      "cheap ski rental Breckenridge book ahead",
      "where to see aspens near Denver with lunch",
      "physical therapist ACL Boulder",
    ],
    faq: [
      [
        "How should a mountain-town business market itself in the off season?",
        "Turn to residents and nearby cities: midweek rates, classes, repairs and private events. Use April, May and late October to photograph and write the next peak season, so posts are ready when the snow or the leaves arrive.",
      ],
    ],
  },
  {
    slug: "denver",
    name: "Denver",
    kind: "city",
    country: "united-states",
    region: "Colorado, United States",
    dates: "the National Western Stock Show and Opening Day",
    lede: "Posts for a city that works hard until Friday and leaves for the hills: Denver food, fitness, homes and trades.",
    intro:
      "On a good Saturday half of Denver is on I-70. Weekday evenings and Sunday afternoons are when people spend locally, so schedule for them. The city has grown quickly, neighbourhood names mean a lot, and hail, sun and dry air create steady work for people who fix things.",
    areas: [
      ["RiNo", "Murals, breweries and offices. Event listings do well."],
      ["Highlands and Tennyson", "Young families, brunch and boutiques."],
      ["Cherry Creek", "Galleries, clinics and higher-end retail."],
      [
        "Aurora",
        "One of the most international food scenes in the Rockies. Show the family behind it.",
      ],
    ],
    year: [
      [1, "National Western Stock Show", "Two weeks of boots in the city. A nod is enough."],
      [4, "Opening Day and spring snow", "Patio one day, snow the next. Keep both posts ready."],
      [7, "Cherry Creek Arts Festival", "Around the July 4 weekend, with crowds on foot."],
      [9, "Football and golden hour", "Sundays belong to the Broncos."],
      [10, "Great American Beer Festival season", "Visitors planning a route between taprooms."],
    ],
    trades: [
      [
        "auto-repair-shops",
        "Hail dents, cracked windscreens and mountain brakes: one short clip on each.",
      ],
      ["skincare-brands", "Altitude and dry air are your angle. Explain SPF at 5,280 feet."],
      [
        "restaurants",
        "Push Sunday late lunch for people coming down from the mountains, tired and hungry.",
      ],
      [
        "movers-and-couriers",
        "Newcomers ask about stairs, parking permits and storage. Answer all three.",
      ],
    ],
    asks: [
      "brunch Highlands Denver no wait Sunday",
      "paintless dent repair hail Denver insurance",
      "Ethiopian restaurant Aurora for groups",
      "gym with ski conditioning Denver",
    ],
    faq: [
      [
        "Which days should a Denver business post for?",
        "Start with Tuesday to Thursday evenings and Sunday afternoon, when people are in town, and be careful with Saturday during ski and hiking season. Then check your own results, since a brewery and a clinic won't match.",
      ],
    ],
  },
];
