import type { Place } from "./types";

export const EUROPE: Place[] = [
  {
    slug: "paris",
    name: "Paris",
    kind: "city",
    country: "france",
    region: "France",
    dates: "the winter soldes and Fashion Week",
    lede: "Written in real French, planned around soldes, la rentrée and August closures: social media for Paris shops, tables and studios.",
    intro:
      "Parisians forgive a small shop for almost anything except bad French and false charm. The arrondissement tells people who you are before you say a word. Visitors look for the postcard; residents want to know whether you are open on Monday and whether you take a booking for two.",
    areas: [
      [
        "Le Marais (3e and 4e)",
        "Fashion, galleries and Sunday opening, which is still worth announcing.",
      ],
      ["Canal Saint-Martin (10e)", "Coffee, natural wine and young brands."],
      ["Saint-Germain (6e)", "Bookshops, design and hotels. Restraint fits."],
      ["Belleville and Ménilmontant (20e)", "Artists, Asian and North African food, fair prices."],
      ["La Défense", "Weekday offices: lunches, gyms and B2B."],
    ],
    year: [
      [
        1,
        "Winter soldes",
        "Official sale dates are set by the State. A second period starts in late June.",
      ],
      [3, "Fashion Week", "Womenswear shows run into early March and return in autumn."],
      [6, "Fête de la Musique", "21 June. Put a musician by the door and post the time."],
      [8, "August closures", "Say when you close and when you're back. Being open is news."],
      [
        9,
        "La rentrée and Heritage Days",
        "New habits, new memberships and open doors at historic buildings.",
      ],
    ],
    trades: [
      [
        "bakeries",
        "Film the 7 am batch and name the flour. Announce the galette in the last days of December.",
      ],
      [
        "fashion-brands",
        "Explain the size chart and the workshop. It answers more doubts than a campaign.",
      ],
      ["hotels", "Room size in square metres, lift or no lift, and the nearest métro line."],
      ["florists", "1 May is lily of the valley, everywhere. Take orders in April."],
    ],
    asks: [
      "restaurant ouvert lundi soir Paris 10e",
      "hôtel calme Marais avec ascenseur",
      "créateur de bijoux Paris fait main",
      "gluten free bakery Paris near métro",
    ],
    faq: [
      [
        "Should a Paris business post in French or English?",
        "French first if residents are your customers. Add an English version for hotels, tours and shops in visitor areas. Keep them as two texts with their own tone; a caption that is half and half tends to please nobody.",
      ],
    ],
  },
  {
    slug: "berlin",
    name: "Berlin",
    kind: "city",
    country: "germany",
    region: "Germany",
    dates: "the Berlinale and the Berlin Marathon",
    lede: "Plain words, clear facts, a bit of nerve: social posts for Berlin start-ups, cafés, studios and trades, in German or English.",
    intro:
      "Berlin distrusts advertising and loves information. Opening hours, ingredients, prices and whether you take cards do more than any slogan. Each Kiez has its own mood, many customers speak English, Turkish or Arabic at home, and shops stay closed on most Sundays, so Friday and Saturday posts count.",
    areas: [
      ["Kreuzberg and Neukölln", "Food, nightlife and Turkish and Arab family businesses."],
      ["Prenzlauer Berg", "Parents, organic groceries and good coffee."],
      ["Mitte", "Galleries, agencies and visitors."],
      ["Charlottenburg", "Older money, theatre and proper restaurants."],
    ],
    year: [
      [2, "Berlinale", "Film guests and late dinners in the coldest month."],
      [
        0,
        "Karneval der Kulturen",
        "The Whitsun weekend, in May or June, fills Kreuzberg's streets.",
      ],
      [7, "CSD and lake summer", "Everyone is outdoors. Post in the morning or not at all."],
      [9, "Berlin Marathon and IFA", "Runners and tech buyers in one month."],
      [12, "Christmas markets", "Dozens of them, each with a different crowd."],
    ],
    trades: [
      [
        "saas-companies",
        "Privacy is the first objection. Say where data is stored before you show a feature.",
      ],
      ["cafes", "Post 'card accepted' or 'cash only'. Berliners will thank you."],
      ["movers-and-couriers", "Flats are scarce and stairs are steep. Quote by floor."],
      [
        "driving-schools",
        "Say which languages the theory lessons come in and how long the wait is.",
      ],
    ],
    asks: [
      "Frühstück Prenzlauer Berg mit Kindern",
      "Umzug Berlin 4. Stock ohne Aufzug Preis",
      "English speaking dentist Berlin Mitte",
      "vegan catering Berlin office",
    ],
    languages: ["English", "Turkish", "Arabic"],
    faq: [
      [
        "Can a Berlin business post only in English?",
        "Some bars, studios and start-ups do, and it works for their crowd. If you serve families, older customers or the public sector, write in German. Many brands post German in the caption and keep the picture free of words.",
      ],
    ],
  },
  {
    slug: "munich",
    name: "Munich",
    kind: "city",
    country: "germany",
    region: "Bavaria, Germany",
    dates: "Fasching and Oktoberfest",
    lede: "Quality, tradition and trade fairs: well-made German posts for Munich firms, from the Oktoberfest weeks to the ski months.",
    intro:
      "Munich pays for quality and expects you to explain it. Family firms, insurers, car makers and a strong tech scene sit next to beer gardens that haven't changed in a century. The mountains are an hour away, so good weather empties the city, and tradition is worn with pride, not as a costume.",
    areas: [
      ["Schwabing and Maxvorstadt", "Students, museums and cafés."],
      ["Glockenbachviertel", "Bars, boutiques and a lively queer scene."],
      ["Haidhausen", "Village feel, families and good food."],
      ["Messestadt Riem", "Trade-fair days fill hotels and taxis across the city."],
    ],
    year: [
      [2, "Fasching", "Costumes, doughnuts and a week off for many schools."],
      [5, "Beer garden season", "Post the first sunny evening the same day."],
      [7, "Opera festival and Tollwood", "Two very different evenings out."],
      [
        9,
        "Oktoberfest",
        "Mid September to early October. Locals want to know how to avoid it, too.",
      ],
      [12, "Christmas markets and first snow", "Gifts, mulled wine and ski service."],
    ],
    trades: [
      ["fashion-brands", "Show how Tracht is made and how it should fit. Never a party costume."],
      [
        "hotels",
        "Fair calendars set demand. Post free rooms by date, with the U-Bahn time to the fair.",
      ],
      ["physiotherapists", "Skiers in January, hikers in June. Film the warm-up."],
      [
        "it-companies",
        "Mittelstand buyers want references, a contact and an answer to data protection.",
      ],
    ],
    asks: [
      "Dirndl kaufen München hochwertig Beratung",
      "Hotel nahe Messe München frei September",
      "Skiservice München über Nacht",
      "Biergarten München mit Spielplatz",
    ],
    languages: ["English"],
    faq: [
      [
        "What should a Munich business post during Oktoberfest?",
        "Practical things: hours, reservations, transport and quiet alternatives. If you aren't part of it, don't pretend to be. A calm 'we're open and there's a table' post can do very well in those two weeks.",
      ],
    ],
  },
  {
    slug: "milan",
    name: "Milan",
    kind: "city",
    country: "italy",
    region: "Lombardy, Italy",
    dates: "Fashion Week and the Salone del Mobile",
    lede: "Design Week, fashion and a serious aperitivo: Italian posts with taste for Milan showrooms, restaurants and studios.",
    intro:
      "Milan works. It is quicker and more businesslike than the rest of Italy, and it judges a brand by its details: the paper, the light, the shoes. Twice-yearly fashion weeks and Design Week in April bring international buyers, and in August the city closes its shutters.",
    areas: [
      ["Brera", "Galleries, showrooms and quiet luxury."],
      ["Navigli", "Aperitivo by the canal, vintage and young crowds."],
      ["Porta Nuova and Isola", "Towers, offices and design-minded restaurants."],
      ["NoLo and Lambrate", "Studios, street food and new names."],
    ],
    year: [
      [1, "Saldi", "Winter sales start in early January, summer ones in July."],
      [2, "Fashion Week", "Back in September. Everyone nearby gets busier."],
      [
        4,
        "Salone del Mobile and Design Week",
        "The biggest week of the year. Prepare from January.",
      ],
      [8, "The city empties", "Post your closing dates and one place that is still open."],
      [12, "Sant'Ambrogio", "7 December: opera season opens and Christmas shopping begins."],
    ],
    trades: [
      [
        "furniture-and-home-decor",
        "Name the designer, the wood and the delivery time. Buyers photograph the label.",
      ],
      [
        "interior-designers",
        "Show a 60 square metre flat solved well. That is what most people live in.",
      ],
      [
        "restaurants",
        "Say when the kitchen opens. Visitors arrive at seven, Milanese at half past eight.",
      ],
      ["marketing-agencies", "Client reports in Italian and English save a meeting."],
    ],
    asks: [
      "aperitivo Navigli tranquillo non turistico",
      "ristrutturare bagno Milano costo 2 settimane",
      "showroom rental Brera Design Week",
      "sarta su misura Milano centro",
    ],
    languages: ["English"],
    faq: [
      [
        "When should a Milan business prepare for Design Week?",
        "Plan in January, book photographers in February and tease in March. During the week in April, post short daily updates with the address and hours. Afterwards, publish the finished project, because buyers go home and decide later.",
      ],
    ],
  },
  {
    slug: "rome",
    name: "Rome",
    kind: "city",
    country: "italy",
    region: "Lazio, Italy",
    dates: "Easter and Ferragosto",
    lede: "Rome's visitors come and go; the quarter stays. Posts that serve both, in Italian and English, without a single gladiator.",
    intro:
      "Millions come to see Rome and most eat within sight of a monument. The good businesses are often two streets away and need to say so clearly. Romans themselves are loyal to their quarter, love a joke and will argue about carbonara for days, which is free reach for anyone brave enough.",
    areas: [
      ["Trastevere", "Evenings and visitors. Show the side street, not the crowd."],
      ["Testaccio", "The market and Roman cooking for people who know."],
      ["Monti", "Workshops, vintage and small hotels."],
      ["Prati", "Offices, families and shopping close to the Vatican."],
      ["EUR and Ostiense", "Business district, university and street art."],
    ],
    year: [
      [
        4,
        "Easter and the city's birthday",
        "Rome celebrates its founding on 21 April. Bookings peak around Easter.",
      ],
      [5, "Tennis at the Foro Italico", "Two weeks of sun, linen and late dinners."],
      [6, "Republic Day and outdoor cinema", "2 June, then evenings by the river."],
      [8, "Ferragosto", "15 August. Tell people if you stay open."],
      [
        12,
        "Immaculate Conception to Epiphany",
        "The Christmas season runs from the 8th until 6 January.",
      ],
    ],
    trades: [
      [
        "travel-agencies",
        "Say the group size, the walking distance and whether tickets are included.",
      ],
      ["restaurants", "Post one classic, how you make it and why. Then read the comments."],
      ["jewellers", "Goldsmiths' benches in Monti are the story. Film the hands."],
      [
        "ice-cream-shops",
        "Explain how to spot the real thing: colour, height, a short list of flavours.",
      ],
    ],
    asks: [
      "dove mangiano i romani a Testaccio",
      "small group Vatican tour early entry",
      "hotel Monti quiet courtyard",
      "gelato artigianale vicino Pantheon buono",
    ],
    languages: ["English", "Spanish"],
    faq: [
      [
        "How can a restaurant in Rome attract Romans as well as visitors?",
        "Post in Italian on weekdays with the dish of the day and its price, and in English before the weekend with directions and opening times. Reply to both. A room with locals in it is the best advert for everyone else.",
      ],
    ],
  },
  {
    slug: "barcelona",
    name: "Barcelona",
    kind: "city",
    country: "spain",
    region: "Catalonia, Spain",
    dates: "Sant Jordi and La Mercè",
    lede: "Beach city, trade-fair city, home to people with opinions: posts for Barcelona brands that respect the neighbourhood.",
    intro:
      "Barcelona has mixed feelings about tourism, and customers notice whose side a business is on. Being a good neighbour is a marketing decision here. Many residents speak Catalan first, everyone speaks Spanish, and trade fairs bring an English-speaking crowd with company cards.",
    areas: [
      ["Eixample", "Clinics, design shops and long lunches."],
      ["Gràcia", "Squares, small shops and a village attitude."],
      ["El Born and the Gothic Quarter", "Craft, bars and visitors on foot."],
      ["Poblenou and 22@", "Start-ups, studios and the beach after work."],
    ],
    year: [
      [
        1,
        "Three Kings",
        "Gifts arrive on the night of 5 January, so the season is longer than Christmas.",
      ],
      [
        3,
        "Mobile World Congress",
        "Late February or early March. Hotels, taxis and dinners at full stretch.",
      ],
      [
        4,
        "Sant Jordi",
        "23 April: books and roses on every pavement. The city's loveliest shopping day.",
      ],
      [6, "Sant Joan and festival season", "Bonfires on the 23rd, concerts all month."],
      [9, "La Mercè", "The city's own festival around 24 September."],
    ],
    trades: [
      [
        "florists",
        "Sant Jordi is your Valentine's Day. Take rose orders from the first of the month.",
      ],
      ["real-estate-agents", "Explain rental rules, deposits and what the photos don't show."],
      ["photographers", "Fair stands and team portraits in one morning: sell it as a package."],
      ["restaurants", "Post the weekday menú del día by eleven, with the price."],
    ],
    asks: [
      "menú del día Eixample bueno y barato",
      "roses Sant Jordi encàrrec empresa",
      "team dinner Barcelona near Fira 30 people",
      "fisioterapeuta Gràcia horario tarde",
    ],
    languages: ["English"],
    faq: [
      [
        "Does Mellox write in Catalan?",
        "Not yet. It writes in Spanish and English, among other languages. If Catalan matters to your customers, write or check that version with a Catalan speaker and use Mellox for the plan, the pictures and the schedule.",
      ],
    ],
  },
  {
    slug: "amsterdam",
    name: "Amsterdam",
    kind: "city",
    country: "netherlands",
    region: "Netherlands",
    dates: "King's Day and the Light Festival",
    lede: "Direct, dry and on a bicycle: short Dutch and English posts for Amsterdam shops, scale-ups and hospitality.",
    intro:
      "Be direct in Amsterdam. Say the price, say the catch, and leave out the superlatives. A large international workforce means English works in many places, but Dutch still signals that you intend to stay. Most people arrive by bike, so rain, bridges and parking for two wheels are proper marketing topics.",
    areas: [
      ["De Pijp", "Market stalls, brunch and young households."],
      ["Jordaan and the Nine Streets", "Small shops with careful windows."],
      ["Noord", "Studios, festivals and big spaces across the ferry."],
      ["Zuidas", "Law, finance and weekday lunches."],
      ["Oost", "Families, parks and Surinamese and Moroccan food."],
    ],
    year: [
      [4, "King's Day and tulips", "27 April. The whole city sells something on the pavement."],
      [7, "Pride and canal summer", "Late July into August. Boats, terraces and visitors."],
      [10, "Amsterdam Dance Event", "Five days when the music business moves in."],
      [11, "Sinterklaas season", "Gifts by 5 December, so your deadline comes before Christmas."],
      [12, "Light Festival", "Evening boat trips and warm drinks into January."],
    ],
    trades: [
      [
        "ecommerce-stores",
        "Offer iDEAL and say the delivery day. Dutch shoppers leave without both.",
      ],
      [
        "saas-companies",
        "Compare yourself honestly with a rival. Directness is a sales technique here.",
      ],
      ["cafes", "Say your laptop rule and your oat milk price. Nobody will be offended."],
      ["interior-designers", "Steep stairs and narrow houses: show the hoist and the solution."],
    ],
    asks: [
      "lunch Zuidas snel en gezond",
      "best brunch De Pijp not too touristy",
      "English speaking accountant Amsterdam freelancer",
      "sinterklaascadeau origineel Amsterdam winkel",
    ],
    languages: ["English"],
    faq: [
      [
        "Should an Amsterdam business post in Dutch or English?",
        "English is fine for tech, hospitality and international staff. Dutch works better for families, health, home services and anything with a contract. If you do both, alternate posts and avoid repeating the same caption twice.",
      ],
    ],
  },
];
