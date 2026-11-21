import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  DEMO_USERS,
  DEMO_PROJECTS,
  generateDemoWorkers,
  generateDemoMaterials,
  generateDemoFinances,
  generateDemoClientPayments,
  generateDemoChecks,
  generateDemoAttendance,
  generateDemoAdvances,
} from "@/lib/demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    // Ensure admin exists first
    const adminEmail = "admin@batipro.ma";
    let admin = await db.user.findFirst({ where: { email: adminEmail } });
    if (!admin) {
      admin = await db.user.create({
        data: {
          email: adminEmail,
          name: "Site Administrator",
          role: "admin",
          status: "active",
          licenseTier: "lifetime",
          company: "BatiPro HQ",
          phone: "+212 661 000 001",
        },
      });
    }

    // Upsert users (skip admin which we already have)
    for (const u of DEMO_USERS) {
      if (u.email === adminEmail) continue;
      const existing = await db.user.findFirst({ where: { email: u.email } });
      if (!existing) {
        await db.user.create({
          data: {
            email: u.email,
            name: u.name,
            role: u.role,
            status: u.status,
            licenseTier: u.licenseTier,
            trialEndsAt: u.trialEndsAt,
            expiresAt: u.expiresAt,
            phone: u.phone,
            company: u.company,
          },
        });
      }
    }

    // Create projects (dedupe by name)
    const projectRecords = [];
    for (const p of DEMO_PROJECTS) {
      let rec = await db.project.findFirst({ where: { name: p.name } });
      if (!rec) {
        rec = await db.project.create({
          data: {
            name: p.name,
            client: p.client,
            clientPhone: p.clientPhone,
            clientEmail: p.clientEmail,
            location: p.location,
            status: p.status,
            contractValue: p.contractValue,
            budget: p.budget,
            spent: p.spent,
            progress: p.progress,
            startDate: p.startDate,
            endDate: p.endDate,
            manager: p.manager,
            crewSize: p.crewSize,
            currency: "MAD",
            description: p.description,
          },
        });
      }
      projectRecords.push(rec);
    }

    // Workers (CrewMember)
    const workersData = generateDemoWorkers();
    const workerRecords = [];
    for (const w of workersData) {
      const project = projectRecords[w.projectIdIndex];
      if (!project) continue;
      const rec = await db.crewMember.create({
        data: {
          name: w.name,
          role: w.trade, // legacy role = trade
          trade: w.trade,
          projectId: project.id,
          dailyRate: w.dailyRate,
          monthlySalary: w.monthlySalary,
          payType: w.payType,
          phone: w.phone,
          status: w.status,
          hireDate: w.hireDate,
        },
      });
      workerRecords.push({ rec, projectId: project.id, projectIdIndex: w.projectIdIndex });
    }

    // Client payments (inflows)
    const payments = generateDemoClientPayments();
    for (const p of payments) {
      const project = projectRecords[p.projectIdIndex];
      if (!project) continue;
      await db.clientPayment.create({
        data: {
          projectId: project.id,
          type: p.type,
          amount: p.amount,
          date: new Date(Date.now() - p.dateOffset * 24 * 60 * 60 * 1000),
          method: p.method,
          note: p.note,
        },
      });
    }

    // Checks & traites
    const checks = generateDemoChecks();
    for (const c of checks) {
      const projectId = c.projectIdIndex !== null ? projectRecords[c.projectIdIndex]?.id : null;
      await db.checkNote.create({
        data: {
          direction: c.direction,
          projectId: projectId || null,
          counterparty: c.counterparty,
          amount: c.amount,
          bank: c.bank,
          checkNumber: c.checkNumber,
          issueDate: new Date(Date.now() - c.issueDateOffset * 24 * 60 * 60 * 1000),
          dueDate: new Date(Date.now() + c.dueDateOffset * 24 * 60 * 60 * 1000),
          status: c.status,
          note: c.note,
        },
      });
    }

    // Materials + price history
    const materials = generateDemoMaterials();
    for (const m of materials) {
      const project = projectRecords[m.projectIdIndex];
      if (!project) continue;
      const totalCost = m.quantity * m.unitCost;
      const date = new Date(Date.now() - m.dateOffset * 24 * 60 * 60 * 1000);
      await db.materialPurchase.create({
        data: {
          projectId: project.id,
          item: m.item,
          quantity: m.quantity,
          unit: m.unit,
          unitCost: m.unitCost,
          totalCost,
          supplier: m.supplier,
          date,
        },
      });
      // Log price history for price intelligence
      await db.supplierPriceHistory.create({
        data: {
          item: m.item,
          supplier: m.supplier,
          unit: m.unit,
          unitCost: m.unitCost,
          date,
        },
      });
    }

    // Extra price history entries (multiple suppliers per item, with variations) to make price intel rich
    const priceVariations: Array<{ item: string; supplier: string; unit: string; cost: number; daysAgo: number }> = [
      { item: "Ciment CPJ 45 (sac 50kg)", supplier: "LafargeHolcim Maroc", unit: "sac", cost: 72, daysAgo: 45 },
      { item: "Ciment CPJ 45 (sac 50kg)", supplier: "Droguerie Centrale", unit: "sac", cost: 78, daysAgo: 30 },
      { item: "Ciment CPJ 45 (sac 50kg)", supplier: "LafargeHolcim Maroc", unit: "sac", cost: 75, daysAgo: 10 },
      { item: "Ciment CPJ 45 (sac 50kg)", supplier: "Droguerie Atlas", unit: "sac", cost: 82, daysAgo: 5 },
      { item: "Sable jaune (m³)", supplier: "Carrière Bouskoura", unit: "m3", cost: 110, daysAgo: 40 },
      { item: "Sable jaune (m³)", supplier: "Carrière Bouskoura", unit: "m3", cost: 125, daysAgo: 15 },
      { item: "Sable jaune (m³)", supplier: "Sablière Mohammedia", unit: "m3", cost: 118, daysAgo: 8 },
      { item: "Briques creuses (12)", supplier: "Briqueterie de Fès", unit: "palette", cost: 320, daysAgo: 35 },
      { item: "Briques creuses (12)", supplier: "Briqueterie Settat", unit: "palette", cost: 305, daysAgo: 12 },
      { item: "Briques creuses (12)", supplier: "Briqueterie de Fès", unit: "palette", cost: 335, daysAgo: 3 },
      { item: "Carrelage 60x60 (m²)", supplier: "Céramica Maroc", unit: "m2", cost: 78, daysAgo: 50 },
      { item: "Carrelage 60x60 (m²)", supplier: "Tile House", unit: "m2", cost: 85, daysAgo: 20 },
      { item: "Carrelage 60x60 (m²)", supplier: "Céramica Maroc", unit: "m2", cost: 72, daysAgo: 6 },
      { item: "Peinture acrylique blanche", supplier: "Colorado Peinture", unit: "litre", cost: 28, daysAgo: 30 },
      { item: "Peinture acrylique blanche", supplier: "Droguerie Atlas", unit: "litre", cost: 32, daysAgo: 5 },
    ];
    for (const pv of priceVariations) {
      await db.supplierPriceHistory.create({
        data: {
          item: pv.item, supplier: pv.supplier, unit: pv.unit,
          unitCost: pv.cost, date: new Date(Date.now() - pv.daysAgo * 24 * 60 * 60 * 1000),
        },
      });
    }

    // Finances (equipment/misc expenses)
    const finances = generateDemoFinances();
    for (const f of finances) {
      const project = projectRecords[f.projectIdIndex];
      if (!project) continue;
      const date = new Date(Date.now() - f.dateOffset * 24 * 60 * 60 * 1000);
      await db.financialRecord.create({
        data: {
          projectId: project.id,
          type: f.type,
          category: f.category,
          amount: f.amount,
          date,
          note: f.note,
        },
      });
    }

    // Attendance (pointage)
    const attendance = generateDemoAttendance(workerRecords.length);
    for (const a of attendance) {
      const wr = workerRecords[a.workerIdIndex];
      if (!wr) continue;
      await db.attendance.create({
        data: {
          workerId: wr.rec.id,
          projectId: wr.projectId,
          date: new Date(Date.now() - a.dateOffset * 24 * 60 * 60 * 1000),
          status: a.status,
          overtimeHours: a.overtimeHours,
        },
      }).catch(() => {}); // skip duplicates on unique constraint
    }

    // Worker advances
    const advances = generateDemoAdvances(workerRecords.length);
    for (const adv of advances) {
      const wr = workerRecords[adv.workerIdIndex];
      if (!wr) continue;
      await db.workerAdvance.create({
        data: {
          workerId: wr.rec.id,
          projectId: wr.projectId,
          amount: adv.amount,
          date: new Date(Date.now() - adv.dateOffset * 24 * 60 * 60 * 1000),
          note: adv.note,
        },
      });
    }

    const counts = {
      users: await db.user.count(),
      projects: await db.project.count(),
      workers: await db.crewMember.count(),
      clientPayments: await db.clientPayment.count(),
      checks: await db.checkNote.count(),
      materials: await db.materialPurchase.count(),
      finances: await db.financialRecord.count(),
      attendance: await db.attendance.count(),
      advances: await db.workerAdvance.count(),
    };

    return NextResponse.json({ ok: true, counts });
  } catch (e) {
    console.error("seed error", e);
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
