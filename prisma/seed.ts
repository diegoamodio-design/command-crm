/* eslint-disable no-console */
import { PrismaClient } from "@prisma/client";
import { toNumber } from "../src/lib/money";

const prisma = new PrismaClient();

// ───────────────────────── helpers ─────────────────────────
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const pickN = <T>(arr: readonly T[], n: number): T[] => {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length; i++) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return out;
};
const randInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const chance = (p: number) => Math.random() < p;
const daysFromNow = (d: number) => {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  dt.setHours(randInt(7, 19), pick([0, 15, 30, 45]), 0, 0);
  return dt;
};
const round = (n: number, to = 100) => Math.round(n / to) * to;

// ───────────────────────── reference data ─────────────────────────
const AIRPORTS = ["SDL", "PHX", "PBI", "TEB", "HPN", "LAX", "LAS", "MIA", "DAL", "ASE", "VNY", "JFK", "BOS", "ORD", "SFO"];

const FLEET = [
  { model: "Citation CJ3+", category: "Light Jet", pax: 7, range: 2040, speed: 478, rate: 3900, cabin: "15.8 ft × 4.8 ft", cargo: "65 cu ft" },
  { model: "Phenom 300E", category: "Premium Light Jet", pax: 8, range: 2010, speed: 518, rate: 4300, cabin: "17.2 ft × 5.1 ft", cargo: "74 cu ft" },
  { model: "Citation XLS+", category: "Mid Jet", pax: 9, range: 2100, speed: 507, rate: 5200, cabin: "18.5 ft × 5.6 ft", cargo: "80 cu ft" },
  { model: "Citation Latitude", category: "Mid Jet", pax: 9, range: 2700, speed: 513, rate: 5800, cabin: "21.9 ft × 6.0 ft", cargo: "100 cu ft" },
  { model: "Citation Sovereign+", category: "Super Mid Jet", pax: 9, range: 3200, speed: 530, rate: 6400, cabin: "25.3 ft × 5.7 ft", cargo: "100 cu ft" },
  { model: "Citation Longitude", category: "Super Mid Jet", pax: 9, range: 3500, speed: 548, rate: 7100, cabin: "25.2 ft × 6.0 ft", cargo: "112 cu ft" },
  { model: "Challenger 350", category: "Super Mid Jet", pax: 10, range: 3200, speed: 541, rate: 7400, cabin: "28.6 ft × 7.2 ft", cargo: "106 cu ft" },
  { model: "Challenger 3500", category: "Premium Super Mid Jet", pax: 10, range: 3400, speed: 541, rate: 7900, cabin: "28.6 ft × 7.2 ft", cargo: "106 cu ft" },
  { model: "Gulfstream G400", category: "Heavy Jet", pax: 12, range: 4200, speed: 580, rate: 8800, cabin: "32.0 ft × 7.6 ft", cargo: "150 cu ft" },
  { model: "Gulfstream G450", category: "Heavy Jet", pax: 14, range: 4350, speed: 567, rate: 9400, cabin: "40.4 ft × 7.3 ft", cargo: "169 cu ft" },
  { model: "Gulfstream G500", category: "Premium Long Range Heavy Jet", pax: 16, range: 5300, speed: 652, rate: 11200, cabin: "41.6 ft × 7.7 ft", cargo: "175 cu ft" },
  { model: "Gulfstream G550", category: "Heavy Jet", pax: 16, range: 6750, speed: 585, rate: 11800, cabin: "43.9 ft × 7.3 ft", cargo: "226 cu ft" },
  { model: "Gulfstream G600", category: "Premium Long Range Heavy Jet", pax: 16, range: 6600, speed: 652, rate: 12600, cabin: "45.2 ft × 7.7 ft", cargo: "175 cu ft" },
  { model: "Gulfstream G650", category: "Premium Long Range Heavy Jet", pax: 18, range: 7000, speed: 652, rate: 14500, cabin: "53.6 ft × 8.5 ft", cargo: "195 cu ft" },
  // duplicates to reach 20 tails
  { model: "Phenom 300E", category: "Premium Light Jet", pax: 8, range: 2010, speed: 518, rate: 4300, cabin: "17.2 ft × 5.1 ft", cargo: "74 cu ft" },
  { model: "Citation Latitude", category: "Mid Jet", pax: 9, range: 2700, speed: 513, rate: 5800, cabin: "21.9 ft × 6.0 ft", cargo: "100 cu ft" },
  { model: "Challenger 350", category: "Super Mid Jet", pax: 10, range: 3200, speed: 541, rate: 7400, cabin: "28.6 ft × 7.2 ft", cargo: "106 cu ft" },
  { model: "Citation Longitude", category: "Super Mid Jet", pax: 9, range: 3500, speed: 548, rate: 7100, cabin: "25.2 ft × 6.0 ft", cargo: "112 cu ft" },
  { model: "Gulfstream G550", category: "Heavy Jet", pax: 16, range: 6750, speed: 585, rate: 11800, cabin: "43.9 ft × 7.3 ft", cargo: "226 cu ft" },
  { model: "Gulfstream G650", category: "Premium Long Range Heavy Jet", pax: 18, range: 7000, speed: 652, rate: 14500, cabin: "53.6 ft × 8.5 ft", cargo: "195 cu ft" },
];

