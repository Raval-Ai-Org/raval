import type { Place } from "./types";

export const ASIA: Place[] = [
  {
    slug: "tokyo",
    name: "Tokyo",
    kind: "city",
    country: "japan",
    region: "Japan",
    dates: "New Year and cherry blossom season",
    lede: "For Japanese brands and Tokyo shops: careful wording, exact details and seasonal posts, checked by you before anything is sent.",
    intro:
      "Tokyo customers expect precision. The nearest station exit, the number of minutes on foot, the last order time and the tax-included price are part of good service, not small print. Seasons drive taste: a limited flavour or a spring colour is a reason to post. Mistakes in politeness are remembered.",
    areas: [
      ["Shibuya and Harajuku", "Youth fashion, launches and fast trends."],
      ["Ginza", "Department stores, beauty and formal gifts."],
      ["Shimokitazawa and Koenji", "Vintage, live houses and small cafés."],
      ["Marunouchi and Shinagawa", "Offices and B2B. Weekday lunch is short."],
      ["Asakusa and Ueno", "Craft, food and visitors from abroad."],
    ],
    year: [
      [1, "New Year and lucky bags", "Fukubukuro, shrine visits and polite greetings."],
      [3, "White Day and cherry blossom", "Return gifts on 14 March, then hanami into April."],
      [4, "New school and work year", "Suits, flats, clinics and habits all start now."],
      [7, "Summer gifts and fireworks", "Ochugen, yukata and riverside evenings."],
      [12, "Year-end parties and winter lights", "Bonenkai bookings open in October."],
    ],
    trades: [
      [
        "skincare-brands",
        "Explain texture, order of use and season. Avoid medical effects: the law limits what cosmetics may claim.",
      ],
      ["cafes", "One seasonal item, its dates and how many are made each day."],
      ["fashion-brands", "Give measurements, model height and fabric weight in every post."],
      [
        "travel-agencies",
        "Visitors ask about luggage, cash and trains. Answer with a map and times.",
      ],
    ],
    asks: [
      "渋谷 カフェ 電源 静か",
      "銀座 ランチ 個室 接待",
      "敏感肌 化粧水 おすすめ 日本製",
      "Tokyo vintage shop Shimokitazawa English ok",
    ],
    languages: ["English", "Chinese (Traditional)", "Korean"],
    faq: [
      [
        "Can Mellox help a Japanese brand sell abroad?",
        "Yes. The same idea can be written in Japanese for home and in English, Chinese or Korean for customers abroad, each as its own text. A native reader should check honorifics and product claims, and every post waits for your approval.",
      ],
    ],
  },
  {
    slug: "osaka",
    name: "Osaka",
    kind: "city",
    country: "japan",
    region: "Japan",
    dates: "the Tenjin Matsuri and the Midosuji lights",
    lede: "Friendlier, funnier, hungrier: posts for Osaka restaurants, shops and makers who like to talk with their customers.",
    intro:
      "Osaka is a merchants' city. People enjoy conversation, ask about the price and appreciate good value more than prestige. A little humour that would feel odd in Tokyo works here. Food is the shared subject, and the city's workshops, from knives to machinery, have stories worth exporting.",
    areas: [
      ["Namba and Dotonbori", "Street food and visitors. Bright, quick, honest about queues."],
      ["Umeda", "Department stores, offices and station malls."],
      ["Nakazakicho and Horie", "Small cafés, vintage and design."],
      ["Sakai and Higashiosaka", "Knives, bicycles and precision factories. B2B with real craft."],
    ],
    year: [
      [1, "Toka Ebisu", "9 to 11 January, when merchants pray for good business. Your day, truly."],
      [4, "Late cherry blossom", "The Mint's trees open to the public for about a week."],
      [7, "Tenjin Matsuri", "24 and 25 July. Boats, fireworks and yukata."],
      [9, "Autumn festivals", "Danjiri carts in the south and the return of appetite."],
      [11, "Midosuji lights", "Evening shopping along the avenue."],
    ],
    trades: [
      [
        "restaurants",
        "Show the price in the first second. In Osaka it is a compliment to your value.",
      ],
      ["ecommerce-stores", "Sell the maker with the knife: name, town, years at the wheel."],
      ["hotels", "Family rooms, luggage storage and minutes to Namba in one picture."],
      ["salons-and-barbers", "Let the stylist chat in the video. Personality books the seat."],
    ],
    asks: [
      "難波 居酒屋 安い 美味しい 団体",
      "Sakai knife shop engraving English",
      "梅田 美容室 メンズ 予約 当日",
      "Osaka hotel family room near Namba",
    ],
    languages: ["English", "Korean", "Chinese (Traditional)"],
    faq: [
      [
        "Should an Osaka brand write in Kansai dialect?",
        "A touch of it suits restaurants, shops and hiring posts if your team really speaks that way. Keep standard Japanese for prices, terms, apologies and B2B. Set that as a rule in your brand voice so every post follows it.",
      ],
    ],
  },
  {
    slug: "seoul",
    name: "Seoul",
    kind: "city",
    country: "south-korea",
    region: "South Korea",
    dates: "Chuseok and Pepero Day",
    lede: "For South Korean brands at home and abroad: fast, visual Korean posts, plus English and Japanese versions for fans overseas.",
    intro:
      "A trend in Seoul can be born, copied and finished within a month. Customers discover on Instagram and YouTube, check blog reviews on Naver, then visit for the space as much as the product. K-beauty, fashion and food brands also have readers abroad, who need a separate voice and not a translated caption.",
    areas: [
      ["Seongsu", "Pop-ups, shoes and flagship cafés. Show the space and the closing date."],
      ["Hongdae and Yeonnam", "Students, music and small brands."],
      ["Gangnam and Apgujeong", "Clinics, beauty and premium retail."],
      ["Myeongdong", "Visitors, cosmetics and tax refunds."],
      ["Euljiro", "Print shops, late bars and old signs. The place for character."],
    ],
    year: [
      [0, "Seollal and Chuseok", "Gift sets go on sale weeks ahead. Post delivery cut-off dates."],
      [2, "Graduations and Fashion Week", "Bouquets, photos and new-season previews."],
      [4, "Cherry blossom and MT season", "Yeouido crowds and student trips."],
      [5, "Family month", "Children's Day, Parents' Day and Teachers' Day within two weeks."],
      [
        11,
        "Pepero Day and the CSAT",
        "Sweet gifts on the 11th, then discounts for students who sat the exam.",
      ],
    ],
    trades: [
      [
        "skincare-brands",
        "Show texture and layering order in ten seconds, then write the English version for the routine-lovers abroad.",
      ],
      ["cafes", "The dessert, the seat, the light and the last order. In that order."],
      ["fashion-brands", "Post pop-up queues and remaining sizes in Stories, daily."],
      ["clinics", "Medical ads are reviewed in Korea. Explain care and recovery, not miracles."],
    ],
    asks: [
      "성수 팝업 이번 주말 예약",
      "연남동 조용한 카페 콘센트",
      "K-beauty brand for sensitive skin ships to US",
      "강남 필라테스 1:1 가격",
    ],
    languages: ["English", "Japanese", "Chinese (Simplified)"],
    faq: [
      [
        "How can a South Korean brand grow overseas with social media?",
        "Choose one market first. Rewrite the story for it, show sizes, ingredients and shipping in local terms, and keep a separate posting plan. Mellox writes in Korean, English, Japanese and Chinese and lets you approve each version.",
      ],
    ],
  },
  {
    slug: "busan",
    name: "Busan",
    kind: "city",
    country: "south-korea",
    region: "South Korea",
    dates: "the Sand Festival and the film festival",
    lede: "Sea, cinema and straight talk: Korean posts for Busan hotels, seafood, cafés and exporters by the harbour.",
    intro:
      "Busan is Korea's second city and doesn't want to be Seoul. The sea is in every plan, the accent is warm and blunt, and visitors arrive from Seoul by train for the weekend. Alongside tourism there is a serious port economy of shipping, seafood and machinery firms that rarely show themselves online.",
    areas: [
      ["Haeundae and Centum City", "Beach hotels, cinema and conferences."],
      ["Gwangalli", "Bridge views, bars and drone shows."],
      ["Seomyeon and Jeonpo", "Clinics, shopping and café streets."],
      ["Yeongdo and Nampo", "Shipyards, markets and old harbour cafés."],
    ],
    year: [
      [4, "Cherry blossom on the coast", "Earlier than Seoul. Invite people down."],
      [6, "Sand Festival and first swims", "Beaches open and rooms begin to fill."],
      [8, "Peak summer", "Everyone is here. Post queues, parking and what is left."],
      [
        9,
        "Film festival season",
        "Busan's international film festival brings guests in early autumn.",
      ],
      [11, "Fireworks and G-Star", "A night over the bridge, then gamers for four days."],
    ],
    trades: [
      ["hotels", "Show the true view from each room type. It is the only question."],
      ["restaurants", "Dwaeji-gukbap at breakfast, raw fish at sunset. Price per person, please."],
      ["it-companies", "Port and logistics clients want case numbers and a visit, not slogans."],
      [
        "photographers",
        "Sunrise at the coast for couples: give the bus, the time and the plan for rain.",
      ],
    ],
    asks: [
      "해운대 오션뷰 숙소 가족 4인",
      "전포 카페 디저트 주차 가능",
      "Busan snap photographer sunrise price",
      "광안리 회 2인 가격",
    ],
    languages: ["English", "Japanese"],
    faq: [
      [
        "How can a Busan business reach weekend visitors from Seoul?",
        "Post on Wednesday and Thursday with train times, a simple half-day route and what can be booked now. Show the sea first and the product second. Save Sunday for posts to residents, who will be there on Monday too.",
      ],
    ],
  },
  {
    slug: "taipei",
    name: "Taipei",
    kind: "city",
    country: "taiwan",
    region: "Taiwan",
    dates: "Lunar New Year and the Moon Festival",
    lede: "Traditional Chinese posts with a local ear, for Taipei cafés, design shops, clinics and hardware makers selling to the world.",
    intro:
      "Taipei is kind, practical and quick to share a good find. Facebook groups, Instagram and Threads all matter, and a store's replies are read as closely as its posts. Local wording is important: customers notice at once when a text was converted from Simplified Chinese.",
    areas: [
      ["Da'an and Yongkang Street", "Food, tea and independent design."],
      ["Xinyi", "Department stores, offices and New Year's crowds."],
      ["Zhongshan and Chifeng Street", "Vintage, coffee and small fashion labels."],
      ["Neihu and Nangang", "Tech companies and exhibitions. B2B in two languages."],
    ],
    year: [
      [0, "Lunar New Year", "Year-end dinners first, then gifts, then a very quiet week."],
      [3, "Women's Day and spring sales", "The first big online promotion after the holidays."],
      [6, "Computex", "Hardware buyers in town. Prepare English sheets and booth times."],
      [9, "Moon festival season", "Barbecue, pomelo and mooncake boxes. Orders open in August."],
      [11, "Double 11", "Online sales with real stock and honest original prices."],
    ],
    trades: [
      [
        "coffee-and-tea-brands",
        "Name the mountain, the harvest and the roast. Tea drinkers will test you.",
      ],
      ["bakeries", "Mooncakes and pineapple cakes are gifts: show the box opened and closed."],
      [
        "ecommerce-stores",
        "Say if you deliver to convenience stores. Many shoppers choose that first.",
      ],
      [
        "it-companies",
        "One spec table in English and one real use in Chinese beats a glossy film.",
      ],
    ],
    asks: [
      "台北 不限時 咖啡廳 插座 大安",
      "中秋禮盒 推薦 公司送禮",
      "Computex booth design company Taipei",
      "信義區 牙醫 週日看診",
    ],
    languages: ["English", "Japanese"],
    faq: [
      [
        "Can I reuse content from mainland China in Taipei?",
        "Better not. Vocabulary, humour, platforms and prices differ, and a converted text looks careless. Start again in Traditional Chinese with local words. Mellox treats Traditional and Simplified Chinese as separate languages.",
      ],
    ],
  },
  {
    slug: "singapore",
    name: "Singapore",
    kind: "city",
    country: "singapore",
    region: "Singapore",
    dates: "National Day and Deepavali",
    lede: "Four languages, one island, very informed customers: Singapore posts with prices, proof and the right festival greetings.",
    intro:
      "Singaporeans compare. Before they buy they will check the review, the promo code and what the queue looks like. Chinese, Malay, Indian and Eurasian traditions share the calendar, so a respectful greeting is expected all year. Many regional head offices are here, which makes it a strong base for B2B too.",
    areas: [
      ["Orchard", "Flagships, beauty and the Christmas lights."],
      ["Tiong Bahru and Joo Chiat", "Bakeries, shophouses and design."],
      ["Raffles Place and Tanjong Pagar", "Weekday lunches, gyms and professional services."],
      ["Tampines and Jurong", "Families in the heartlands. Convenience and value."],
      ["Little India and Kampong Glam", "Textiles, food and festival shopping."],
    ],
    year: [
      [0, "Lunar New Year", "Reunion dinners and hampers. Booking opens in the previous December."],
      [
        0,
        "Hari Raya Puasa and Deepavali",
        "Bazaars, outfits and lights. Different greetings, different tones.",
      ],
      [8, "National Day", "9 August. Red, white and a bit of Singlish, if it is yours."],
      [
        10,
        "Grand Prix season",
        "The night race falls in September or October. Roads, prices and crowds.",
      ],
      [11, "11.11 and Christmas on Orchard", "Deals first, gifts second."],
    ],
    trades: [
      [
        "tutors-and-academies",
        "Exams shape family life. Show teaching method and class size, not only grades.",
      ],
      [
        "dentists",
        "Say which subsidies and insurance you accept. It is the first message you get anyway.",
      ],
      ["restaurants", "Write the price with service charge and GST. People do the sum."],
      ["accountants", "Explain a filing date in one card and get saved by every new founder."],
    ],
    asks: [
      "dentist Tampines CHAS weekend",
      "corporate secretary for new company Singapore price",
      "CNY reunion dinner set for 6 halal",
      "PSLE maths tuition small group Bishan",
    ],
    faq: [
      [
        "Should Singapore brands use Singlish?",
        "Only if it sounds like you and the subject is light. It can be charming in food, retail and hiring posts, and wrong in health, finance or complaints. Set the rule in your brand voice so every post stays consistent.",
      ],
    ],
  },
  {
    slug: "lahore",
    name: "Lahore",
    kind: "city",
    country: "pakistan",
    region: "Punjab, Pakistan",
    dates: "Basant and wedding season",
    lede: "Mellox's home city: Urdu, Roman Urdu and English posts for Lahore food, lawn, weddings and clinics, planned around Eid and winter.",
    intro:
      "Mellox is made in Lahore, so this one is close to home. The city judges by taste and hospitality: food has to look generous, clothes have to show the fabric, and nobody trusts a price written as 'DM for details'. Most customers message on WhatsApp, and Roman Urdu is how many of them type.",
    areas: [
      ["Gulberg and MM Alam Road", "Restaurants, salons and flagship stores."],
      ["DHA", "Clinics, schools, cafés and home projects."],
      ["Johar Town and Model Town", "Families, tutors and weekend dining."],
      ["Walled City and Anarkali", "Heritage food, fabric and bridal work."],
    ],
    year: [
      [
        0,
        "Basant",
        "Kite season is back on dates the Punjab government sets each year. Rooftops, yellow and safety.",
      ],
      [
        0,
        "Ramadan and both Eids",
        "Iftar deals, then clothes, mehndi and meat. Order-by dates are essential.",
      ],
      [
        3,
        "Lawn season",
        "Unstitched collections launch from late winter. Show the full suit, all three pieces.",
      ],
      [
        8,
        "Independence Day",
        "14 August. Everyone posts green, so tell a real story about your team.",
      ],
      [
        12,
        "Wedding season",
        "November to February. Halls, bridals, photographers and caterers at their peak.",
      ],
    ],
    trades: [
      [
        "banquet-halls",
        "Show the hall full and empty, with per-head rates and what the menu includes.",
      ],
      [
        "fashion-brands",
        "Write fabric, pieces and stitching time in the caption. It halves your DMs.",
      ],
      ["restaurants", "Film the tawa and the steam, then the bill for four people."],
      [
        "tutors-and-academies",
        "Results posts need the student's permission. Add timings and fees.",
      ],
    ],
    asks: [
      "Lahore marriage hall 300 guests per head rate",
      "best nihari Lahore subah ke time",
      "bridal makeup Gulberg price with trial",
      "DHA Phase 5 dentist evening timing",
    ],
    faq: [
      [
        "Should a Lahore brand write in Urdu, Roman Urdu or English?",
        "Roman Urdu suits everyday captions and replies, Urdu script gives weight to heritage, religion and family, and English fits clinics, tech and export. Mellox writes in all three, so choose by audience and not by habit.",
      ],
    ],
  },
  {
    slug: "karachi",
    name: "Karachi",
    kind: "city",
    country: "pakistan",
    region: "Sindh, Pakistan",
    dates: "mango season and wedding season",
    lede: "Fast replies, clear rates and late-night food: posts for Karachi's traders, online stores, clinics and kitchens.",
    intro:
      "Karachi is a trading city, and its customers bargain, compare and buy at speed. Distances and traffic make delivery areas and timings part of every offer. People from every corner of Pakistan live here, so one brand can speak to Urdu, Sindhi, Pashto, Punjabi and Gujarati-speaking homes in a single street.",
    areas: [
      ["Clifton and DHA", "Cafés, fashion, clinics and sea-view evenings."],
      ["Tariq Road and Bahadurabad", "Clothes, shoes, sweets and family shopping."],
      ["Saddar", "Electronics, trade and history."],
      ["Gulshan and North Nazimabad", "Schools, food streets and large households."],
      ["SITE and Korangi", "Factories and exporters who need a professional face online."],
    ],
    year: [
      [1, "Food festival weather", "The coolest weeks, when the city eats outdoors."],
      [0, "Ramadan and both Eids", "Sehri deals, late shopping, then qurbani services."],
      [6, "Mango season", "Boxes by variety and weight, with delivery areas."],
      [
        8,
        "Monsoon and Independence Day",
        "Post rain updates honestly, then celebrate on the 14th.",
      ],
      [12, "Weddings and winter sales", "Overseas family is in town and calendars are full."],
    ],
    trades: [
      [
        "ecommerce-stores",
        "Cash on delivery, exchange rules and delivery days. Trust first, then style.",
      ],
      ["cloud-kitchens", "Say which areas you reach after midnight. That is when orders come."],
      [
        "solar-companies",
        "Explain system size with a real household's units and the current rules, not a slogan.",
      ],
      ["it-companies", "Export clients check LinkedIn. Post work, team and process in English."],
    ],
    asks: [
      "5kW solar system price Karachi installation ke sath",
      "late night biryani delivery Gulshan",
      "online kapray exchange policy Karachi",
      "aluminium exporter Korangi website",
    ],
    faq: [
      [
        "How can a Karachi online store earn trust quickly?",
        "Show the product in hand, write the price, explain exchange and delivery in one pinned post, and reply fast. Share customers' photos only with permission. These answer the fear of being cheated better than a discount does.",
      ],
    ],
  },
  {
    slug: "bengaluru",
    name: "Bengaluru",
    kind: "city",
    country: "india",
    region: "Karnataka, India",
    dates: "Dasara and Deepavali",
    lede: "Start-ups by day, dosas and breweries by night: Bengaluru posts that respect both the tech crowd and the old city.",
    intro:
      "Bengaluru runs on two clocks: an international tech economy that works across time zones, and an older city of filter coffee, temples and flower markets. Newcomers search in English and Hindi; long-time residents are happy to see Kannada. Traffic is the common enemy, so being near is worth saying.",
    areas: [
      ["Indiranagar and Koramangala", "Cafés, breweries, gyms and founders."],
      ["Whitefield and Outer Ring Road", "Tech parks, gated communities and family services."],
      ["Jayanagar and Basavanagudi", "Traditional shops, food and loyal families."],
      ["Commercial Street and Chickpet", "Fabric, silk and wedding shopping."],
    ],
    year: [
      [1, "Republic Day flower show", "Lalbagh in January, and again around Independence Day."],
      [4, "Summer and mango showers", "School holidays, camps and cold drinks."],
      [8, "Varamahalakshmi and Ganesha season", "Silk, flowers and sweets as the festivals begin."],
      [0, "Dasara and Deepavali", "Bonuses, gifts and home improvement."],
      [
        11,
        "Kannada Rajyotsava",
        "1 November is Karnataka's own day. Yellow, red and a line in Kannada by a real speaker.",
      ],
    ],
    trades: [
      [
        "saas-companies",
        "Buyers may be in Boston. Keep one voice for customers and another for hiring.",
      ],
      [
        "recruiters",
        "Post salary range, office days and nearest metro. It cuts the first call in half.",
      ],
      [
        "real-estate-agents",
        "Water supply, commute time and approvals matter more than the clubhouse.",
      ],
      ["cafes", "Filter coffee and flat white on the same menu is the city in one picture."],
    ],
    asks: [
      "2BHK near Whitefield metro with Cauvery water",
      "best filter coffee Basavanagudi morning",
      "B2B content agency for SaaS Bangalore",
      "silk saree shop Chickpet wholesale price",
    ],
    languages: ["Tamil", "Telugu"],
    faq: [
      [
        "Does Mellox write in Kannada?",
        "Not at the moment. It writes in English, Hindi, Tamil and Telugu, among others. For Kannada lines, ask a native speaker to write them, then use Mellox for the design, the schedule and the other languages.",
      ],
    ],
  },
];
