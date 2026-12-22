import type { Place } from "./types";

export const CANADA: Place[] = [
  {
    slug: "toronto",
    name: "Toronto",
    kind: "city",
    country: "canada",
    region: "Ontario, Canada",
    dates: "Winterlicious and TIFF",
    lede: "Nearly half the city was born abroad. Toronto posts that speak to real communities, from Leslieville brunch to Scarborough roti.",
    intro:
      "Around half of Toronto's residents were born outside Canada, so the calendar is fuller than the official one and the food is better than the skyline. People here compare carefully, read reviews and respond to modest confidence. Tax and tip push up the bill, so clear prices are noticed.",
    areas: [
      ["Queen West and Ossington", "Fashion, bars and galleries. Launches go here."],
      ["Leslieville and the Beaches", "Strollers, brunch and dogs."],
      ["Scarborough", "Tamil, Chinese, Caribbean and Filipino food worth the drive."],
      ["Financial District", "Hybrid offices: Tuesday to Thursday lunch and events."],
      [
        "Markham and Mississauga",
        "Large Chinese and South Asian communities with their own media.",
      ],
    ],
    year: [
      [1, "Winterlicious", "Set menus through the coldest weeks. Summerlicious follows in July."],
      [6, "Pride and patio season", "The city moves outside all at once."],
      [8, "Caribbean Carnival and the CNE", "Colour, costumes, then two weeks of fair food."],
      [9, "TIFF", "Film people for ten days. Good for hotels, hair and late tables."],
      [11, "Winter Village and early darkness", "Evening shopping by the Distillery's lights."],
    ],
    trades: [
      [
        "grocery-stores",
        "Post what came in for Lunar New Year, Diwali, Eid and Easter, with the aisle.",
      ],
      [
        "real-estate-agents",
        "Condo buyers ask about maintenance fees and the building's reserve. Show the numbers.",
      ],
      ["restaurants", "Say whether prices include service. It has become a real question."],
      ["accountants", "Newcomers' first tax return is a carousel people save and send home."],
    ],
    asks: [
      "first tax return newcomer Toronto accountant",
      "Tamil wedding hall Scarborough 400 guests",
      "condo Liberty Village low maintenance fees",
      "best patio Ossington no reservation",
    ],
    languages: ["Chinese (Simplified)", "Tamil", "Punjabi", "Filipino"],
    faq: [
      [
        "Which languages help a Toronto business most?",
        "It depends on the neighbourhood. Chinese in Markham, Tamil in Scarborough and Punjabi in Brampton and Mississauga are common examples. Start with the language your staff already use with customers, since someone has to answer the replies.",
      ],
    ],
  },
  {
    slug: "vancouver",
    name: "Vancouver",
    kind: "city",
    country: "canada",
    region: "British Columbia, Canada",
    dates: "Vaisakhi and the PNE",
    lede: "Rain, mountains and high expectations: calm, clear posts for Vancouver wellness, food, homes and outdoor brands.",
    intro:
      "Vancouver spends on health, food and getting outside, and hesitates over nearly everything else because housing takes so much. Show value and quality together. Sustainability claims are checked, so say exactly what you do. A sudden sunny day changes everyone's plans by noon.",
    areas: [
      ["Mount Pleasant and Main Street", "Breweries, vintage and design studios."],
      ["Kitsilano", "Yoga, beach and brunch with a stroller."],
      ["Richmond", "Outstanding Chinese food and bilingual shoppers."],
      ["Surrey", "Fast growing, young and strongly Punjabi."],
      ["North Vancouver", "Trail runners, families and weekend repairs."],
    ],
    year: [
      [
        1,
        "Dine Out Vancouver",
        "The festival brightens the wettest weeks. Photograph the set menu in December.",
      ],
      [2, "Lunar New Year", "Weeks of dinners and gifting, strongest in Richmond."],
      [
        4,
        "Cherry blossom and Vaisakhi",
        "Petals on every street, then one of the largest parades of its kind in Surrey.",
      ],
      [8, "The PNE", "Rides and mini doughnuts until Labour Day."],
      [11, "Ski and rain season", "Boots, gutters, saunas and soup."],
    ],
    trades: [
      ["spas", "Sauna and cold plunge are a social night here. Show the room and the rules."],
      ["skincare-brands", "Publish the full ingredients list as a picture people can zoom."],
      [
        "cleaning-companies",
        "Move-out standards for strata buildings: make the checklist and give it away.",
      ],
      ["roofing-and-construction", "Laneway houses raise a hundred questions. Answer one a week."],
    ],
    asks: [
      "sauna cold plunge Vancouver drop in",
      "best hot pot Richmond late night",
      "laneway house builder East Vancouver cost",
      "Punjabi speaking realtor Surrey",
    ],
    languages: ["Chinese (Traditional)", "Chinese (Simplified)", "Punjabi", "Korean"],
    faq: [
      [
        "How can a Vancouver brand talk about sustainability safely?",
        "Say one specific, provable thing, such as the material, the supplier or the repair policy, and avoid words like 'green' on their own. Canadian law expects environmental claims to be backed by evidence, so keep the proof on file.",
      ],
    ],
  },
  {
    slug: "montreal",
    name: "Montreal",
    kind: "city",
    country: "canada",
    region: "Quebec, Canada",
    dates: "the Grand Prix and the Jazz Festival",
    lede: "French first, festivals always. Posts for Montreal businesses written in natural French and English, neighbourhood by neighbourhood.",
    intro:
      "Montreal changes language in the middle of a sentence, but a business's commercial posts in Quebec are expected in French. Write the French as its own piece, with Quebec wording, not as a translation. The city also has a festival for almost every week between May and September and a stubborn love of winter.",
    areas: [
      ["Plateau and Mile End", "Bagels, music and small designers."],
      ["Old Montreal", "Visitors, weddings and hotels on cobbles."],
      ["Griffintown and Saint-Henri", "New condos, canal walks and good restaurants."],
      ["Villeray and Little Italy", "Families, the Jean-Talon market and terraces."],
    ],
    year: [
      [
        2,
        "Igloofest and Montréal en Lumière",
        "People go out in minus twenty. Sell warmth and pride.",
      ],
      [5, "Grand Prix weekend", "Now held in May. Crescent Street, noise and full terraces."],
      [
        6,
        "Saint-Jean-Baptiste and the Jazz Festival",
        "24 June is Quebec's national holiday; the music follows into July.",
      ],
      [7, "Moving Day", "Leases change on 1 July and half the city carries a fridge."],
      [9, "La rentrée", "Students, new routines and apple picking."],
    ],
    trades: [
      ["movers-and-couriers", "Open 1 July bookings in March and post how many slots remain."],
      ["restaurants", "Terrace news is front-page news. Announce the first evening outside."],
      ["fashion-brands", "Winter coats deserve lab tests and minus-twenty street videos."],
      ["web-agencies", "Show the French and English sites side by side, both properly written."],
    ],
    asks: [
      "déménageur 1er juillet Plateau prix",
      "terrasse chauffée Vieux-Montréal",
      "best brunch Mile End not touristy",
      "manteau d'hiver fait à Montréal",
    ],
    faq: [
      [
        "Can Mellox write in Quebec French?",
        "Mellox writes in French, and you can set rules for words your customers use, such as 'fin de semaine' or 'courriel'. Have a local reader approve the posts: nothing is published before you say yes.",
      ],
    ],
    rule: {
      text: "Quebec's Charter of the French Language expects commercial publications to be in French, and the language office treats business posts on social media as included. Another language can appear as well.",
      source: "Éducaloi",
      href: "https://educaloi.qc.ca/en/capsules/language-laws-and-doing-business-in-quebec/",
    },
  },
];