const AMENITIES = [
  "Full galley, enclosed lavatory, Gogo AVANCE Wi-Fi, leather club seating",
  "Berthable seating, satellite Wi-Fi, fwd refreshment center, baggage in cabin",
  "Stand-up cabin, full-size galley, dual lavatories, master suite, shower",
  "Apple TV, noise-cancelling cabin, espresso service, conference grouping",
  "Crew rest area, forward & aft lavatories, premium catering galley, Ka-band Wi-Fi",
];

const FIRST = ["James", "William", "Charlotte", "Alexander", "Victoria", "Theodore", "Eleanor", "Sebastian", "Catherine", "Nathaniel", "Margaret", "Frederick", "Isabella", "Harrison", "Genevieve", "Maximilian", "Arabella", "Reginald", "Vivienne", "Augustus", "Camila", "Rafael", "Priya", "Chen", "Anastasia", "Marcus", "Sophia", "Dmitri", "Olivia", "Khalid", "Beatrice", "Lorenzo", "Adaeze", "Hiroshi", "Valentina", "Soren", "Imelda", "Tobias", "Celeste", "Bernard"];
const LAST = ["Whitmore", "Ashford", "Pemberton", "Calloway", "Sterling", "Beaumont", "Hargrove", "Lockhart", "Vandermeer", "Fairchild", "Ellington", "Kingsley", "Wexford", "Thornton", "Ravenscroft", "Ashby", "Montgomery", "Sinclair", "Carrington", "Blackwood", "Okafor", "Nakamura", "Petrov", "Reyes", "Khan", "Castellano", "Lindqvist", "Bianchi", "Adeyemi", "Delacroix", "Caldwell", "Winthrop", "Holloway", "Drummond", "Fontaine", "Aldridge", "Voss", "Marchetti", "Stahl", "Devereux"];

const COMPANY_NAMES = [
  ["Meridian Capital Partners", "Business"],
  ["Whitmore Family Office", "Family Office"],
  ["Ashford Holdings LLC", "Owner Entity"],
  ["Pinnacle Wealth Group", "Family Office"],
  ["Sterling Aviation Brokers", "Broker Partner"],
  ["Calloway Industries", "Business"],
  ["Beaumont Private Trust", "Family Office"],
  ["Hargrove Energy", "Business"],
  ["Lockhart & Associates", "Business"],
  ["Vandermeer Estates", "Owner Entity"],
  ["Fairchild Ventures", "Business"],
  ["Kingsley Sports Group", "Business"],
  ["Apex Charter Connect", "Broker Partner"],
  ["Thornton Pharmaceuticals", "Business"],
  ["Ravenscroft Family Office", "Family Office"],
  ["Blue Horizon FBO", "Vendor"],
  ["Montgomery Real Estate", "Business"],
  ["Sinclair Media Holdings", "Business"],
  ["Carrington Trust Company", "Family Office"],
  ["Blackwood Acquisitions", "Owner Entity"],
];

const VENDORS = [
  ["Apex Inflight Catering", "Catering"],
  ["Le Gourmet Air", "Catering"],
  ["Empire Executive Sedans", "Ground"],
  ["Platinum Ground Services", "Ground"],
  ["The Resort Collection Concierge", "Hotel"],
  ["Aman Travel Desk", "Hotel"],
  ["Sentinel Executive Protection", "Security"],
  ["Blue Horizon FBO", "FBO"],
  ["Signature Flight Support", "FBO"],
  ["Coastal Yacht Charters", "Experience"],
  ["Augusta Golf Concierge", "Experience"],
  ["Maison Culinary Experiences", "Experience"],
];

const CATERING = ["Cold seafood platter, champagne service (Dom Pérignon)", "Vegan tasting menu, fresh-pressed juices", "Kosher catering, sparkling water only", "Charcuterie & cheese, Italian reds", "Kid-friendly menu + adult sushi platter", "Light breakfast, espresso, fresh fruit"];
const BEVERAGE = ["Dom Pérignon, Macallan 18, still water", "No alcohol, green juice, kombucha", "Caymus Cabernet, San Pellegrino", "Espresso, Diet Coke, Fiji water", "Whispering Angel rosé, fresh lime"];
const GROUND = ["Black Escalade at FBO, both ends", "Maybach pickup, discreet driver", "Two SUVs for party + luggage", "Self-arranged, no ground needed", "Helicopter transfer to property"];
const HOTEL = ["Aman, always a suite, late checkout", "Four Seasons, connecting rooms", "Private villa rental preferred", "No hotel — private residence"];
const PETS = ["Travels with two Cavaliers, needs pee pads", "Service dog, documentation on file", "No pets", "Cat carrier, calm during taxi"];
const PRIVACY = ["Never list on public manifests", "Press-sensitive — no social posts", "Standard discretion", "NDA on file for all crew"];

