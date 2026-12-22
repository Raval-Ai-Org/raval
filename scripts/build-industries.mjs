// Writes src/marketing/data/industries.generated.ts: the website's copy of the sector playbooks Mox already works from
// (src/server/studio/sectors/data.generated.ts), for the business types that have a page at /solutions/<slug>.
// The website may not import server code, so the facts are copied here. Run: node scripts/build-industries.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = "src/server/studio/sectors/data.generated.ts";
export const OUTPUT = "src/marketing/data/industries.generated.ts";

// group → [sector id, page slug, plural name, one of them ("a cafe")]
export const PAGES = {
  "Food and hospitality": [
    ["cafe", "cafes", "Cafés", "a café"],
    ["restaurant", "restaurants", "Restaurants", "a restaurant"],
    ["bakery-desserts", "bakeries", "Bakeries and dessert shops", "a bakery"],
    ["cloud-kitchen", "cloud-kitchens", "Cloud kitchens", "a cloud kitchen"],
    ["food-truck", "food-trucks", "Food trucks", "a food truck"],
    ["catering", "caterers", "Caterers", "a catering business"],
    ["event-venue", "banquet-halls", "Banquet halls and event venues", "a banquet hall"],
    ["hotel-resort", "hotels", "Hotels and resorts", "a hotel"],
    ["coffee-tea-brand", "coffee-and-tea-brands", "Coffee and tea brands", "a coffee brand"],
    ["ice-cream-gelato", "ice-cream-shops", "Ice cream and gelato shops", "an ice cream shop"],
  ],
  "Home services and trades": [
    ["plumbing", "plumbers", "Plumbers", "a plumbing business"],
    ["electrical", "electricians", "Electricians", "an electrical business"],
    ["hvac", "hvac-companies", "HVAC companies", "an HVAC company"],
    ["cleaning", "cleaning-companies", "Cleaning companies", "a cleaning company"],
    ["pest-control", "pest-control", "Pest control companies", "a pest control company"],
    [
      "roofing-construction",
      "roofing-and-construction",
      "Roofers and builders",
      "a construction business",
    ],
    ["interior-design", "interior-designers", "Interior designers", "an interior design studio"],
    ["landscaping-gardening", "landscapers", "Landscapers and gardeners", "a landscaping business"],
    [
      "painting-decorating",
      "painters-and-decorators",
      "Painters and decorators",
      "a painting business",
    ],
    ["solar-energy-products", "solar-companies", "Solar companies", "a solar company"],
    ["moving-courier", "movers-and-couriers", "Movers and couriers", "a moving company"],
  ],
  "Health, beauty and fitness": [
    ["dental", "dentists", "Dentists", "a dental practice"],
    ["clinic-doctor", "clinics", "Clinics and doctors", "a clinic"],
    ["salon-barber", "salons-and-barbers", "Salons and barbershops", "a salon"],
    ["spa-wellness", "spas", "Spas and wellness centres", "a spa"],
    ["gym-fitness-studio", "gyms", "Gyms and fitness studios", "a gym"],
    ["yoga-pilates", "yoga-and-pilates-studios", "Yoga and Pilates studios", "a yoga studio"],
    ["physio-therapy", "physiotherapists", "Physiotherapists", "a physiotherapy practice"],
    ["pharmacy", "pharmacies", "Pharmacies", "a pharmacy"],
    ["optician", "opticians", "Opticians", "an optician"],
  ],
  "Shops and product brands": [
    ["ecommerce-store", "ecommerce-stores", "Online stores", "an online store"],
    ["fashion-apparel", "fashion-brands", "Fashion brands", "a fashion brand"],
    ["jewellery", "jewellers", "Jewellers", "a jewellery business"],
    [
      "furniture-home-decor",
      "furniture-and-home-decor",
      "Furniture and home decor shops",
      "a furniture shop",
    ],
    ["cosmetics-makeup", "cosmetics-brands", "Cosmetics brands", "a cosmetics brand"],
    ["skincare", "skincare-brands", "Skincare brands", "a skincare brand"],
    ["florist", "florists", "Florists", "a florist"],
    ["pet-products", "pet-shops", "Pet shops and pet brands", "a pet shop"],
    ["grocery-store", "grocery-stores", "Grocery stores", "a grocery store"],
    ["auto-dealership", "car-dealerships", "Car dealerships", "a car dealership"],
    [
      "auto-repair-detailing",
      "auto-repair-shops",
      "Auto repair and detailing shops",
      "an auto repair shop",
    ],
  ],
  "Professional and business services": [
    ["marketing-agency", "marketing-agencies", "Marketing agencies", "a marketing agency"],
    ["web-dev-agency", "web-agencies", "Web design agencies", "a web agency"],
    ["saas", "saas-companies", "SaaS companies", "a SaaS company"],
    ["software-it-services", "it-companies", "Software and IT companies", "an IT company"],
    ["consulting-b2b", "consultants", "Consultants", "a consultancy"],
    ["law-firm", "law-firms", "Law firms", "a law firm"],
    ["accounting-tax", "accountants", "Accountants and tax firms", "an accounting firm"],
    ["real-estate-agent", "real-estate-agents", "Real estate agents", "a real estate agency"],
    ["real-estate-developer", "property-developers", "Property developers", "a property developer"],
    ["recruitment-hr", "recruiters", "Recruitment agencies", "a recruitment agency"],
  ],
  "Education, events and community": [
    ["education-tutoring", "tutors-and-academies", "Tutors and academies", "a tutoring academy"],
    ["nursery-childcare", "nurseries", "Nurseries and childcare", "a nursery"],
    ["driving-school", "driving-schools", "Driving schools", "a driving school"],
    ["travel-agency", "travel-agencies", "Travel agencies", "a travel agency"],
    [
      "wedding-events",
      "wedding-planners",
      "Wedding and event planners",
      "a wedding planning business",
    ],
    [
      "video-photo-production",
      "photographers",
      "Photographers and video studios",
      "a photography studio",
    ],
    ["nonprofit-charity", "nonprofits", "Charities and nonprofits", "a charity"],
    ["creator-personal-brand", "creators", "Creators and personal brands", "a creator"],
  ],
};

