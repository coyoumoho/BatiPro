// Demo data definitions for BuildDesk construction management
// Used by the seed API route to populate realistic construction data.

export interface DemoUser {
  email: string;
  name: string;
  role: "admin" | "user";
  status: "active" | "suspended";
  licenseTier: "trial" | "monthly" | "annual" | "lifetime";
  trialEndsAt: Date | null;
  expiresAt: Date | null;
  phone: string;
  company: string;
}

export interface DemoProject {
  name: string;
  client: string;
  location: string;
  status: "active" | "on_hold" | "completed";
  budget: number;
  spent: number;
  progress: number;
  startDate: Date;
  endDate: Date | null;
  manager: string;
  crewSize: number;
}

export interface DemoCrew {
  name: string;
  role: string;
  projectIdIndex: number; // index into projects array
  dailyRate: number;
  phone: string;
  status: "active";
}

export interface DemoMaterial {
  projectIdIndex: number;
  item: string;
  quantity: number;
  unit: string;
  unitCost: number;
  supplier: string;
  dateOffset: number; // days ago
}

export interface DemoFinance {
  projectIdIndex: number;
  type: "income" | "expense";
  category: string;
  amount: number;
  note: string;
  dateOffset: number;
}

const now = new Date();
const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);
const daysAhead = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

export const DEMO_USERS: DemoUser[] = [
  {
    email: "admin@builddesk.com",
    name: "Site Administrator",
    role: "admin",
    status: "active",
    licenseTier: "lifetime",
    trialEndsAt: null,
    expiresAt: null,
    phone: "+1 (555) 010-0001",
    company: "BuildDesk HQ",
  },
  {
    email: "john.mason@apexconst.com",
    name: "John Mason",
    role: "user",
    status: "active",
    licenseTier: "annual",
    trialEndsAt: null,
    expiresAt: daysAhead(220),
    phone: "+1 (555) 234-1102",
    company: "Apex Construction",
  },
  {
    email: "marie.dubois@batipro.fr",
    name: "Marie Dubois",
    role: "user",
    status: "active",
    licenseTier: "monthly",
    trialEndsAt: null,
    expiresAt: daysAhead(18),
    phone: "+33 6 12 34 56 78",
    company: "BatiPro SARL",
  },
  {
    email: "omar.haddad@gulfbuild.ae",
    name: "Omar Haddad",
    role: "user",
    status: "active",
    licenseTier: "trial",
    trialEndsAt: daysAhead(9),
    expiresAt: daysAhead(9),
    phone: "+971 50 123 4567",
    company: "Gulf Build LLC",
  },
  {
    email: "carlos.rivera@construmex.mx",
    name: "Carlos Rivera",
    role: "user",
    status: "suspended",
    licenseTier: "trial",
    trialEndsAt: daysAgo(3),
    expiresAt: daysAgo(3),
    phone: "+52 55 1234 5678",
    company: "Construmex",
  },
  {
    email: "aisha.khan@skyline.qa",
    name: "Aisha Khan",
    role: "user",
    status: "active",
    licenseTier: "annual",
    trialEndsAt: null,
    expiresAt: daysAhead(310),
    phone: "+974 33 123 456",
    company: "Skyline Developers",
  },
  {
    email: "pierre.lambert@construct.fr",
    name: "Pierre Lambert",
    role: "user",
    status: "active",
    licenseTier: "lifetime",
    trialEndsAt: null,
    expiresAt: null,
    phone: "+33 6 98 76 54 32",
    company: "Lambert & Fils",
  },
  {
    email: "david.chen@meridian.us",
    name: "David Chen",
    role: "user",
    status: "active",
    licenseTier: "monthly",
    trialEndsAt: null,
    expiresAt: daysAhead(5),
    phone: "+1 (555) 778-2210",
    company: "Meridian Builders",
  },
  {
    email: "fatima.zahra@atlasbuild.ma",
    name: "Fatima Zahra",
    role: "user",
    status: "suspended",
    licenseTier: "monthly",
    trialEndsAt: null,
    expiresAt: daysAgo(12),
    phone: "+212 661 234 567",
    company: "Atlas Build",
  },
  {
    email: "robert.smith@cornerstone.us",
    name: "Robert Smith",
    role: "user",
    status: "active",
    licenseTier: "trial",
    trialEndsAt: daysAhead(12),
    expiresAt: daysAhead(12),
    phone: "+1 (555) 445-9981",
    company: "Cornerstone Inc",
  },
  {
    email: "yuki.tanaka@nikken.jp",
    name: "Yuki Tanaka",
    role: "user",
    status: "active",
    licenseTier: "annual",
    trialEndsAt: null,
    expiresAt: daysAhead(95),
    phone: "+81 90 1234 5678",
    company: "Nikken Construction",
  },
  {
    email: "liam.obrien@harbour.ie",
    name: "Liam O'Brien",
    role: "user",
    status: "active",
    licenseTier: "lifetime",
    trialEndsAt: null,
    expiresAt: null,
    phone: "+353 87 123 4567",
    company: "Harbour Build Group",
  },
];