// ───────────────────────── main ─────────────────────────
async function main() {
  console.log("🧹  Clearing existing data...");
  // delete in dependency order
  await prisma.note.deleteMany();
  await prisma.leadActivity.deleteMany();
  await prisma.tripChecklistItem.deleteMany();
  await prisma.tripPassenger.deleteMany();
  await prisma.quoteAircraftOption.deleteMany();
  await prisma.conciergeRequest.deleteMany();
  await prisma.task.deleteMany();
  await prisma.document.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.quote.deleteMany();
  await prisma.counter.deleteMany();
  await prisma.charterRequest.deleteMany();
  await prisma.jetCardMembership.deleteMany();
  await prisma.fractionalOwnershipOpportunity.deleteMany();
  await prisma.aircraftSalesDeal.deleteMany();
  await prisma.aircraftManagementAccount.deleteMany();
  await prisma.aircraftOwner.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.client.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.aircraft.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();

  // ── Users ──
  console.log("👤  Users...");
  const userSeed = [
    ["Eleanor Vance", "eleanor.vance", "Admin", "Managing Director"],
    ["Marcus Reid", "marcus.reid", "Executive Viewer", "President"],
    ["Sophia Laurent", "sophia.laurent", "Sales Advisor", "Senior Sales Advisor"],
    ["David Chen", "david.chen", "Sales Advisor", "Sales Advisor"],
    ["Olivia Brooks", "olivia.brooks", "Charter Coordinator", "Lead Charter Coordinator"],
    ["James Mercer", "james.mercer", "Aircraft Manager", "Director of Aircraft Management"],
    ["Isabella Ferraro", "isabella.ferraro", "Concierge Coordinator", "Concierge Director"],
    ["Robert Hale", "robert.hale", "Finance/Admin", "Controller"],
  ];
  const users = await Promise.all(
    userSeed.map(([name, handle, role, title]) =>
      prisma.user.create({
        data: {
          name,
          email: `${handle}@legacyaviationgroup.com`,
          role,
          title,
          phone: `+1 (480) 555-${randInt(1000, 9999)}`,
        },
      }),
    ),
  );
  const advisors = users.filter((u) => u.role === "Sales Advisor");
  const coordinators = users.filter((u) => u.role === "Charter Coordinator");
  const aircraftMgrs = users.filter((u) => u.role === "Aircraft Manager");
  const concierges = users.filter((u) => u.role === "Concierge Coordinator");

  // ── Aircraft ──
  console.log("✈️   Aircraft...");
  const aircraft = await Promise.all(
    FLEET.map((a, i) => {
      const avail = pick(["Available", "Available", "Available", "On Trip", "Maintenance", "Owner Use"]);
      const maint = pick(["Current", "Current", "Current", "Due Soon", "Overdue"]);
      return prisma.aircraft.create({
        data: {
          model: a.model,
          category: a.category,
          tailNumber: `N${randInt(100, 899)}LA`.replace(/(\d{3})/, `${i + 100}`).slice(0, 5) + "LA",
          passengers: a.pax,
          rangeNm: a.range,
          speedMph: a.speed,
          cabinDimensions: a.cabin,
          cargoCapacity: a.cargo,
          wifi: true,
          amenities: pick(AMENITIES),
          availabilityStatus: avail,
          maintenanceStatus: maint,
          nextMaintenanceDate: maint === "Overdue" ? daysFromNow(-randInt(1, 20)) : daysFromNow(randInt(3, 120)),
          hourlyRate: a.rate,
          isManaged: i >= 12, // last several are managed aircraft
          imageUrl: null,
        },
      });
    }),
  );

  // ── Vendors ──
  console.log("🤝  Vendors...");
  const vendors = await Promise.all(
    VENDORS.map(([name, category]) =>
      prisma.vendor.create({
        data: {
          name,
          category,
          contact: `${pick(FIRST)} ${pick(LAST)}`,
          phone: `+1 (${randInt(200, 899)}) 555-${randInt(1000, 9999)}`,
          email: `ops@${name.toLowerCase().replace(/[^a-z]/g, "")}.com`,
        },
      }),
    ),
  );

  // ── Companies ──
  console.log("🏢  Companies...");
  const companies = await Promise.all(
    COMPANY_NAMES.map(([name, type]) =>
      prisma.company.create({
        data: {
          name,
          type,
          website: `https://www.${name.toLowerCase().replace(/[^a-z]/g, "")}.com`,
          phone: `+1 (${randInt(200, 899)}) 555-${randInt(1000, 9999)}`,
          billingEmail: `accounts@${name.toLowerCase().replace(/[^a-z]/g, "")}.com`,
          address: `${randInt(100, 9999)} ${pick(["Camelback Rd", "Ocean Blvd", "Park Ave", "Worth Ave", "Madison Ave", "Scottsdale Rd"])}, ${pick(["Scottsdale, AZ", "Palm Beach, FL", "New York, NY", "Aspen, CO", "Beverly Hills, CA"])}`,
        },
      }),
    ),
  );

  // ── Clients ──
  console.log("🧑‍✈️  Clients (80)...");
  const clientTypes = ["Charter Client", "Charter Client", "Jet Card Member", "Fractional Prospect", "Aircraft Owner", "Aircraft Sales Prospect", "VIP", "Prospect"];
  const clients = [];
  for (let i = 0; i < 80; i++) {
    const firstName = pick(FIRST);
    const lastName = pick(LAST);
    const clientType = pick(clientTypes);
    const isVip = clientType === "VIP" || chance(0.18);
    const status = isVip ? "VIP" : clientType === "Prospect" ? "Prospect" : pick(["Active", "Active", "Active", "Inactive"]);
    const ltv = clientType === "Aircraft Owner" ? randInt(2_000_000, 18_000_000) : clientType === "VIP" ? randInt(900_000, 6_000_000) : clientType === "Jet Card Member" ? randInt(350_000, 2_200_000) : randInt(40_000, 1_400_000);
    const c = await prisma.client.create({
      data: {
        firstName,
        lastName,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${pick(["gmail.com", "me.com", "outlook.com", "proton.me"])}`,
        phone: `+1 (${randInt(200, 899)}) 555-${randInt(1000, 9999)}`,
        companyId: chance(0.55) ? pick(companies).id : null,
        clientType,
        status,
        homeAirport: pick(AIRPORTS),
        preferredAircraftClass: pick(["Light Jet", "Mid Jet", "Super Mid Jet", "Heavy Jet", "Premium Long Range Heavy Jet"]),
        preferredContactMethod: pick(["Email", "Phone", "Text", "Assistant"]),
        assistantName: chance(0.5) ? `${pick(FIRST)} ${pick(LAST)}` : null,
        assistantEmail: chance(0.5) ? `assistant.${lastName.toLowerCase()}@office.com` : null,
        assistantPhone: chance(0.4) ? `+1 (${randInt(200, 899)}) 555-${randInt(1000, 9999)}` : null,
        lifetimeValue: round(ltv, 1000),
        assignedUserId: pick(advisors).id,
        travelPreferences: `Prefers ${pick(["window", "forward", "aft", "club four"])} seating, ${pick(["quiet cabin", "cabin at 70°F", "extra blankets", "early departures"])}.`,
        cateringPreferences: pick(CATERING),
        beveragePreferences: pick(BEVERAGE),
        groundTransportPreferences: pick(GROUND),
        hotelPreferences: pick(HOTEL),
        petTravelNotes: pick(PETS),
        privacyNotes: pick(PRIVACY),
        importantDates: chance(0.4) ? `Anniversary ${randInt(1, 12)}/${randInt(1, 28)}; Spouse birthday ${randInt(1, 12)}/${randInt(1, 28)}` : null,
        frequentDestinations: pickN(AIRPORTS, 3).join(", "),
        lastContactAt: daysFromNow(-randInt(1, 90)),
        nextFollowUpAt: chance(0.6) ? daysFromNow(randInt(-10, 45)) : null,
      },
    });
    clients.push(c);
  }
  const owners = clients.filter((c) => c.clientType === "Aircraft Owner");
  const jetCardClients = clients.filter((c) => c.clientType === "Jet Card Member");

  // ── Aircraft Owners + Management Accounts ──
  console.log("🛩️   Aircraft management (8)...");
  const managedAircraft = aircraft.filter((a) => a.isManaged);
  for (let i = 0; i < Math.min(8, managedAircraft.length); i++) {
    const owner = owners[i % owners.length] ?? pick(clients);
    const ac = managedAircraft[i];
    await prisma.aircraftOwner.create({
      data: { clientId: owner.id, aircraftId: ac.id, ownershipPct: 100, since: daysFromNow(-randInt(200, 1500)) },
    });
    await prisma.aircraftManagementAccount.create({
      data: {
        ownerId: owner.id,
        ownerName: `${owner.firstName} ${owner.lastName}`,
        aircraftId: ac.id,
        relationshipManagerId: pick(aircraftMgrs).id,
        managementStatus: pick(["Active", "Active", "Active", "Onboarding", "Paused"]),
        ownerAvailabilityPreference: pick(["Owner priority — 48h notice for charter", "Charter freely when not in use", "No charter, owner use only", "Weekends reserved for owner"]),
        monthlyUtilization: randInt(12, 65),
        charterRevenueEstimate: round(randInt(60_000, 420_000), 1000),
        nextMaintenanceDate: daysFromNow(randInt(5, 90)),
        nextOwnerReportDate: daysFromNow(randInt(-5, 25)),
        openTasksCount: randInt(0, 6),
        notes: "Quarterly owner review on file. Prefers PDF statements.",
      },
    });
  }

  // ── Leads ──
  console.log("🎯  Leads (60)...");
  const leadStages = ["New Inquiry", "New Inquiry", "Qualified", "Consultation Scheduled", "Needs Quote", "Quote Sent", "Negotiating", "Won", "Lost", "Nurture"];
  const leadTypes = ["Charter", "Charter", "Charter", "Jet Card", "Fractional Ownership", "Aircraft Management", "Aircraft Sales", "Concierge"];
  const leads = [];
  for (let i = 0; i < 60; i++) {
    const linkClient = chance(0.7) ? pick(clients) : null;
    const dep = pick(AIRPORTS);
    let arr = pick(AIRPORTS);
    while (arr === dep) arr = pick(AIRPORTS);
    const lt = pick(leadTypes);
    const stage = pick(leadStages);
    const value = lt === "Aircraft Sales" ? randInt(3_000_000, 45_000_000) : lt === "Fractional Ownership" ? randInt(1_500_000, 9_000_000) : lt === "Jet Card" ? randInt(250_000, 1_500_000) : randInt(28_000, 480_000);
    const lead = await prisma.lead.create({
      data: {
        clientId: linkClient?.id ?? null,
        contactName: linkClient ? null : `${pick(FIRST)} ${pick(LAST)}`,
        companyId: chance(0.4) ? pick(companies).id : null,
        leadType: lt,
        source: pick(["Website", "Referral", "Referral", "Event", "Partner", "Existing Client", "Social", "Manual"]),
        stage,
        priority: pick(["Low", "Medium", "Medium", "High", "High", "VIP"]),
        estimatedValue: round(value, 1000),
        routeOrMission: lt === "Charter" ? `${dep} → ${arr}` : lt === "Aircraft Sales" ? `Acquire ${pick(FLEET).model}` : `${lt} program inquiry`,
        preferredAircraftClass: pick(["Light Jet", "Mid Jet", "Super Mid Jet", "Heavy Jet", "Premium Long Range Heavy Jet"]),
        passengerCount: randInt(2, 14),
        budgetRange: pick(["$25k–50k", "$50k–100k", "$100k–250k", "$250k+", "$1M+"]),
        nextFollowUpAt: ["Won", "Lost"].includes(stage) ? null : daysFromNow(randInt(-8, 30)),
        assignedUserId: pick(advisors).id,
        notes: chance(0.5) ? pick(["Met at the Aspen jet event. Very warm.", "Referred by an existing owner. Move fast.", "Comparing us against a competitor — emphasize service.", "Timeline is tight; needs aircraft this month."]) : null,
        createdAt: daysFromNow(-randInt(1, 75)),
      },
    });
    leads.push(lead);

    // Lead activities
    const activityCount = randInt(1, 4);
    await prisma.leadActivity.create({
      data: { leadId: lead.id, userId: lead.assignedUserId, type: "Created", summary: `Lead created from ${lead.source}.`, createdAt: lead.createdAt },
    });
    for (let a = 0; a < activityCount; a++) {
      await prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          userId: lead.assignedUserId,
          type: pick(["Call", "Email", "Meeting", "Note", "Stage Change"]),
          summary: pick(["Left voicemail, sent follow-up email.", "Discussed routes and budget; sending options.", "Moved to next stage after consultation.", "Client requested a formal quote.", "Reviewed aircraft availability together."]),
          createdAt: daysFromNow(-randInt(0, 40)),
        },
      });
    }
  }

  // ── Charter Requests ──
  console.log("📋  Charter requests (35)...");
  const charterRequests = [];
  for (let i = 0; i < 35; i++) {
    const client = pick(clients);
    const dep = pick(AIRPORTS);
    let arr = pick(AIRPORTS);
    while (arr === dep) arr = pick(AIRPORTS);
    const tripType = pick(["One Way", "Round Trip", "Round Trip", "Multi City"]);
    const depDate = daysFromNow(randInt(-20, 45));
    const cr = await prisma.charterRequest.create({
      data: {
        clientId: client.id,
        tripType,
        departureAirport: dep,
        arrivalAirport: arr,
        departureDateTime: depDate,
        returnDateTime: tripType === "One Way" ? null : new Date(depDate.getTime() + randInt(2, 9) * 86400000),
        passengerCount: randInt(1, 12),
        aircraftClassPreference: pick(["Light Jet", "Mid Jet", "Super Mid Jet", "Heavy Jet", "Premium Long Range Heavy Jet"]),
        baggageNotes: pick(["2 checked, golf clubs", "Light — carry-on only", "Ski equipment x4", "Standard"]),
        pets: chance(0.2),
        cateringNotes: pick(CATERING),
        groundTransportNotes: pick(GROUND),
        specialRequests: chance(0.4) ? pick(["WiFi must be reliable for calls", "Quiet flight, working onboard", "Celebration — champagne & flowers", "Medical: needs extra legroom"]) : null,
        budgetRange: pick(["$25k–50k", "$50k–100k", "$100k–250k", "$250k+"]),
        urgency: pick(["Low", "Standard", "Standard", "High", "Urgent"]),
        status: pick(["Intake", "Aircraft Match", "Quote", "Contract Payment", "Concierge", "Flight Ready", "Completed", "Cancelled"]),
        assignedUserId: pick(coordinators).id,
        createdAt: daysFromNow(-randInt(0, 40)),
      },
    });
    charterRequests.push(cr);
  }

  // ── Quotes (+ aircraft options) ──
  console.log("💷  Quotes (30)...");
  const quotes = [];
  for (let i = 0; i < 30; i++) {
    const cr = chance(0.8) ? pick(charterRequests) : null;
    const client = cr ? clients.find((c) => c.id === cr.clientId)! : pick(clients);
    const dep = cr?.departureAirport ?? pick(AIRPORTS);
    let arr = cr?.arrivalAirport ?? pick(AIRPORTS);
    while (arr === dep) arr = pick(AIRPORTS);
    const hours = randInt(2, 12) + (chance(0.5) ? 0.5 : 0);
    const optionCount = randInt(2, 3);
    const chosenAircraft = pickN(aircraft, optionCount);
    const baseRate = toNumber(chosenAircraft[0].hourlyRate) || 6000;
    const subtotal = round(baseRate * hours, 100);
    const taxes = round(subtotal * 0.075, 50);
    const concierge = chance(0.5) ? round(randInt(1500, 12000), 250) : 0;
    const total = subtotal + taxes + concierge;
    const status = pick(["Draft", "Sent", "Sent", "Viewed", "Approved", "Approved", "Declined", "Expired"]);
    const quote = await prisma.quote.create({
      data: {
        quoteNumber: `LQ-${String(2600 + i)}`,
        clientId: client.id,
        charterRequestId: cr?.id ?? null,
        route: `${dep} → ${arr}${cr?.tripType === "Round Trip" ? ` → ${dep}` : ""}`,
        estimatedFlightHours: hours,
        subtotal,
        taxesFees: taxes,
        conciergeAddOns: concierge,
        total,
        margin: randInt(12, 32),
        expiresAt: daysFromNow(randInt(-5, 21)),
        status,
        internalNotes: chance(0.5) ? pick(["Hold the G450 if approved by Friday.", "Client price-sensitive — keep margin tight.", "VIP — comp the catering add-on.", "Repeat client; expedite contract."]) : null,
        createdAt: daysFromNow(-randInt(0, 30)),
      },
    });
    quotes.push(quote);

    await Promise.all(
      chosenAircraft.map((ac, idx) =>
        prisma.quoteAircraftOption.create({
          data: {
            quoteId: quote.id,
            aircraftId: ac.id,
            aircraftModel: ac.model,
            category: ac.category,
            passengers: ac.passengers,
            rangeNm: ac.rangeNm,
            cabinHighlights: ac.amenities,
            estimatedPrice: round((toNumber(ac.hourlyRate) || 6000) * hours * 1.075, 100),
            selected: idx === 0 && ["Approved", "Viewed", "Sent"].includes(status),
          },
        }),
      ),
    );
  }
  await prisma.counter.create({ data: { name: "quoteNumber", value: 2600 + quotes.length - 1 } });

  // ── Trips ──
  console.log("🗓️   Trips (25)...");
  const approvedQuotes = quotes.filter((q) => q.status === "Approved");
  const trips = [];
  for (let i = 0; i < 25; i++) {
    const q = approvedQuotes[i] ?? null;
    const client = q ? clients.find((c) => c.id === q.clientId)! : pick(clients);
    const ac = pick(aircraft);
    const dep = pick(AIRPORTS);
    let arr = pick(AIRPORTS);
    while (arr === dep) arr = pick(AIRPORTS);
    const depDate = daysFromNow(randInt(-25, 40));
    const status = depDate < new Date() ? pick(["Completed", "Completed", "In Progress", "Cancelled"]) : pick(["Confirmed", "Confirmed", "Requested", "Quoted"]);
    const trip = await prisma.trip.create({
      data: {
        clientId: client.id,
        charterRequestId: q?.charterRequestId ?? null,
        quoteId: q?.id ?? null,
        aircraftId: ac.id,
        route: `${dep} → ${arr}`,
        departureAirport: dep,
        arrivalAirport: arr,
        departureDateTime: depDate,
        returnDateTime: chance(0.6) ? new Date(depDate.getTime() + randInt(2, 7) * 86400000) : null,
        status,
        crewStatus: pick(["Pending", "Assigned", "Confirmed"]),
        cateringStatus: pick(["Pending", "Confirmed", "Confirmed"]),
        groundTransportStatus: pick(["Pending", "Confirmed"]),
        documentStatus: pick(["Missing", "Current", "Current"]),
        paymentStatus: pick(["Pending", "Paid", "Paid", "Deposit"]),
        assignedCoordinatorId: pick(coordinators).id,
        internalNotes: chance(0.4) ? pick(["Owner approved charter use.", "Tight turn — confirm catering early.", "VIP — full concierge package."]) : null,
        createdAt: daysFromNow(-randInt(1, 35)),
      },
    });
    trips.push(trip);

    // passengers
    const paxCount = randInt(1, 6);
    for (let p = 0; p < paxCount; p++) {
      await prisma.tripPassenger.create({
        data: {
          tripId: trip.id,
          name: p === 0 ? `${client.firstName} ${client.lastName}` : `${pick(FIRST)} ${pick(LAST)}`,
          type: p === 0 ? "Lead Passenger" : pick(["Passenger", "Passenger", "Child", "Pet"]),
          documentOk: chance(0.7),
        },
      });
    }
    // checklist
    const checklist = ["Confirm aircraft", "Confirm crew", "Collect passenger details", "Verify documents", "Confirm payment", "Confirm catering", "Confirm ground transportation", "Send itinerary", "Flight ready", "Post-flight follow-up"];
    const completedThrough = status === "Completed" ? checklist.length : status === "Confirmed" ? randInt(5, 8) : randInt(1, 4);
    await Promise.all(
      checklist.map((label, idx) =>
        prisma.tripChecklistItem.create({
          data: { tripId: trip.id, label, order: idx, completed: idx < completedThrough },
        }),
      ),
    );
  }

  // ── Jet Cards ──
  console.log("💳  Jet card memberships (15)...");
  for (let i = 0; i < 15; i++) {
    const client = jetCardClients[i] ?? pick(clients);
    const purchased = pick([25, 50, 75, 100]);
    const used = round(purchased * (Math.random() * 0.95), 1) / 1;
    const remaining = Math.max(0, purchased - used);
    const status = remaining <= 10 ? "Low Hours" : chance(0.2) ? "Renewal Soon" : "Active";
    await prisma.jetCardMembership.create({
      data: {
        clientId: client.id,
        tier: pick(["Founders", "Signature", "Elite", "Classic"]),
        hoursPurchased: purchased,
        hoursUsed: Math.round(used * 10) / 10,
        hoursRemaining: Math.round(remaining * 10) / 10,
        hourlyRate: pick([8500, 9500, 11000, 13500]),
        renewalDate: daysFromNow(randInt(-10, 200)),
        status,
        favoriteRoutes: `${pick(AIRPORTS)} → ${pick(AIRPORTS)}, ${pick(AIRPORTS)} → ${pick(AIRPORTS)}`,
      },
    });
  }

  // ── Fractional ──
  console.log("📐  Fractional opportunities (12)...");
  for (let i = 0; i < 12; i++) {
    await prisma.fractionalOwnershipOpportunity.create({
      data: {
        clientId: pick(clients).id,
        shareSize: pick(["1/16", "1/8", "1/4", "1/2"]),
        aircraftInterest: pick(FLEET).model,
        budget: round(randInt(1_200_000, 8_500_000), 10000),
        stage: pick(["New Interest", "Consultation", "Proposal", "Agreement", "Active Owner", "Lost"]),
        flightHourAllocation: pick([50, 75, 100, 150, 200]),
        maintenanceShare: pick(["Pro-rata monthly", "Included in MMF", "Capped annual"]),
        documentStatus: pick(["Not started", "In review", "Signed"]),
        nextStep: pick(["Schedule consultation", "Send proposal", "Review agreement", "Collect signature", "Onboard owner"]),
        assignedUserId: pick(advisors).id,
      },
    });
  }

  // ── Aircraft Sales ──
  console.log("💼  Aircraft sales deals (10)...");
  for (let i = 0; i < 10; i++) {
    const dealType = pick(["Acquisition", "Sale"]);
    await prisma.aircraftSalesDeal.create({
      data: {
        clientId: pick(clients).id,
        dealType,
        aircraftType: pick(FLEET).model,
        budgetOrAskingPrice: round(randInt(4_000_000, 65_000_000), 50000),
        stage: pick(["New Interest", "Needs Aircraft Match", "Aircraft Shortlist", "Due Diligence", "Offer Negotiation", "Contract", "Pre Purchase Inspection", "Closing", "Delivery Post Sale"]),
        timeline: pick(["30 days", "60 days", "90 days", "This quarter", "Flexible"]),
        documentsMissing: chance(0.5) ? pick(["LOI", "Pre-buy inspection report", "Logbooks", "Title search"]) : null,
        assignedBrokerId: pick(advisors).id,
        nextStep: pick(["Source candidates", "Schedule inspection", "Draft LOI", "Negotiate price", "Coordinate closing"]),
      },
    });
  }

  // ── Concierge Requests ──
  console.log("🛎️   Concierge requests (40)...");
  for (let i = 0; i < 40; i++) {
    const trip = chance(0.7) ? pick(trips) : null;
    await prisma.conciergeRequest.create({
      data: {
        clientId: trip?.clientId ?? pick(clients).id,
        tripId: trip?.id ?? null,
        requestType: pick(["Catering", "Ground Transportation", "Hotel", "Yachting", "Golf", "Culinary Experience", "VIP Event", "Pet Travel", "Security", "Special Request"]),
        vendorId: chance(0.7) ? pick(vendors).id : null,
        deadline: daysFromNow(randInt(-5, 21)),
        status: pick(["New", "In Progress", "In Progress", "Waiting Vendor", "Confirmed", "Completed", "Cancelled"]),
        priority: pick(["Low", "Medium", "Medium", "High", "VIP"]),
        assignedUserId: pick(concierges).id,
        notes: pick(["Confirm dietary restrictions with client.", "Vendor to send menu by EOD.", "Two SUVs, meet planeside.", "Tee time confirmed for 9am.", "Yacht day charter, 12 guests."]),
      },
    });
  }

  // ── Tasks ──
  console.log("✅  Tasks (120)...");
  const taskTitles = ["Call client", "Send quote", "Follow up on quote", "Collect documents", "Confirm catering", "Confirm ground transport", "Review aircraft availability", "Schedule maintenance", "Send renewal reminder", "Post-flight follow-up"];
  for (let i = 0; i < 120; i++) {
    const type = pick(taskTitles);
    const client = chance(0.6) ? pick(clients) : null;
    const status = pick(["Open", "Open", "Open", "In Progress", "Completed", "Completed", "Cancelled"]);
    await prisma.task.create({
      data: {
        title: client ? `${type} — ${client.firstName} ${client.lastName}` : type,
        description: chance(0.4) ? pick(["Time-sensitive, client expecting today.", "Per coordinator handoff.", "Auto-generated from workflow.", "VIP — handle personally."]) : null,
        type,
        status,
        priority: pick(["Low", "Medium", "Medium", "High", "VIP"]),
        dueDate: status === "Completed" ? daysFromNow(-randInt(1, 20)) : daysFromNow(randInt(-6, 21)),
        assignedUserId: pick(users).id,
        relatedClientId: client?.id ?? null,
        relatedLeadId: chance(0.2) ? pick(leads).id : null,
        autoGenerated: chance(0.4),
      },
    });
  }

  // ── Calendar Events ──
  console.log("📆  Calendar events (45)...");
  const eventTypes = ["Consultation", "Charter Flight", "Follow-up", "Maintenance", "Owner Meeting", "Jet Card Renewal", "Document Expiration", "Concierge Deadline"];
  for (let i = 0; i < 45; i++) {
    const type = pick(eventTypes);
    const start = daysFromNow(randInt(-10, 30));
    await prisma.calendarEvent.create({
      data: {
        title: `${type}${chance(0.6) ? ` — ${pick(clients).lastName}` : ""}`,
        type,
        startAt: start,
        endAt: new Date(start.getTime() + randInt(1, 5) * 3600000),
        location: pick([...AIRPORTS, "Scottsdale HQ", "Client Office", "Virtual"]),
        userId: pick(users).id,
      },
    });
  }

  // ── Documents ──
  console.log("📁  Documents (80)...");
  const docTypes = ["Agreement", "Invoice", "ID", "Passport", "Passenger Manifest", "Aircraft Document", "Compliance", "Contract", "NDA", "Quote"];
  for (let i = 0; i < 80; i++) {
    const type = pick(docTypes);
    const linkClient = chance(0.6) ? pick(clients) : null;
    const linkTrip = !linkClient && chance(0.5) ? pick(trips) : null;
    const linkAircraft = !linkClient && !linkTrip ? pick(aircraft) : null;
    const status = pick(["Current", "Current", "Current", "Expiring Soon", "Expired", "Missing"]);
    await prisma.document.create({
      data: {
        fileName: `${type.replace(/\s/g, "_")}_${randInt(1000, 9999)}.pdf`,
        type,
        status,
        linkedClientId: linkClient?.id ?? null,
        linkedTripId: linkTrip?.id ?? null,
        linkedAircraftId: linkAircraft?.id ?? null,
        expirationDate: ["ID", "Passport", "Compliance", "Aircraft Document"].includes(type) ? daysFromNow(randInt(-30, 365)) : null,
        uploadedById: pick(users).id,
      },
    });
  }

  // ── Notes ──
  console.log("📝  Notes (200)...");
  const noteBodies = ["Spoke with the client — very pleased with last trip, wants to book again for the holidays.", "Confirmed catering preferences; no shellfish, prefers sparkling water.", "Owner approved charter availability for the next 30 days.", "Reviewed quote together over the phone, sending revised options.", "Client traveling with family — needs two extra seats and pet accommodation.", "Discretion note: do not list on any public manifest.", "Renewal conversation scheduled; likely to upgrade tier.", "Inspection scheduled next week, coordinating with broker.", "Concierge handling yacht day and dinner reservation.", "Post-flight: smooth trip, crew received compliments."];
  for (let i = 0; i < 200; i++) {
    const target = pick(["client", "lead", "quote", "trip", "aircraft"]);
    await prisma.note.create({
      data: {
        body: pick(noteBodies),
        authorId: pick(users).id,
        clientId: target === "client" ? pick(clients).id : null,
        leadId: target === "lead" ? pick(leads).id : null,
        quoteId: target === "quote" ? pick(quotes).id : null,
        tripId: target === "trip" ? pick(trips).id : null,
        aircraftId: target === "aircraft" ? pick(aircraft).id : null,
        createdAt: daysFromNow(-randInt(0, 60)),
      },
    });
  }

  // ── Notifications ──
  console.log("🔔  Notifications...");
  const notif = [
    ["alert", "Jet card low on hours", "Founders member is below 10 hours remaining."],
    ["reminder", "Quote expiring soon", "LQ-2614 expires in 2 days — follow up with client."],
    ["alert", "Maintenance overdue", "N512LA maintenance is past due. Schedule immediately."],
    ["reminder", "Owner report due", "Monthly statement due for managed aircraft."],
    ["info", "New lead assigned", "A new charter lead was routed to you."],
    ["success", "Trip confirmed", "TEB → ASE trip confirmed for next week."],
    ["reminder", "Document expiring", "A client passport expires within 30 days."],
    ["alert", "VIP needs attention", "VIP client has had no contact in 30 days."],
  ];
  for (const u of users) {
    for (const [type, title, message] of pickN(notif, randInt(2, 4))) {
      await prisma.notification.create({
        data: { userId: u.id, type, title, message, read: chance(0.4), createdAt: daysFromNow(-randInt(0, 7)) },
      });
    }
  }

  // ── Invoices ── spread over ~6 months so revenue charts have history
  console.log("🧾  Invoices (70)...");
  for (let i = 0; i < 70; i++) {
    const c = pick(clients);
    const issued = daysFromNow(-randInt(1, 185));
    await prisma.invoice.create({
      data: {
        invoiceNumber: `INV-${String(4400 + i)}`,
        clientName: `${c.firstName} ${c.lastName}`,
        vendorId: chance(0.3) ? pick(vendors).id : null,
        amount: round(randInt(15_000, 380_000), 100),
        status: pick(["Sent", "Paid", "Paid", "Paid", "Paid", "Overdue", "Draft"]),
        issuedAt: issued,
        dueAt: new Date(issued.getTime() + 30 * 86400000),
        description: pick(["Charter flight services", "Concierge add-ons", "Jet card hours purchase", "Aircraft management fee", "Catering & ground"]),
      },
    });
  }

  console.log("✨  Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
