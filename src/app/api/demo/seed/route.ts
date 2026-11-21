import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  DEMO_USERS,
  DEMO_PROJECTS,
  generateDemoCrew,
  generateDemoMaterials,
  generateDemoFinances,
} from "@/lib/demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    // Ensure admin exists first
    const adminEmail = "admin@builddesk.com";
    let admin = await db.user.findFirst({ where: { email: adminEmail } });
    if (!admin) {
      admin = await db.user.create({
        data: {
          email: adminEmail,
          name: "Site Administrator",
          role: "admin",
          status: "active",
          licenseTier: "lifetime",
          company: "BuildDesk HQ",
          phone: "+1 (555) 010-0001",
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

    // Create projects (always fresh - clear first handled by /clear route, but we dedupe by name)
    const projectRecords = [];
    for (const p of DEMO_PROJECTS) {
      let rec = await db.project.findFirst({ where: { name: p.name } });
      if (!rec) {
        rec = await db.project.create({
          data: {
            name: p.name,
            client: p.client,
            location: p.location,
            status: p.status,
            budget: p.budget,
            spent: p.spent,
            progress: p.progress,
            startDate: p.startDate,
            endDate: p.endDate,
            manager: p.manager,
            crewSize: p.crewSize,
          },
        });
      }
      projectRecords.push(rec);
    }

    // Crew
    const crew = generateDemoCrew();
    for (const c of crew) {
      const project = projectRecords[c.projectIdIndex];
      if (!project) continue;
      await db.crewMember.create({
        data: {
          name: c.name,
          role: c.role,
          projectId: project.id,
          dailyRate: c.dailyRate,
          phone: c.phone,
          status: c.status,
        },
      });
    }

    // Materials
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
    }

    // Finances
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

    const counts = {
      users: await db.user.count(),
      projects: await db.project.count(),
      crew: await db.crewMember.count(),
      materials: await db.materialPurchase.count(),
      finances: await db.financialRecord.count(),
    };

    return NextResponse.json({ ok: true, counts });
  } catch (e) {
    console.error("seed error", e);
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
