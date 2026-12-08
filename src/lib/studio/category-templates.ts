// Category templates (Round 11): briefs for the kinds of business added with
// the Round 11 sectors (trades, health, professional services, education,
// retail and food niches, creators, B2B, farming, transport, community). A
// template only gives the piece its structure and what to say; it never names
// a style, a layout or a type recipe (ADR-0051). Honesty and consent rules
// ride in the directive. Ids are stored on jobs and content rows: add, never
// rename. Pure.
import type { StudioTemplate } from "./templates";

type Draft = Omit<StudioTemplate, "thumb"> & { thumb?: StudioTemplate["thumb"] };

const t = (d: Draft): StudioTemplate => ({ thumb: "hero", ...d });

const WRITTEN_ONLY =
  "Use only the prices, terms, dates and credentials written in the description or the brand details; leave out any that are missing.";
const CONSENT =
  "Show or quote a customer, patient or child only if the description says they agreed.";
const NO_HEALTH_PROMISE = "No cure, result or recovery promise and no diagnosis.";

export const CATEGORY_TEMPLATES: StudioTemplate[] = [
  /* ───────────── Home trades and local services ───────────── */
  t({
    id: "cat-trade-quote",
    types: ["carousel", "image"],
    label: "What our quote includes",
    tagline: "Show there are no hidden extras",
    beats: ["The job", "What's included", "What costs extra", "How to book"],
    starter: "What our quote for [job] includes, and what would cost extra: [details].",
    directive: `Lay out one typical job's quote line by line from the description, including what is not covered. ${WRITTEN_ONLY}`,
    goal: "leads",
    thumb: "list",
  }),
  t({
    id: "cat-trade-prep",
    types: ["carousel"],
    label: "The work you don't see",
    tagline: "Show the preparation behind a good job",
    beats: ["Cover", "Protect", "Prepare", "Do the work", "Clean up"],
    starter: "The steps we take before and after [job] that most people never see.",
    directive:
      "One real step per slide from the description, in order, each with why it matters to the customer. No running down other firms.",
    goal: "education",
    thumb: "steps",
  }),
  t({
    id: "cat-trade-symptom",
    types: ["social", "image", "story"],
    label: "Spot the warning sign",
    tagline: "A fault to catch early",
    beats: ["What you notice", "What it can mean", "What to do now"],
    starter: "If you notice [sign] with your [thing], here is what it can mean.",
    directive:
      "Name one everyday sign, the likely causes in plain words, one safe check the reader can do, and when to call. No fear selling; never tell people to do risky work themselves.",
    goal: "education",
    thumb: "question",
  }),
  t({
    id: "cat-trade-callout",
    types: ["ad", "image"],
    label: "Call us out",
    tagline: "Area, hours and price said up front",
    beats: ["The problem", "Where and when", "What it costs to visit", "Call"],
    starter: "[Service] in [area], [hours]. Visit charge: [price or how we quote].",
    directive: `A plain call-out advert: the problem solved, the areas and hours, how the visit is charged, one way to get in touch. ${WRITTEN_ONLY} No invented response times.`,
    goal: "leads",
  }),

  /* ───────────── Health and care ───────────── */
  t({
    id: "cat-health-first-visit",
    types: ["carousel", "story"],
    label: "Your first visit",
    tagline: "Calm nerves by showing what happens",
    beats: ["Arrive", "Talk", "Check", "Explain", "Next step"],
    starter: "What happens at a first visit for [service] with [who they will meet].",
    directive: `Walk through a first visit step by step as the description gives it, in gentle plain words. ${NO_HEALTH_PROMISE} ${CONSENT}`,
    goal: "leads",
    thumb: "steps",
  }),
  t({
    id: "cat-health-prepare",
    types: ["image", "carousel"],
    label: "How to prepare",
    tagline: "Help people arrive ready",
    beats: ["The appointment", "What to do before", "What to bring"],
    starter: "How to prepare for [test or appointment]: [instructions].",
    directive: `Give only the preparation instructions written in the description, as a short clear list, and say whom to ask when unsure. ${NO_HEALTH_PROMISE}`,
    goal: "education",
    thumb: "list",
  }),
  t({
    id: "cat-health-meet",
    types: ["social", "image"],
    label: "Meet who you'll see",
    tagline: "Introduce a practitioner honestly",
    beats: ["Who they are", "What they help with", "How they work", "Book"],
    starter: "Meet [name], [qualification], who helps with [concern].",
    directive: `Introduce the practitioner with only the qualifications and experience written in the description, how they treat people, and how to book. ${NO_HEALTH_PROMISE}`,
    goal: "awareness",
    thumb: "story",
  }),

  /* ───────────── Professional and business services ───────────── */
  t({
    id: "cat-pro-stages",
    types: ["carousel"],
    label: "What you get at each stage",
    tagline: "Make a service easy to buy",
    beats: ["Cover", "Stage one", "Stage two", "Stage three", "Start here"],
    starter: "The stages of working with us on [service] and what you receive at each.",
    directive: `One stage per slide: what happens, what the client receives and what they must provide. ${WRITTEN_ONLY} No promised outcomes.`,
    goal: "leads",
    thumb: "steps",
  }),
  t({
    id: "cat-pro-questions",
    types: ["carousel", "social"],
    label: "Ask any provider this",
    tagline: "Help buyers compare fairly",
    beats: ["Cover", "Question", "Question", "Question", "Our answers"],
    starter: "Questions worth asking before you hire any [kind of business].",
    directive:
      "Three or four fair questions a buyer should ask any provider, each with why it matters, then where to see this brand's own answers. Never name or imply a competitor.",
    goal: "education",
    thumb: "list",
  }),
  t({
    id: "cat-pro-mistakes",
    types: ["carousel", "article"],
    label: "Avoidable mistakes",
    tagline: "Show what experience catches",
    beats: ["Cover", "Mistake and fix", "Mistake and fix", "Mistake and fix", "Get a review"],
    starter: "Mistakes people make with [task] and how to avoid each one.",
    directive: `Common, fixable mistakes from the description, each with its fix, kind in tone and never blaming. ${WRITTEN_ONLY}`,
    goal: "education",
    thumb: "list",
  }),

  /* ───────────── Education, classes and academies ───────────── */
  t({
    id: "cat-class-trial",
    types: ["ad", "image"],
    label: "Trial class",
    tagline: "Invite people to try once",
    beats: ["Who it's for", "What happens", "When", "Book a place"],
    starter: "A trial [class] for [age or level] on [date] in [area].",
    directive: `Invite the reader to one trial session: who it suits, what they will do in it, when and where, how to book. ${WRITTEN_ONLY} No guaranteed grades or results.`,
    goal: "leads",
  }),
  t({
    id: "cat-class-progress",
    types: ["carousel"],
    label: "What progress looks like",
    tagline: "Show the path from first lesson",
    beats: ["Cover", "First lessons", "Getting steady", "Showing others", "Join"],
    starter: "How a beginner progresses in [subject or skill] with us.",
    directive: `Honest stages a beginner usually passes, one per slide, saying that everyone moves at their own pace. ${CONSENT}`,
    goal: "education",
    thumb: "steps",
  }),
  t({
    id: "cat-class-choose",
    types: ["carousel", "article"],
    label: "Which course fits",
    tagline: "Help people pick the right start",
    beats: ["Cover", "Option", "Option", "Option", "Ask us"],
    starter: "How to choose between [options] if you want [goal].",
    directive: `Compare the brand's own options fairly: who each suits and what is hard about it. ${WRITTEN_ONLY} No job or admission promises.`,
    goal: "education",
    thumb: "compare",
  }),
  t({
    id: "cat-class-batch",
    types: ["image", "story"],
    label: "New batch opens",
    tagline: "Dates, timings and seats",
    beats: ["The course", "Start date", "Timings", "Register"],
    starter: "A new [course] batch starts [date], [days and times]. Register at [where].",
    directive: `A clear admissions notice with every date and time exactly as written. ${WRITTEN_ONLY} Mention limited places only if the description does.`,
    goal: "launch",
    thumb: "countdown",
  }),

  /* ───────────── Retail niches ───────────── */
  t({
    id: "cat-retail-single",
    types: ["image", "social"],
    label: "One piece, up close",
    tagline: "Sell a single item honestly",
    beats: ["The item", "Details and condition", "Price", "How to get it"],
    starter: "[Item]: [size, material or condition], [price]. Get it at [where].",
    directive: `Present one real item with its facts, including any flaw the description mentions. ${WRITTEN_ONLY} Say there is only one only if that is true.`,
    goal: "offer",
  }),
  t({
    id: "cat-retail-choose",
    types: ["carousel"],
    label: "Which one is for you",
    tagline: "Match the item to the person",
    beats: ["Cover", "If you", "If you", "If you", "Visit or order"],
    starter: "Help [who] choose the right [product] by [how they will use it].",
    directive:
      "One use or situation per slide with the item that suits it and why, using only products and facts from the description or catalogue.",
    goal: "education",
    thumb: "grid",
  }),
  t({
    id: "cat-retail-arrivals",
    types: ["story", "carousel"],
    label: "Just arrived",
    tagline: "Tell regulars what's new",
    beats: ["New in", "The pieces", "Until they're gone", "Shop"],
    starter: "Just arrived at [shop]: [items].",
    directive: `Show the new arrivals named in the description, one at a time. ${WRITTEN_ONLY} No invented scarcity.`,
    goal: "launch",
    thumb: "grid",
  }),

  /* ───────────── Food niches ───────────── */
  t({
    id: "cat-food-made",
    types: ["carousel", "story"],
    label: "How we make it",
    tagline: "From ingredient to counter",
    beats: ["Ingredients", "Prep", "Made", "Served"],
    starter: "How we make [item], from [main ingredient] to the counter.",
    directive:
      "Follow one item through the real steps in the description. Name ingredients only as written; no health claims and no 'homemade' or 'fresh daily' unless the description says so.",
    goal: "awareness",
    thumb: "steps",
  }),
  t({
    id: "cat-food-where",
    types: ["image", "story"],
    label: "Where to find us",
    tagline: "This week's spots and hours",
    beats: ["This week", "Places and times", "Order ahead"],
    starter: "This week we're at [places] on [days and times].",
    directive:
      "A clear schedule with every place, day and time exactly as written, and how to order ahead if the description says.",
    goal: "awareness",
    thumb: "list",
  }),
  t({
    id: "cat-food-preorder",
    types: ["ad", "image", "social"],
    label: "Pre-order now",
    tagline: "Take orders before a busy day",
    beats: ["The occasion", "What's available", "Order by", "How to order"],
    starter: "Pre-order [items] for [occasion] by [date].",
    directive: `Say what can be pre-ordered, the last order date, collection or delivery and how to order. ${WRITTEN_ONLY}`,
    goal: "offer",
    thumb: "countdown",
  }),

  /* ───────────── Creators, artists and media ───────────── */
  t({
    id: "cat-creator-process",
    types: ["social", "carousel"],
    label: "From idea to finished",
    tagline: "Let people watch the work grow",
    beats: ["The idea", "In progress", "A hard part", "Finished"],
    starter: "How [piece or episode] went from [first idea] to finished.",
    directive:
      "Tell the making of one real work in the maker's own voice, including something that did not go to plan, using only what the description gives.",
    goal: "engagement",
    thumb: "story",
  }),
  t({
    id: "cat-creator-booking",
    types: ["image", "ad"],
    label: "Book me",
    tagline: "Dates open and what you get",
    beats: ["What I do", "What's included", "Dates", "Enquire"],
    starter: "Now booking [service] for [events or dates]. Includes [details].",
    directive: `Say what a booking includes, which dates are open and how to enquire. ${WRITTEN_ONLY}`,
    goal: "leads",
  }),
  t({
    id: "cat-creator-episode",
    types: ["social", "script"],
    label: "New release",
    tagline: "One reason to listen, read or watch",
    beats: ["The question", "One real moment", "Where to find it"],
    starter: "Our new [episode, track or book] is out: [what it is about].",
    directive:
      "Lead with the question the release answers, add one real line or moment from the description (quote only words given), then where to find it.",
    goal: "launch",
    thumb: "quote",
  }),

  /* ───────────── Manufacturing, wholesale and rental ───────────── */
  t({
    id: "cat-b2b-capability",
    types: ["carousel", "image"],
    label: "What we can make",
    tagline: "Show capability and limits",
    beats: ["Cover", "Processes", "Materials", "Quantities", "Send a brief"],
    starter: "What we make: [processes], in [materials], from [minimum order].",
    directive: `State real capabilities, materials, minimum quantities and lead times, and what the buyer should send for a quote. ${WRITTEN_ONLY} Show no client's design without permission.`,
    goal: "leads",
    thumb: "list",
  }),
  t({
    id: "cat-b2b-batch",
    types: ["carousel", "social"],
    label: "How an order is checked",
    tagline: "Answer the quality doubt",
    beats: ["Order confirmed", "Sample", "Checks", "Dispatch"],
    starter: "How we check a [product or order] before it leaves us.",
    directive:
      "Walk through the real checks in the description, one per step. Name certifications and tolerances only if written.",
    goal: "education",
    thumb: "steps",
  }),
  t({
    id: "cat-b2b-trade-order",
    types: ["ad", "social"],
    label: "Open for trade orders",
    tagline: "Invite stockists and buyers",
    beats: ["Who we supply", "What's available", "Terms", "Get the list"],
    starter: "Trade orders open for [who]: [products], delivery to [areas].",
    directive: `Address business buyers: what is supplied, delivery areas, minimum order and how to get the price list. ${WRITTEN_ONLY}`,
    goal: "leads",
  }),
  t({
    id: "cat-rental-size",
    types: ["carousel"],
    label: "Pick the right size",
    tagline: "Stop people renting the wrong one",
    beats: ["Cover", "Small", "Medium", "Large", "Ask us"],
    starter: "Which size of [equipment, unit or vehicle] fits [job or need].",
    directive: `One size per slide with what it holds or does, using only facts given. ${WRITTEN_ONLY}`,
    goal: "education",
    thumb: "compare",
  }),

  /* ───────────── Farms and growers ───────────── */
  t({
    id: "cat-farm-today",
    types: ["social", "story"],
    label: "On the farm today",
    tagline: "What's ready right now",
    beats: ["This morning", "What's ready", "How to order"],
    starter: "Today on the farm: [what is being picked or made]. Order by [how].",
    directive:
      "A short report from the farm today with only what the description says is ready. No organic or chemical-free claim unless written.",
    goal: "offer",
    thumb: "story",
  }),
  t({
    id: "cat-farm-season",
    types: ["image", "ad"],
    label: "Season opens",
    tagline: "Take orders for a short season",
    beats: ["What's coming", "When", "Order", "Delivery"],
    starter: "[Crop or product] season opens [date]. Pre-order for [areas].",
    directive: `Announce the season with its real dates, areas and how to order. ${WRITTEN_ONLY} No invented scarcity.`,
    goal: "offer",
    thumb: "countdown",
  }),

  /* ───────────── Transport, automotive and stays ───────────── */
  t({
    id: "cat-transport-checks",
    types: ["carousel", "social"],
    label: "Before every trip",
    tagline: "Show the safety routine",
    beats: ["Vehicle", "Driver", "On board", "If something goes wrong"],
    starter: "What we check before every [route or trip].",
    directive: `Describe the real safety checks in the description, plus the backup plan if one is given. ${CONSENT} No safety claim that is not written.`,
    goal: "awareness",
    thumb: "list",
  }),
  t({
    id: "cat-auto-price",
    types: ["carousel", "image"],
    label: "The full price",
    tagline: "Every charge before they ask",
    beats: ["Cover", "The base price", "Other charges", "Total", "Visit"],
    starter: "Everything that goes into the price of [vehicle or service]: [charges].",
    directive: `List each charge as written and what it is for. ${WRITTEN_ONLY} Finance terms only exactly as given.`,
    goal: "leads",
    thumb: "list",
  }),
  t({
    id: "cat-stay-honest",
    types: ["carousel", "story"],
    label: "What to expect",
    tagline: "Show the stay as it is",
    beats: ["Getting there", "Where you sleep", "Washrooms", "What to bring"],
    starter: "What a stay at [place] is really like: [details].",
    directive:
      "Walk through the stay honestly, including the practical parts guests worry about, using only facts given. No invented views or amenities.",
    goal: "leads",
    thumb: "steps",
  }),

  /* ───────────── Charities, faith and community ───────────── */
  t({
    id: "cat-community-first",
    types: ["carousel", "social"],
    label: "First time here",
    tagline: "Welcome newcomers",
    beats: ["Arriving", "What to wear", "Inside", "Who to ask"],
    starter: "Coming to [place or group] for the first time? Here is what happens.",
    directive:
      "A warm guide for a first visit using only the details given: where to go, what people usually wear, where to sit and who can help. No pressure to join or give.",
    goal: "awareness",
    thumb: "steps",
  }),
  t({
    id: "cat-community-report",
    types: ["carousel", "image"],
    label: "What your support did",
    tagline: "Report plainly to givers",
    beats: ["Cover", "What came in", "Where it went", "Thank you"],
    starter: "What [donations or volunteers] provided in [period]: [recorded figures].",
    directive: `Report only the recorded figures in the description, thank people, and say how to ask questions. Never estimate or round up. ${CONSENT}`,
    goal: "engagement",
    thumb: "list",
  }),
  t({
    id: "cat-community-volunteer",
    types: ["ad", "story"],
    label: "Volunteer with us",
    tagline: "One clear task, one date",
    beats: ["The need", "The task", "When", "Sign up"],
    starter: "We need volunteers to [task] on [date] in [area].",
    directive:
      "Ask for one specific kind of help: the task, how long it takes, when, where and how to sign up. No guilt or distressing imagery.",
    goal: "engagement",
  }),
  t({
    id: "cat-rescue-meet",
    types: ["social", "image"],
    label: "Meet one of ours",
    tagline: "Introduce an animal looking for a home",
    beats: ["Name", "Personality", "What home suits them", "Meet"],
    starter: "Meet [name], a [age] [animal] who [personality].",
    directive:
      "Introduce one real animal honestly, including what it still finds hard and the home that would suit it, then how to visit. No pity or injury imagery.",
    goal: "engagement",
    thumb: "story",
  }),

  /* ───────────── Spoken scripts ───────────── */
  t({
    id: "cat-script-owner-answer",
    types: ["script"],
    label: "Answer one worry",
    tagline: "Say it to camera in under a minute",
    beats: ["The worry", "The honest answer", "What we do", "Ask us"],
    starter: "People often worry that [worry] about [service]. Here is our honest answer.",
    directive: `A short spoken script from the owner or a team member in everyday words: name the worry, answer it truthfully including any limit, say what the business does about it. ${WRITTEN_ONLY}`,
    goal: "education",
    thumb: "play",
  }),
];
