// Demo data definitions for BatiPro - Moroccan construction management
// All amounts in MAD (Moroccan Dirham).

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
  teamRole?: "owner" | "supervisor" | "accountant";
}

export interface DemoProject {
  name: string;
  client: string;
  clientPhone: string;
  clientEmail: string;
  location: string;
  status: "active" | "on_hold" | "completed";
  contractValue: number;
  budget: number;
  spent: number;
  progress: number;
  startDate: Date;
  endDate: Date | null;
  manager: string;
  crewSize: number;
  description: string;
}

export interface DemoWorker {
  name: string;
  trade: string;
  projectIdIndex: number;
  payType: "daily" | "monthly";
  dailyRate: number;
  monthlySalary: number;
  phone: string;
  status: "active";
  hireDate: Date;
}

export interface DemoClientPayment {
  projectIdIndex: number;
  type: "advance" | "installment" | "final" | "other";
  amount: number;
  dateOffset: number;
  method: "cash" | "check" | "transfer";
  note: string;
}

export interface DemoCheckNote {
  direction: "incoming" | "outgoing";
  projectIdIndex: number | null;
  counterparty: string;
  amount: number;
  bank: string;
  checkNumber: string;
  issueDateOffset: number;
  dueDateOffset: number; // can be negative (overdue) or positive (upcoming)
  status: "pending" | "cleared";
  note: string;
}

export interface DemoMaterial {
  projectIdIndex: number;
  item: string;
  quantity: number;
  unit: string;
  unitCost: number;
  supplier: string;
  dateOffset: number;
}

export interface DemoFinance {
  projectIdIndex: number;
  type: "income" | "expense";
  category: string;
  amount: number;
  note: string;
  dateOffset: number;
}

export interface DemoAttendance {
  workerIdIndex: number;
  projectIdIndex: number;
  dateOffset: number;
  status: "present" | "half_day" | "overtime" | "absent";
  overtimeHours: number;
}

export interface DemoWorkerAdvance {
  workerIdIndex: number;
  projectIdIndex: number;
  amount: number;
  dateOffset: number;
  note: string;
}

const now = new Date();
const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);
const daysAhead = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

export const DEMO_USERS: DemoUser[] = [
  {
    email: "admin@batipro.ma",
    name: "Site Administrator",
    role: "admin",
    status: "active",
    licenseTier: "lifetime",
    trialEndsAt: null,
    expiresAt: null,
    phone: "+212 661 000 001",
    company: "BatiPro HQ",
  },
  {
    email: "youssef.alaoui@atlasbuild.ma",
    name: "Youssef Alaoui",
    role: "user",
    status: "active",
    licenseTier: "annual",
    trialEndsAt: null,
    expiresAt: daysAhead(220),
    phone: "+212 661 234 101",
    company: "Atlas BTP",
  },
  {
    email: "fatima.benani@ constructioncasa.ma",
    name: "Fatima Benani",
    role: "user",
    status: "active",
    licenseTier: "monthly",
    trialEndsAt: null,
    expiresAt: daysAhead(18),
    phone: "+212 662 345 678",
    company: "Casa Construction",
  },
  {
    email: "mehdi.tazi@riadconstr.ma",
    name: "Mehdi Tazi",
    role: "user",
    status: "active",
    licenseTier: "trial",
    trialEndsAt: daysAhead(9),
    expiresAt: daysAhead(9),
    phone: "+212 663 456 789",
    company: "Riad Construction",
  },
  {
    email: "hassan.idrissi@najahbtp.ma",
    name: "Hassan Idrissi",
    role: "user",
    status: "suspended",
    licenseTier: "trial",
    trialEndsAt: daysAgo(3),
    expiresAt: daysAgo(3),
    phone: "+212 664 567 890",
    company: "Najah BTP",
  },
  {
    email: "khadija.amiar@baticonstr.ma",
    name: "Khadija Amiar",
    role: "user",
    status: "active",
    licenseTier: "annual",
    trialEndsAt: null,
    expiresAt: daysAhead(310),
    phone: "+212 665 678 901",
    company: "BatiConstruct",
  },
  {
    email: "rachid.bouzid@magrebtp.ma",
    name: "Rachid Bouzid",
    role: "user",
    status: "active",
    licenseTier: "lifetime",
    trialEndsAt: null,
    expiresAt: null,
    phone: "+212 666 789 012",
    company: "Maghreb BTP",
  },
  {
    email: "saïd.elamrani@saharabuild.ma",
    name: "Saïd El Amrani",
    role: "user",
    status: "active",
    licenseTier: "monthly",
    trialEndsAt: null,
    expiresAt: daysAhead(5),
    phone: "+212 667 890 123",
    company: "Sahara Build",
  },
  {
    email: "nadia.fahim@modernbat.ma",
    name: "Nadia Fahim",
    role: "user",
    status: "suspended",
    licenseTier: "monthly",
    trialEndsAt: null,
    expiresAt: daysAgo(12),
    phone: "+212 668 901 234",
    company: "Modern Bat",
  },
  {
    email: "karim.ziani@procbat.ma",
    name: "Karim Ziani",
    role: "user",
    status: "active",
    licenseTier: "trial",
    trialEndsAt: daysAhead(12),
    expiresAt: daysAhead(12),
    phone: "+212 669 012 345",
    company: "ProBat Maroc",
  },
  {
    email: "imane.sebti@constructplus.ma",
    name: "Imane Sebti",
    role: "user",
    status: "active",
    licenseTier: "annual",
    trialEndsAt: null,
    expiresAt: daysAhead(95),
    phone: "+212 670 123 456",
    company: "ConstructPlus",
  },
  {
    email: "tarik.chraibi@geniebtp.ma",
    name: "Tarik Chraïbi",
    role: "user",
    status: "active",
    licenseTier: "lifetime",
    trialEndsAt: null,
    expiresAt: null,
    phone: "+212 671 234 567",
    company: "Génie BTP",
  },
];