const FIELDS = [
  "label",
  "show",
  "proof",
  "wants",
  "doubts",
  "cliches",
  "angles",
  "carousels",
  "videoArc",
  "moments",
  "regulated",
];

// the regions whose research notes the pages show (market group ids, src/lib/studio/markets.ts)
export const REGIONS = [
  "north-america",
  "uk-ireland",
  "western-europe",
  "gulf",
  "east-asia",
  "oceania",
  "south-asia",
  "southeast-asia",
];

function playbooks() {
  const js = ts.transpileModule(fs.readFileSync(path.join(ROOT, SOURCE), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  new Function("module", "exports", "require", js)(mod, mod.exports, () => ({}));
  const found = Object.values(mod.exports).find((v) => v && typeof v === "object");
  const list = Array.isArray(found) ? found : Object.values(found);
  return new Map(list.map((p) => [p.id, p]));
}

export function build() {
  const byId = playbooks();
  const out = [];
  for (const [group, rows] of Object.entries(PAGES)) {
    for (const [id, slug, name, one] of rows) {
      const p = byId.get(id);
      if (!p) throw new Error(`no playbook "${id}"`);
      const notes = Object.fromEntries(
        REGIONS.filter((r) => p.markets?.[r]).map((r) => [r, p.markets[r]]),
      );
      const facts = Object.fromEntries(
        FIELDS.filter((f) => p[f] !== undefined).map((f) => [f, p[f]]),
      );
      out.push({ slug, name, one, group, ...facts, markets: notes });
    }
  }
  return `// GENERATED by scripts/build-industries.mjs from the sector playbooks. Do not edit: run the script.
export type Industry = {
  slug: string;
  name: string;
  one: string;
  group: string;
  label: string;
  show: string;
  proof: string[];
  wants: string;
  doubts: string;
  cliches: string[];
  angles: string[];
  carousels: string[];
  videoArc: string;
  moments: string[];
  regulated?: string;
  /** What differs by region: what to show, trusted proof, offer habits, the local cliché. */
  markets: Record<string, { show?: string; proof?: string; offer?: string; avoid?: string }>;
};

export const INDUSTRIES: Industry[] = ${JSON.stringify(out, null, 2)};
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(ROOT, OUTPUT), build());
  console.log(`wrote ${OUTPUT}`);
}
