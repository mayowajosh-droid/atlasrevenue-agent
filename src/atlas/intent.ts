/**
 * Auditable search suggestions. These rules describe plausible customer types
 * and things to investigate, never observed buying events or qualification.
 * No external calls, customer data, generated contacts or spending estimates.
 */
export type CommercialIntent = {
  term: string;
  location: string;
  miles: number | null;
  buyers: string[];
  triggers: string[];
  exclude: string[];
  related: string[];
  advice: string;
  trade: string;
  known: boolean;
};

type Rule = [
  pattern: RegExp, term: string, trade: string, buyers: string, triggers: string,
  exclude: string, related: string, advice: string
];

// Specific product and audience combinations precede general service terms.
// Each field is independent. Never silently concatenate triggers into the search.
const rules: Rule[] = [
  [/\b(?:roof(?:ing|ers?)? (?:material|suppl|equipment|tile|product)|supply (?:to )?roofers|sell to roofers|tiles? (?:for|to) roofers|materials? (?:to|for) roofers)/,
   "roofing materials", "Roofing supplies", "Roofing contractors|Builders’ merchants",
   "Roofing lot awarded to a contractor|Specification for tiles or membranes", "Labour-only packages|Closed supply arrangements",
   "roof tiles|waterproofing materials", "Check the specified product and delivery schedule with the appointed contractor."],
  [/\b(?:camera equipment|cameras? (?:to|for) photographers?|photograph(?:y|ic) (?:equipment|supplies)|sell to photographers?)\b/,
   "camera equipment", "Photography equipment", "Studios|Media departments|Camera hire firms",
   "Studio fit-out|Equipment replacement tender", "Photography services only",
   "photographic equipment|studio lighting", "Check brand compatibility and whether the buyer requires purchase or rental."],
  [/\b(?:(?:commercial kitchen|restaurant|catering) (?:equipment|supplies)|equipment for restaurants)\b/,
   "catering equipment", "Restaurant equipment", "Restaurant operators|Commercial kitchen installers",
   "Kitchen refurbishment|New venue fit-out", "Food supply contracts|Staffing only",
   "kitchen equipment|commercial refrigeration", "Check the specification, installation date and whether the operator or contractor buys equipment."],
  [/\b(?:(?:office|commercial|contract|workplace) furniture|furniture suppl)/,
   "office furniture", "Commercial furniture", "Office tenants|Fit-out contractors|Education estates teams",
   "Office relocation|Furniture replacement lot", "Residential furnishings|Removal services only",
   "office fit out|workplace furniture", "Confirm quantities, installation requirements and the delivery address."],
  [/\b(?:wedding|bridal|engagement) (?:photo|video)|\bphotograph(?:y|ers?) for weddings?\b/,
   "wedding photography", "Wedding photography", "Couples|Venues and planners as referral partners",
   "Venue supplier applications|Wedding fair exhibitor call", "Unrelated corporate contracts|Unverified personal contacts",
   "wedding venues|wedding fairs", "Ask venues how their supplier lists work. A venue opening does not establish individual bookings."],
  [/\b(?:property|real estate|architectural|interior|estate agent) (?:photo|video)/,
   "property photography", "Property photography", "Estate agencies|Developers|Hospitality operators",
   "Development marketing launch|Hotel reopening", "Completed sales alone",
   "architectural photography|property marketing", "Check when listings or launch material are due and whether an agency already handles imagery."],
  [/\b(?:photography|photographers?|headshots?|videography|videographers?|video production)\b/,
   "photography", "Photography and film", "University communications teams|Brands and event organisers|Hospitality operators",
   "Campaign brief|Event coverage request|Brand relaunch", "Camera purchases|Studios without a subcontracting brief",
   "creative services|video production|event photography", "Look for a photography lot or campaign brief. Check usage rights, dates and travel before quoting."],
  [/\b(?:domestic|home|residential|house) clean/,
   "domestic cleaning", "Domestic cleaning", "Households|Letting agents",
   "End-of-tenancy request|Published housekeeping brief", "Office-only packages",
   "end of tenancy cleaning|housekeeping", "Check the size of the job, safe access and round-trip travel time."],
  [/\b(?:cleaning|cleaners?|janitorial|clean offices)\b/,
   "cleaning services", "Commercial cleaning", "Office facilities managers|Managing agents|School estates teams",
   "Facilities contract renewal|Office handover", "Consumables only|Sites outside staffing coverage",
   "office cleaning|facilities management|janitorial services", "Confirm site hours, floor area, staffing obligations and whether cleaning is bundled with wider facilities work."],
  [/\b(?:domestic|residential|home|house) roof|\broof repairs?\b/,
   "roof repairs", "Domestic roof repairs", "Homeowners|Local landlords|Housing associations",
   "Published repair request|Housing maintenance lot", "New-build completions alone|Large construction packages",
   "roof maintenance|responsive repairs", "Check the roof type, survey access and response time. Property transfers alone do not indicate damage."],
  [/\b(?:roofing|roofers?|roofs?)\b/,
   "roofing", "Roofing services", "Principal contractors|Estates teams|Housing providers",
   "Roof replacement brief|Main works award with roofing scope", "Materials-only purchases|Completed buildings without repair needs",
   "roof replacement|roof repairs|flat roofing", "Check whether the roof works are separately procurable and whether the main contractor still needs a subcontractor."],
  [/\b(?:mental health|care home|healthcare|support worker|care)\b.*\b(?:staffing|agency|staff|recruitment|support workers?|workers?)\b|\b(?:support workers?|staffing for mental health)\b/,
   "agency staffing", "Mental health support staffing", "Care providers|Supported living operators|Health procurement teams",
   "Approved agency invitation|Temporary cover requirement", "Permanent vacancies alone|Inaccessible staffing frameworks",
   "temporary care staff|support worker staffing", "Verify the permitted supplier route, required checks, shift pattern and rates before pursuing."],
  [/\b(?:recruitment|recruiters?|staffing|temp agency)\b/,
   "recruitment services", "Recruitment agency", "Expanding employers|HR teams|Managed workforce providers",
   "Agency framework opening|Hiring campaign", "Vacancies prohibiting agency approaches",
   "temporary staffing|recruitment framework", "Check whether agencies are accepted and whether hiring is managed in house."],
  [/\b(?:it support|it services|managed it|ict support|helpdesk|it consultancy|msp)\b/,
   "IT support", "Managed IT", "Multi-site firms|School trusts|Operations teams",
   "Managed service renewal|New site opening", "Hardware-only purchases|Unsupported technology stacks",
   "managed IT services|ICT support", "Confirm estate size, supported systems, response hours and incumbent renewal dates."],
  [/\b(?:perfumes?|fragrance[s]?)\b/,
   "perfume", "Fragrance brand", "Consumers|Boutique retailers|Gift distributors",
   "Retail buying appointments|Seasonal gifting briefs", "Retail registrations as proof of sales",
   "personal fragrance|gift sets", "Validate sell-through with a small retailer trial. Geographic retail density cannot establish consumer orders."],
  [/\b(?:(?:ev|electric (?:car|vehicle)) charg|charge ?point)/,
   "EV charging", "EV charger installation", "Fleet operators|Car park operators|Property managers",
   "Depot electrification|Charging installation tender", "Vehicle purchases alone|Existing charger maintenance only",
   "chargepoint installation|charging infrastructure", "Check grid capacity, site permissions and installer eligibility. Total vehicles cannot stand in for EV demand."],
  [/\b(?:property maintenance|building maintenance|repairs and maintenance|maintenance contractor|handyman)\b/,
   "property maintenance", "Property maintenance", "Housing associations|Managing agents|Commercial landlords",
   "Planned maintenance lot|Reactive repair call", "New construction without maintenance scope",
   "responsive repairs|building maintenance", "Confirm response times, trade mix and whether individual lots are accessible."],
  [/\b(?:architects?|architecture|architectural)\b/,
   "architectural services", "Architecture practice", "Developers|Estates teams|Public regeneration teams",
   "Feasibility study|Design team procurement", "Schemes already designed unless additional scope is stated",
   "design team|feasibility study", "Check the project stage, lead consultant and professional requirements."],
  [/\b(?:software|saas|app development|web development|developers? of apps)\b/,
   "software development", "Software consultancy", "Digital service teams|Growing operators|Prime technology suppliers",
   "Digital discovery brief|Legacy replacement programme", "Off-the-shelf licence renewals only",
   "application development|systems integration", "Verify build versus licence purchase, integration scope and support obligations."],
  [/\b(?:catering|caterers?|commercial kitchen)\b/,
   "catering services", "Catering", "Event organisers|Schools|Workplace operators",
   "Event calendar announcement|Catering concession renewal", "Equipment-only purchases|Exclusive venue contracts",
   "event catering|food services", "Confirm headcount, food safety requirements, venue access and minimum order size."],
  [/\b(?:logistics|couriers?|vans?|deliveries|delivery service|haulage|last mile)\b/,
   "courier services", "Local delivery", "Retailers|Trade distributors|Logistics firms needing overflow support",
   "Overflow delivery lot|Local distribution expansion", "Vehicle purchases|Routes requiring unavailable capacity",
   "last mile delivery|distribution services", "Check payload, insurance, drop density and return mileage against your available vehicles."],
  [/\b(?:marketing|branding|advertising|seo|digital agency|social media)\b/,
   "marketing services", "Marketing agency", "Brand teams|New venues|Public communications teams",
   "Campaign brief|Rebrand announcement", "Media spend with no agency scope",
   "creative agency|digital marketing|campaign management", "Identify the campaign owner, budget for agency services and current agency arrangements."],
  [/\b(?:construction|builders?|subcontractors?|subcontracting|building works)\b/,
   "construction", "Construction subcontracting", "Main contractors|Development partners",
   "Main contractor appointed|Trade package published", "Completed projects|Direct bids restricted to a framework",
   "construction works|subcontract packages", "Specify your trade, check the contract award and confirm which work packages remain available."],
  [/\b(?:accountants?|accountancy|bookkeep(?:ing|ers?)|payroll)\b/,
   "accountancy", "Accounting services", "Owner-managed companies|Growing employers",
   "Finance support request|Payroll replacement", "New registration alone as proof of intent",
   "bookkeeping|payroll services", "Check the reporting period and whether support is already in place."],
  [/\b(?:solar|photovoltaic)\b/,
   "solar PV", "Solar installation", "Building owners|Housing providers|Energy contractors",
   "Rooftop generation brief|Energy retrofit scheme", "Completed systems without additional works",
   "solar installation|photovoltaic panels", "Verify site suitability, ownership and whether installation or supply is required."]
];