export const DEMO_PROJECTS: DemoProject[] = [
  {
    name: "Villa Riad - Anfa",
    client: "Famille Bennani",
    clientPhone: "+212 661 100 200",
    clientEmail: "bennani.family@gmail.com",
    location: "Casablanca, Anfa",
    status: "active",
    contractValue: 3200000,
    budget: 2400000,
    spent: 1680000,
    progress: 62,
    startDate: daysAgo(150),
    endDate: daysAhead(90),
    manager: "Youssef Alaoui",
    crewSize: 24,
    description: "Villa moderne R+1 avec piscine, finitions haut de gamme",
  },
  {
    name: "Immeuble Anassi R+5",
    client: "Groupe Immobilier Tazi",
    clientPhone: "+212 662 200 300",
    clientEmail: "contact@groupe-tazi.ma",
    location: "Casablanca, Anassi",
    status: "active",
    contractValue: 8900000,
    budget: 7200000,
    spent: 4200000,
    progress: 48,
    startDate: daysAgo(95),
    endDate: daysAhead(120),
    manager: "Mehdi Tazi",
    crewSize: 42,
    description: "Immeuble résidentiel 5 étages, 20 appartements",
  },
  {
    name: "Résidence Les Palmiers",
    client: "Société Najah Immobilier",
    clientPhone: "+212 663 300 400",
    clientEmail: "najah@immo-najah.ma",
    location: "Marrakech, Guéliz",
    status: "active",
    contractValue: 12500000,
    budget: 9800000,
    spent: 2100000,
    progress: 22,
    startDate: daysAgo(35),
    endDate: daysAhead(220),
    manager: "Khadija Amiar",
    crewSize: 38,
    description: "Complexe résidentiel 3 blocs, 45 logements",
  },
  {
    name: "Showroom Bouregreg",
    client: "Sahara Build SARL",
    clientPhone: "+212 664 400 500",
    clientEmail: "sahara@build.ma",
    location: "Rabat, Bouregreg",
    status: "on_hold",
    contractValue: 4500000,
    budget: 3600000,
    spent: 980000,
    progress: 27,
    startDate: daysAgo(110),
    endDate: daysAhead(75),
    manager: "Saïd El Amrani",
    crewSize: 16,
    description: "Showroom commercial moderne, façade vitrée",
  },
  {
    name: "École Privée Atlas",
    client: "Fondation Atlas Éducation",
    clientPhone: "+212 665 500 600",
    clientEmail: "contact@atlas-educ.ma",
    location: "Fès, Route d'Imouzzer",
    status: "active",
    contractValue: 6700000,
    budget: 5400000,
    spent: 4100000,
    progress: 71,
    startDate: daysAgo(190),
    endDate: daysAhead(45),
    manager: "Rachid Bouzid",
    crewSize: 30,
    description: "Complexe scolaire: 12 salles, cantine, terrain de sport",
  },
  {
    name: "Rénovation Riad Marrakech",
    client: "M. Karim Ziani",
    clientPhone: "+212 666 600 700",
    clientEmail: "k.ziani@riad-resto.ma",
    location: "Marrakech, Médina",
    status: "completed",
    contractValue: 1800000,
    budget: 1500000,
    spent: 1420000,
    progress: 100,
    startDate: daysAgo(380),
    endDate: daysAgo(30),
    manager: "Karim Ziani",
    crewSize: 18,
    description: "Rénovation complète d'un riad traditionnel en médina",
  },
];