export const DEMO_PROJECTS: DemoProject[] = [
  {
    name: "Marina Towers Complex",
    client: "Gulf Development Holdings",
    location: "Dubai Marina, UAE",
    status: "active",
    budget: 12500000,
    spent: 7800000,
    progress: 62,
    startDate: daysAgo(180),
    endDate: daysAhead(120),
    manager: "Omar Haddad",
    crewSize: 48,
  },
  {
    name: "Central Library Renovation",
    client: "City of Lyon",
    location: "Lyon, France",
    status: "active",
    budget: 3400000,
    spent: 1850000,
    progress: 54,
    startDate: daysAgo(95),
    endDate: daysAhead(75),
    manager: "Marie Dubois",
    crewSize: 22,
  },
  {
    name: "Skyline Office Tower",
    client: "Skyline Developers",
    location: "Doha, Qatar",
    status: "active",
    budget: 8900000,
    spent: 2100000,
    progress: 24,
    startDate: daysAgo(40),
    endDate: daysAhead(220),
    manager: "Aisha Khan",
    crewSize: 35,
  },
  {
    name: "Riverside Residential Estate",
    client: "Meridian Builders",
    location: "Austin, Texas",
    status: "on_hold",
    budget: 4500000,
    spent: 1200000,
    progress: 27,
    startDate: daysAgo(120),
    endDate: daysAhead(90),
    manager: "David Chen",
    crewSize: 18,
  },
  {
    name: "Harbour Bridge Approach",
    client: "National Infrastructure Authority",
    location: "Dublin, Ireland",
    status: "active",
    budget: 15600000,
    spent: 9200000,
    progress: 59,
    startDate: daysAgo(210),
    endDate: daysAhead(60),
    manager: "Liam O'Brien",
    crewSize: 56,
  },
  {
    name: "Atlas Mall Expansion",
    client: "Atlas Build",
    location: "Casablanca, Morocco",
    status: "completed",
    budget: 6700000,
    spent: 6450000,
    progress: 100,
    startDate: daysAgo(380),
    endDate: daysAgo(30),
    manager: "Fatima Zahra",
    crewSize: 30,
  },
];

const firstNames = ["James", "Maria", "Ahmed", "Sophie", "Diego", "Mei", "Kwame", "Priya", "Lucas", "Elena", "Hassan", "Nora", "Tom", "Yuki", "Sara", "Marcus", "Leila", "Pedro", "Anna", "Khalid"];
const lastNames = ["Carter", "Rossi", "Nasser", "Martin", "Garcia", "Wong", "Osei", "Sharma", "Mueller", "Costa", "Bennani", "Kim", "Walsh", "Sato", "Lopez", "Bauer", "Mansouri", "Silva", "Novak", "Al-Farsi"];
const roles = ["foreman", "laborer", "electrician", "plumber", "mason", "carpenter", "operator"];
const phones = ["+1 (555)", "+33 6", "+971 50", "+974 33", "+212 66", "+353 87", "+81 90"];

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function generateDemoCrew(): DemoCrew[] {
  const rand = seededRandom(42);
  const crew: DemoCrew[] = [];
  DEMO_PROJECTS.forEach((p, pi) => {
    const count = Math.max(3, Math.floor(p.crewSize / 4));
    for (let i = 0; i < count; i++) {
      const fn = firstNames[Math.floor(rand() * firstNames.length)];
      const ln = lastNames[Math.floor(rand() * lastNames.length)];
      const role = i === 0 ? "foreman" : roles[Math.floor(rand() * roles.length)];
      const rate = role === "foreman" ? 220 + Math.floor(rand() * 80) : role === "operator" ? 180 + Math.floor(rand() * 60) : 95 + Math.floor(rand() * 75);
      const phone = `${phones[Math.floor(rand() * phones.length)]} ${Math.floor(100 + rand() * 900)} ${Math.floor(1000 + rand() * 9000)}`;
      crew.push({ name: `${fn} ${ln}`, role, projectIdIndex: pi, dailyRate: rate, phone, status: "active" });
    }
  });
  return crew;
}