function parts(v: string): string[] { return v.split("|"); }

/** Parse a trailing location only, without inventing coordinates or travel times. */
export function intent(q: string): CommercialIntent {
  const raw = String(q ?? "").trim().replace(/\s+/g, " ").slice(0, 300);
  const range = raw.match(/\b(?:within|up to|under|radius of)?\s*(\d{1,4}(?:\.\d+)?)\s*(?:mi(?:les?)?|km|kilometres?)\b/i);
  const miles = range ? Math.round(Number(range[1]) * (/km|kilometre/i.test(range[0]) ? 0.621371 : 1) * 10) / 10 : null;
  const clean = (range ? raw.replace(range[0], " ") : raw).replace(/[?.!]+$/, "").trim();
  const loc = clean.match(/(?:\b(?:in|near|around|across|based in|from|serving|(?:radius )?of)|,)\s+([A-Za-z][A-Za-z'’ -]{0,45}?)(?=\s+(?:that|who|where|which|with|looking|for|and need|and want|under|over)\b|$)/i);
  const prefix = clean.match(/^(?:in )?(Birmingham|London|Coventry|Wolverhampton|Manchester|Leeds|Liverpool|Bristol|Edinburgh|Glasgow|Belfast|Cardiff|Newcastle upon Tyne|Nottingham|Sheffield|Leicester|West Midlands|Greater Manchester)\b/i);
  const location = loc && !/\b(?:offices?|clients?|companies|need|looking|buyers?|within|services?|suppliers?|revenue)\b/i.test(loc[1]) ? loc[1].trim() : prefix?.[1] ?? "";
  const phrase = (location && loc ? clean.replace(loc[0], " ") : clean).toLowerCase().replace(/[-‐‑–]/g, " ").trim();
  const seekingSupplier = /\b(?:looking for|need|find|source|buy|hire)\b.{0,40}\b(?:suppliers?|roofers?|photographers?|contractors?|cleaners?)\b/.test(phrase);
  const match = seekingSupplier ? undefined : rules.find(([re]) => re.test(phrase));
  if (!match) {
    return {
      term: clean.slice(0, 100), location, miles, trade: "Clarify your offer", known: false,
      buyers: [], triggers: [], exclude: [], related: [],
      advice: seekingSupplier ? "Looking to buy? Check suppliers directly. The buyer map is designed for sellers." : "What service or product can you deliver? Add a buyer type, location or available resource. A keyword alone may match unrelated records."
    };
  }
  const [,canonical,trade,buyers,triggers,exclude,related,advice] = match;
  // Preserve supported subcategories when routing a conversational query.
  let term = canonical;
  if (canonical === "photography" && /\b(?:videography|videographer|video production)\b/.test(phrase)) term = "video production";
  else if (canonical === "photography" && /\bcommercial photo/.test(phrase)) term = "commercial photography";
  else if (canonical === "photography" && /\bheadshots?\b/.test(phrase)) term = "headshots";
  else if (canonical === "cleaning services" && /\b(?:commercial|office) cleaning\b/.test(phrase)) term = phrase.includes("office cleaning") ? "office cleaning" : "commercial cleaning";
  else if (canonical === "accountancy" && /\b(?:payroll|bookkeeping)\b/.test(phrase)) term = phrase.includes("payroll") ? "payroll" : "bookkeeping";
  else if (canonical === "marketing services" && /\bdigital marketing\b/.test(phrase)) term = "digital marketing";
  return {term, trade, location, miles, known:true, buyers:parts(buyers), triggers:parts(triggers), exclude:parts(exclude),
    related:[...new Set([...parts(related), canonical])].filter(x=>x!==term), advice};
}