const moroccanFirstNames = [
  "Mohamed", "Ahmed", "Hassan", "Said", "Rachid", "Karim", "Youssef", "Brahim",
  "Abdelali", "Hamid", "Driss", "Omar", "Khalid", "Nordin", "Bilal", "Yassine",
  "Mbarek", "Lahcen", "Aziz", "Mustapha",
];
const moroccanLastNames = [
  "El Amrani", "Benali", "Tazi", "Alaoui", "Idrissi", "Bouzid", "Ziani", "Chraïbi",
  "Sebti", "Fahim", "Benani", "Mansouri", "El Fassi", "Berrada", "Kettani", "Bennani",
  "Sqalli", "El Ghazali", "Benslimane", "El Mansouri", "Ouazzani",
];
const tradeKeys = ["maalem", "benai", "gebbas", "zellayji", "plombier", "electricien", "peintre", "ferrailleur", "khaddam"];
const tradeDailyRates: Record<string, number> = {
  maalem: 450,
  benai: 280,
  gebbas: 300,
  zellayji: 320,
  plombier: 350,
  electricien: 380,
  peintre: 300,
  ferrailleur: 330,
  khaddam: 180,
};

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function generateDemoWorkers(): DemoWorker[] {
  const rand = seededRandom(42);
  const workers: DemoWorker[] = [];
  DEMO_PROJECTS.forEach((p, pi) => {
    if (p.status === "completed" && rand() < 0.5) return; // some completed projects still had crew
    const count = Math.max(4, Math.floor(p.crewSize / 3));
    for (let i = 0; i < count; i++) {
      const fn = moroccanFirstNames[Math.floor(rand() * moroccanFirstNames.length)];
      const ln = moroccanLastNames[Math.floor(rand() * moroccanLastNames.length)];
      const trade = i === 0 ? "maalem" : tradeKeys[Math.floor(rand() * tradeKeys.length)];
      const isMonthly = rand() < 0.15; // some monthly (e.g. foremen/skilled)
      const dailyRate = tradeDailyRates[trade] + Math.floor(rand() * 50);
      const monthlySalary = isMonthly ? dailyRate * 26 : 0;
      const phone = `+212 6${60 + Math.floor(rand() * 9)} ${Math.floor(100 + rand() * 900)} ${Math.floor(100 + rand() * 900)}`;
      workers.push({
        name: `${fn} ${ln}`,
        trade,
        projectIdIndex: pi,
        payType: isMonthly ? "monthly" : "daily",
        dailyRate,
        monthlySalary,
        phone,
        status: "active",
        hireDate: daysAgo(Math.floor(rand() * 120) + 10),
      });
    }
  });
  return workers;
}

const moroccanMaterials = [
  { item: "Ciment CPJ 45 (50kg)", unit: "sac", unitCost: 75, supplier: "LafargeHolcim Maroc" },
  { item: "Acier à béton HA (12mm)", unit: "tonne", unitCost: 9800, supplier: "Sonasid" },
  { item: "Béton prêt à l'emploi (m³)", unit: "m³", unitCost: 950, supplier: "BétonCasa" },
  { item: "Briques creuses (12)", unit: "palette", unitCost: 280, supplier: "Briqueterie de Fès" },
  { item: "Carrelage grès (60x60)", unit: "m²", unitCost: 85, supplier: "Céramica Maroc" },
  { item: "Plâtre (40kg)", unit: "sac", unitCost: 32, supplier: "Gypsum Maroc" },
  { item: "Tuyau PVC (110mm)", unit: "mètre", unitCost: 45, supplier: "Plastima" },
  { item: "Câble électrique (2.5mm)", unit: "rouleau", unitCost: 320, supplier: " Nexans Maroc" },
  { item: "Plaque de plâtre BA13", unit: "plaque", unitCost: 65, supplier: "Placo Maroc" },
  { item: "Membrane d'étanchéité", unit: "rouleau", unitCost: 580, supplier: "Soprema Maroc" },
  { item: "Peinture acrylique blanche (25kg)", unit: "fût", unitCost: 480, supplier: "Colorado Peinture" },
  { item: "Sable de rivière (m³)", unit: "m³", unitCost: 220, supplier: "Carrière Benslimane" },
];

