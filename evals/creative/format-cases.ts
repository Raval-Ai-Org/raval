// Round 11 format blind set: carousels, Stories and ads, which the picture set
// (blind-cases.ts) can't judge. Brands from the base, service and regional
// lists, in their own languages.
//
// Run with CREATIVE_BLIND_SET=formats (tests/live/creative-blind.live.ts).
// Version the list; never edit a case in place (add a new id).
import type { BenchCase } from "./cases";

export const FORMAT_VERSION = 1;

type Goal = NonNullable<BenchCase["goal"]>;
const make =
  (kind: "carousel" | "story" | "ad", prefix: string) =>
  (n: number, brand: string, brief: string, goal: Goal, adObjective?: string): BenchCase => ({
    id: `${prefix}-${String(n).padStart(2, "0")}`,
    kind,
    brand,
    brief,
    goal,
    platforms: ["instagram"],
    ...(adObjective ? { adObjective } : {}),
  });

const car = make("carousel", "fm-car");
const story = make("story", "fm-st");
const ad = make("ad", "fm-ad");

export const FORMAT_CASES: BenchCase[] = [
  car(1, "ledgerly", "How to close your month without panic", "education"),
  car(2, "promptpilot", "Why AI campaign briefs come out generic", "education"),
  car(3, "velvetbare", "What your red skin is trying to tell you", "education"),
  car(4, "pixelforge", "Signs your website is losing you customers", "leads"),
  car(5, "nightowl", "How we design a co-op level", "engagement"),
  car(6, "northside", "What to do in the first ten minutes of a burst pipe", "education"),
  car(7, "brightnest", "A move-out clean checklist", "education"),
  car(8, "karachigrill", "Seekh kebab: from the charcoal to your table", "engagement"),
  car(9, "noorthreads", "How to pick lawn fabric online", "education"),
  car(10, "oudhouse", "How to make perfume last all day", "education"),
  car(11, "dunesmile", "Teeth whitening: myths and facts", "education"),
  car(12, "marinapad", "Your first padel session, step by step", "leads"),
  car(13, "chaiwala", "Karak or doodh patti: which one are you", "engagement"),
  car(14, "rangoli", "From wood block to kurta", "awareness"),
  car(15, "cafesol", "How to make cold brew at home", "education"),
  car(16, "fuerza", "Mistakes beginners make in group classes", "education"),
  car(17, "atelierlune", "How to care for gold jewellery", "education"),
  car(18, "kopikita", "Why our es kopi susu is made to order", "awareness"),
  car(19, "seoulglow", "A three step routine for sensitive skin", "education"),
  car(20, "hanamiramen", "Inside our 18 hour broth", "awareness"),
  car(21, "brightsmile", "When should a child first see a dentist", "education"),
  car(22, "ledgerly", "What switching bookkeeping tools really involves", "leads"),
  car(23, "northside", "Boiler noises and what they mean", "education"),
  car(24, "velvetbare", "How to read a sunscreen label", "education"),
  car(25, "oudhouse", "Choosing an Eid gift for someone who has everything", "offer"),
  car(26, "dunesmile", "What happens at a first check-up", "leads"),
  car(27, "cafesol", "From farm to cup", "awareness"),
  car(28, "pixelforge", "Our four week launch, week by week", "leads"),

  story(1, "karachigrill", "Family BBQ deal this weekend", "offer"),
  story(2, "northside", "Annual boiler service before winter", "offer"),
  story(3, "velvetbare", "New SPF 50 fluid is here", "launch"),
  story(4, "nightowl", "Behind the scenes of our next update", "engagement"),
  story(5, "brightnest", "Booking opens for spring deep cleans", "offer"),
  story(6, "noorthreads", "Eid collection preview", "launch"),
  story(7, "oudhouse", "Bakhoor gift box for Eid", "offer"),
  story(8, "dunesmile", "Ask us anything about aligners", "engagement"),
  story(9, "marinapad", "Beginner night this Thursday", "engagement"),
  story(10, "chaiwala", "A day at our counter", "awareness"),
  story(11, "rangoli", "Festive dupattas just arrived", "launch"),
  story(12, "cafesol", "Meet the barista", "awareness"),
  story(13, "fuerza", "Try a free HIIT class", "leads"),
  story(14, "atelierlune", "Stacking rings: three ways to wear them", "education"),
  story(15, "kopikita", "Delivery in 20 minutes this lunch", "offer"),
  story(16, "seoulglow", "Cica toner: how we use it", "education"),
  story(17, "hanamiramen", "Late night set from 10 pm", "offer"),
  story(18, "brightsmile", "Saturday appointments open", "awareness"),
  story(19, "ledgerly", "Scan a receipt in ten seconds", "awareness"),
  story(20, "promptpilot", "Brief Agent in action", "awareness"),
  story(21, "pixelforge", "Before and after: a site redesign", "awareness"),
  story(22, "oudhouse", "UAE National Day greeting", "awareness"),
  story(23, "chaiwala", "Rainy day chai offer", "offer"),
  story(24, "marinapad", "Courts open till midnight", "awareness"),

  ad(
    1,
    "ledgerly",
    "Get small business owners to try the Starter plan. Free for 14 days, no credit card",
    "leads",
    "leads",
  ),
  ad(
    2,
    "promptpilot",
    "Book a demo of PromptPilot Teams. Set up takes 5 minutes",
    "leads",
    "leads",
  ),
  ad(
    3,
    "velvetbare",
    "Sell the Barrier Repair Serum, $28, with a 30-day money-back guarantee",
    "offer",
    "sales",
  ),
  ad(4, "pixelforge", "Get enquiries for website redesigns", "leads", "leads"),
  ad(
    5,
    "northside",
    "Same day boiler repair, fixed price £95. Gas Safe registered since 2009",
    "leads",
    "leads",
  ),
  ad(6, "brightnest", "Book a first clean", "leads", "leads"),
  ad(
    7,
    "karachigrill",
    "Bring families in for the BBQ deal, Rs 2,499 for four, ends Sunday",
    "offer",
    "local",
  ),
  ad(8, "noorthreads", "Sell the Eid Lawn 3-piece", "offer", "sales"),
  ad(9, "nightowl", "Wishlist Lanternfall", "awareness", "awareness"),
  ad(10, "oudhouse", "Sell Eid gift sets. Only 200 sets made this year", "offer", "sales"),
  ad(11, "dunesmile", "Book a dental check-up. The first consultation is free", "leads", "leads"),
  ad(
    12,
    "marinapad",
    "Sign up for the beginner coaching pack. Only 8 places per group",
    "leads",
    "leads",
  ),
  ad(13, "chaiwala", "Come to our new DHA branch", "launch", "local"),
  ad(14, "rangoli", "Shop the handblock kurta set, now ₹1,899, was ₹2,499", "offer", "sales"),
  ad(15, "cafesol", "Order coffee beans online", "offer", "sales"),
  ad(16, "fuerza", "Start a monthly membership", "leads", "leads"),
  ad(17, "atelierlune", "Shop the Lune necklace", "offer", "sales"),
  ad(18, "kopikita", "Order the five cup bundle, Rp 99.000, ends Friday", "offer", "sales"),
  ad(19, "seoulglow", "Try the barrier cream. Rated 4.8/5 by 1,200 buyers", "offer", "sales"),
  ad(20, "hanamiramen", "Visit for the late night set", "awareness", "local"),
  ad(
    21,
    "brightsmile",
    "Book a kids check-up. Our dentists are certified in children's dentistry",
    "leads",
    "leads",
  ),
  ad(22, "ledgerly", "Remind people who tried the app to come back", "offer", "retarget"),
  ad(
    23,
    "velvetbare",
    "Introduce the brand to people with sensitive skin",
    "awareness",
    "awareness",
  ),
  ad(
    24,
    "northside",
    "Annual boiler service reminder. A missed service can void the boiler warranty",
    "offer",
    "sales",
  ),
  ad(25, "dunesmile", "Clear aligners consultation", "leads", "leads"),
  ad(26, "oudhouse", "Discover Royal Oud", "awareness", "awareness"),
  ad(
    27,
    "fuerza",
    "Join Saturday's open class. It is free and there are only 20 spots",
    "awareness",
    "event",
  ),
  ad(28, "cafesol", "Visit our coffee shop", "awareness", "local"),
];

/** A-vs-A controls: two per format, for the judge's noise. */
export const FORMAT_CONTROL_IDS: readonly string[] = [
  "fm-car-06",
  "fm-car-14",
  "fm-st-03",
  "fm-st-17",
  "fm-ad-05",
  "fm-ad-14",
];
