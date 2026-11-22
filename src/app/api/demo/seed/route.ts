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
    // Assign teamRole to demonstrate the permission system.
    const userTeamRoles: Record<string, "owner" | "supervisor" | "accountant"> = {
      "youssef.alaoui@atlasbuild.ma": "owner",
      "fatima.benani@constructioncasa.ma": "supervisor",
      "karim.ziani@procbat.ma": "supervisor",
      "nadia.fahim@modernbat.ma": "accountant",
      "hassan.bennani@saharabuild.ma": "owner",
      "imane.sebti@constructplus.ma": "accountant",
      "rachid.bouzid@magrebtp.ma": "supervisor",
      "khadija.amiar@baticonstr.ma": "owner",
      "omar.tazi@gulfconstruct.ma": "supervisor",
      "said.elamrani@saharabuild.ma": "accountant",
    };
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
            teamRole: userTeamRoles[u.email] || "owner",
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

    // ── Phase 4: Subcontractors ──
    const subData = [
      { pi: 0, name: "Tiling Pro SARL", specialty: "tiling", contact: "M. Hamid", phone: "+212 661 111 222", agreed: 180000, progress: 65, status: "active" },
      { pi: 0, name: "Electro Service", specialty: "electrical", contact: "M. Said", phone: "+212 662 333 444", agreed: 220000, progress: 40, status: "active" },
      { pi: 1, name: "Alu Maroc", specialty: "aluminum", contact: "M. Karim", phone: "+212 663 555 666", agreed: 150000, progress: 80, status: "active" },
      { pi: 2, name: "Étanchéité Pro", specialty: "waterproofing", contact: "M. Youssef", phone: "+212 664 777 888", agreed: 95000, progress: 100, status: "completed" },
      { pi: 3, name: "Plomberie Atlas", specialty: "plumbing", contact: "M. Rachid", phone: "+212 665 999 000", agreed: 120000, progress: 25, status: "active" },
    ];
    for (const s of subData) {
      const p = projectRecords[s.pi];
      if (!p) continue;
      const sub = await db.subcontractor.create({
        data: {
          projectId: p.id, name: s.name, specialty: s.specialty, contactName: s.contact, phone: s.phone,
          agreedPrice: s.agreed, progress: s.progress, status: s.status, priceType: "lump_sum",
          startDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        },
      });
      // Add a payment or two
      const advanceAmt = Math.round(s.agreed * 0.3);
      await db.subcontractorPayment.create({
        data: { subcontractorId: sub.id, projectId: p.id, type: "advance", amount: advanceAmt, date: new Date(Date.now() - 55 * 24 * 60 * 60 * 1000), milestone: "Avance initiale" },
      });
      if (s.progress >= 50) {
        const milestoneAmt = Math.round(s.agreed * 0.3);
        await db.subcontractorPayment.create({
          data: { subcontractorId: sub.id, projectId: p.id, type: "milestone", amount: milestoneAmt, date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), milestone: "Phase 1" },
        });
      }
    }

    // ── Phase 4: Equipment ──
    const eqData = [
      { name: "Bétonnière 350L", type: "mixer", ownership: "owned", status: "in_use", pi: 0, purchase: 12000 },
      { name: "Échafaudage 100m²", type: "scaffold", ownership: "rented", status: "in_use", pi: 0, daily: 250 },
      { name: "Vibrateur à aiguille", type: "vibrator", ownership: "owned", status: "available", pi: null, purchase: 4500 },
      { name: "Groupe électrogène 5kVA", type: "generator", ownership: "rented", status: "in_use", pi: 1, daily: 300 },
      { name: "Perforateur Bosch", type: "power_tool", ownership: "owned", status: "available", pi: null, purchase: 1800 },
      { name: "Camion Iveco 3.5T", type: "vehicle", ownership: "owned", status: "maintenance", pi: null, purchase: 85000 },
      { name: "Pompe à eau 2HP", type: "pump", ownership: "owned", status: "in_use", pi: 2, purchase: 3200 },
    ];
    for (const e of eqData) {
      const eq = await db.equipment.create({
        data: {
          name: e.name, type: e.type, ownership: e.ownership, status: e.status,
          projectId: e.pi != null ? projectRecords[e.pi]?.id : null,
          dailyRate: e.daily || 0, monthlyRate: 0, purchaseCost: e.purchase || 0,
          acquiredAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
        },
      });
      // Add a rental/maintenance log
      if (e.ownership === "rented" && e.daily) {
        await db.equipmentLog.create({
          data: { equipmentId: eq.id, projectId: e.pi != null ? projectRecords[e.pi]?.id : null, type: "rental", amount: e.daily * 30, date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), note: "30 jours de location" },
        });
      }
      if (e.status === "maintenance") {
        await db.equipmentLog.create({
          data: { equipmentId: eq.id, projectId: null, type: "maintenance", amount: 2500, date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), note: "Révision moteur" },
        });
      }
    }

    // ── Phase 4: Site Tasks ──
    const taskData = [
      { pi: 0, title: "Inspection fondations", cat: "inspection", prio: "high", status: "completed", assignee: "Ing. Bennani", daysAgo: 30 },
      { pi: 0, title: "Coulage dalle RDC", cat: "task", prio: "urgent", status: "in_progress", assignee: "M. Karim", dueIn: 3 },
      { pi: 0, title: "Réserves électricité", cat: "snag", prio: "medium", status: "pending", assignee: "M. Said", dueIn: 7 },
      { pi: 1, title: "Inspection étanchéité toiture", cat: "inspection", prio: "high", status: "completed", assignee: "Ing. Tazi", daysAgo: 10 },
      { pi: 1, title: "Pose menuiserie alu R+1", cat: "task", prio: "medium", status: "in_progress", assignee: "M. Karim", dueIn: 5 },
      { pi: 2, title: "Snag list livraison", cat: "snag", prio: "urgent", status: "pending", assignee: "Chef Chantier", dueIn: 2 },
      { pi: 2, title: "Contrôle qualité peinture", cat: "checklist", prio: "medium", status: "pending", assignee: "M. Youssef", dueIn: 10 },
      { pi: 3, title: "Coulage piliers", cat: "task", prio: "high", status: "completed", assignee: "M. Brahim", daysAgo: 15 },
      { pi: 3, title: "Installation plomberie", cat: "task", prio: "medium", status: "pending", assignee: "M. Rachid", dueIn: 14 },
    ];
    for (const tk of taskData) {
      const p = projectRecords[tk.pi];
      if (!p) continue;
      const dueDate = tk.dueIn != null ? new Date(Date.now() + tk.dueIn * 24 * 60 * 60 * 1000) : null;
      const completedAt = tk.daysAgo != null ? new Date(Date.now() - tk.daysAgo * 24 * 60 * 60 * 1000) : null;
      await db.siteTask.create({
        data: {
          projectId: p.id, title: tk.title, category: tk.cat, priority: tk.prio, status: tk.status,
          assignee: tk.assignee, dueDate, completedAt,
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
      subcontractors: await db.subcontractor.count(),
      equipment: await db.equipment.count(),
      tasks: await db.siteTask.count(),
    };

    return NextResponse.json({ ok: true, counts });
  } catch (e) {
    console.error("seed error", e);
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