export function generateDemoMaterials(): DemoMaterial[] {
  const rand = seededRandom(99);
  const list: DemoMaterial[] = [];
  DEMO_PROJECTS.forEach((p, pi) => {
    if (p.status === "completed") return;
    const count = 6 + Math.floor(rand() * 5);
    for (let i = 0; i < count; i++) {
      const m = moroccanMaterials[Math.floor(rand() * moroccanMaterials.length)];
      const qty = m.unit === "tonne" || m.unit === "m³" ? 2 + Math.floor(rand() * 8) : 5 + Math.floor(rand() * 40);
      list.push({
        projectIdIndex: pi,
        item: m.item,
        quantity: qty,
        unit: m.unit,
        unitCost: m.unitCost,
        supplier: m.supplier,
        dateOffset: 1 + Math.floor(rand() * 45),
      });
    }
  });
  return list;
}

export function generateDemoClientPayments(): DemoClientPayment[] {
  const rand = seededRandom(31);
  const list: DemoClientPayment[] = [];
  DEMO_PROJECTS.forEach((p, pi) => {
    // Advance payment ~30% at start
    const advancePct = 0.3;
    list.push({
      projectIdIndex: pi,
      type: "advance",
      amount: Math.round(p.contractValue * advancePct / 1000) * 1000,
      dateOffset: 150 - pi * 5,
      method: rand() < 0.5 ? "check" : "transfer",
      note: "Avance à la commande (30%)",
    });
    // Installments proportional to progress, totaling up to progress% of contract value
    const installments = Math.floor(p.progress / 20);
    const remainingPct = Math.min(p.progress / 100, 1) - advancePct;
    if (remainingPct > 0 && installments > 0) {
      const perInstallment = remainingPct / installments;
      for (let i = 0; i < installments; i++) {
        list.push({
          projectIdIndex: pi,
          type: "installment",
          amount: Math.round(p.contractValue * perInstallment / 1000) * 1000,
          dateOffset: 130 - i * 25 - pi * 3,
          method: rand() < 0.6 ? "check" : "transfer",
          note: `Acompte travaux phase ${i + 1} (${Math.round(perInstallment * 100)}%)`,
        });
      }
    }
  });
  return list;
}

const moroccanBanks = [
  "Attijariwafa Bank",
  "Banque Populaire",
  "BMCE Bank of Africa",
  "Banque Centrale Populaire",
  "CIH Bank",
  "Crédit du Maroc",
  "Société Générale Maroc",
];