const materials = [
  { item: "Portland Cement (50kg)", unit: "bag", unitCost: 8.5, supplier: "Cemex Supply Co" },
  { item: "Reinforcement Steel (12mm)", unit: "ton", unitCost: 720, supplier: "SteelCore Ltd" },
  { item: "Ready-Mix Concrete (m³)", unit: "m³", unitCost: 145, supplier: "MixMaster Concrete" },
  { item: "Red Bricks", unit: "pallet", unitCost: 320, supplier: "BrickWorks" },
  { item: "Plywood Sheets (18mm)", unit: "sheet", unitCost: 38, supplier: "TimberLine" },
  { item: "PVC Pipes (110mm)", unit: "meter", unitCost: 14, supplier: "FlowPlumb" },
  { item: "Electrical Cable (2.5mm)", unit: "roll", unitCost: 95, supplier: "VoltCore Electric" },
  { item: "Drywall Panels", unit: "panel", unitCost: 22, supplier: "GypsumPro" },
  { item: "Roofing Membrane", unit: "roll", unitCost: 180, supplier: "WeatherShield" },
  { item: "Ceramic Floor Tiles", unit: "m²", unitCost: 28, supplier: "TileWorld" },
  { item: "Structural Lumber", unit: "m³", unitCost: 410, supplier: "TimberLine" },
  { item: "Paint (Interior White)", unit: "drum", unitCost: 145, supplier: "ColorTech Paints" },
];

export function generateDemoMaterials(): DemoMaterial[] {
  const rand = seededRandom(99);
  const list: DemoMaterial[] = [];
  DEMO_PROJECTS.forEach((p, pi) => {
    if (p.status === "completed") return;
    const count = 5 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i++) {
      const m = materials[Math.floor(rand() * materials.length)];
      const qty = 5 + Math.floor(rand() * 40);
      list.push({
        projectIdIndex: pi,
        item: m.item,
        quantity: qty,
        unit: m.unit,
        unitCost: m.unitCost,
        supplier: m.supplier,
        dateOffset: 1 + Math.floor(rand() * 40),
      });
    }
  });
  return list;
}

export function generateDemoFinances(): DemoFinance[] {
  const rand = seededRandom(7);
  const list: DemoFinance[] = [];
  const expenseCats = ["Labor Wages", "Material Purchase", "Equipment Rental", "Permits & Fees", "Transport", "Subcontractor"];
  const incomeCats = ["Client Payment", "Milestone Payout", "Advance Payment"];
  DEMO_PROJECTS.forEach((p, pi) => {
    // Income - milestone payments
    const incCount = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < incCount; i++) {
      list.push({
        projectIdIndex: pi,
        type: "income",
        category: incomeCats[Math.floor(rand() * incomeCats.length)],
        amount: Math.floor(p.budget / (3 + i)),
        note: `Payment installment ${i + 1}`,
        dateOffset: 60 - i * 30 + Math.floor(rand() * 10),
      });
    }
    // Expenses
    const expCount = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < expCount; i++) {
      const cat = expenseCats[Math.floor(rand() * expenseCats.length)];
      const amt = cat === "Labor Wages" ? 8000 + Math.floor(rand() * 15000) : cat === "Material Purchase" ? 5000 + Math.floor(rand() * 25000) : 1500 + Math.floor(rand() * 8000);
      list.push({
        projectIdIndex: pi,
        type: "expense",
        category: cat,
        amount: amt,
        note: `${cat} - phase ${i + 1}`,
        dateOffset: 5 + i * 8 + Math.floor(rand() * 5),
      });
    }
  });
  return list;
}