export function generateDemoChecks(): DemoCheckNote[] {
  const rand = seededRandom(57);
  const list: DemoCheckNote[] = [];
  // Incoming checks from clients (link to projects)
  DEMO_PROJECTS.forEach((p, pi) => {
    if (rand() < 0.7) {
      const dueOffset = Math.floor(rand() * 45) - 5; // -5 to 40
      list.push({
        direction: "incoming",
        projectIdIndex: pi,
        counterparty: p.client,
        amount: Math.round(p.contractValue * (0.1 + rand() * 0.2) / 1000) * 1000,
        bank: moroccanBanks[Math.floor(rand() * moroccanBanks.length)],
        checkNumber: `${1000000 + Math.floor(rand() * 8999999)}`,
        issueDateOffset: dueOffset + 15,
        dueDateOffset: dueOffset,
        status: dueOffset < 0 ? "cleared" : "pending",
        note: `Chèque client - ${p.name}`,
      });
    }
  });
  // Outgoing checks to suppliers/subcontractors
  const suppliers = ["LafargeHolcim Maroc", "Sonasid", "BétonCasa", "Céramica Maroc", "Placo Maroc", "Soprema Maroc", "Transports El Fassi", "Location ENG RGM", "Sarl BTP Services"];
  for (let i = 0; i < 12; i++) {
    const pi = Math.floor(rand() * DEMO_PROJECTS.length);
    const dueOffset = Math.floor(rand() * 40) - 8;
    list.push({
      direction: "outgoing",
      projectIdIndex: pi,
      counterparty: suppliers[Math.floor(rand() * suppliers.length)],
      amount: Math.round((5000 + rand() * 80000) / 500) * 500,
      bank: moroccanBanks[Math.floor(rand() * moroccanBanks.length)],
      checkNumber: `${2000000 + Math.floor(rand() * 7999999)}`,
      issueDateOffset: dueOffset + 20,
      dueDateOffset: dueOffset,
      status: dueOffset < 0 ? "cleared" : "pending",
      note: `Paiement fournisseur`,
    });
  }
  // A couple overdue ones for alert demo
  list.push({
    direction: "incoming",
    projectIdIndex: 0,
    counterparty: "Famille Bennani",
    amount: 350000,
    bank: "Attijariwafa Bank",
    checkNumber: "5512347",
    issueDateOffset: 18,
    dueDateOffset: -2,
    status: "pending",
    note: "Chèque acompte - à relancer",
  });
  list.push({
    direction: "outgoing",
    projectIdIndex: 4,
    counterparty: "Location ENG RGM",
    amount: 28000,
    bank: "Banque Populaire",
    checkNumber: "8820194",
    issueDateOffset: 25,
    dueDateOffset: -5,
    status: "pending",
    note: "Location pelle - en retard",
  });
  return list;
}

export function generateDemoFinances(): DemoFinance[] {
  const rand = seededRandom(7);
  const list: DemoFinance[] = [];
  const expenseCats = ["Location Matériel", "Transport", "Frais Administratifs", "Énergie & Eau", "Sous-traitance", "Fournitures Diverses"];
  DEMO_PROJECTS.forEach((p, pi) => {
    const expCount = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < expCount; i++) {
      const cat = expenseCats[Math.floor(rand() * expenseCats.length)];
      const amt = cat === "Location Matériel" ? 8000 + Math.floor(rand() * 25000) : cat === "Sous-traitance" ? 15000 + Math.floor(rand() * 40000) : 2000 + Math.floor(rand() * 12000);
      list.push({
        projectIdIndex: pi,
        type: "expense",
        category: cat,
        amount: amt,
        note: `${cat} - phase ${i + 1}`,
        dateOffset: 5 + i * 10 + Math.floor(rand() * 8),
      });
    }
  });
  return list;
}

export function generateDemoAttendance(workersCount: number): DemoAttendance[] {
  const rand = seededRandom(13);
  const list: DemoAttendance[] = [];
  // Generate attendance for the last 14 days for each worker
  for (let w = 0; w < workersCount; w++) {
    for (let d = 0; d < 14; d++) {
      const r = rand();
      let status: DemoAttendance["status"];
      let otHours = 0;
      if (r < 0.78) status = "present";
      else if (r < 0.88) { status = "half_day"; }
      else if (r < 0.96) { status = "overtime"; otHours = 1 + Math.floor(rand() * 4); }
      else status = "absent";
      // Skip weekends (Fri=5, Sat=6 in Morocco working week varies; use Sat/Sun off)
      const dayDate = daysAgo(d);
      const dow = dayDate.getDay();
      if (dow === 0) continue; // Sunday off
      list.push({
        workerIdIndex: w,
        projectIdIndex: 0, // filled at seed time using worker's project
        dateOffset: d,
        status,
        overtimeHours: otHours,
      });
    }
  }
  return list;
}

export function generateDemoAdvances(workersCount: number): DemoWorkerAdvance[] {
  const rand = seededRandom(81);
  const list: DemoWorkerAdvance[] = [];
  for (let w = 0; w < workersCount; w++) {
    if (rand() < 0.45) {
      list.push({
        workerIdIndex: w,
        projectIdIndex: 0,
        amount: 500 + Math.floor(rand() * 6) * 500,
        dateOffset: 2 + Math.floor(rand() * 20),
        note: "Avance sur salaire",
      });
    }
    if (rand() < 0.2) {
      list.push({
        workerIdIndex: w,
        projectIdIndex: 0,
        amount: 300 + Math.floor(rand() * 4) * 500,
        dateOffset: 5 + Math.floor(rand() * 15),
        note: "Avance exceptionnelle",
      });
    }
  }
  return list;
}
