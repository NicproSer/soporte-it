import { NextResponse } from "next/server";
import { authorize } from "@/lib/permissions";
import { objectId } from "@/lib/validation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { EquipmentStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

const STATUSES: EquipmentStatus[] = ["ACTIVE", "MAINTENANCE", "INACTIVE", "REPLACED"];

function toDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function cleanStr(value: unknown, max = 500): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

/**
 * POST /api/q/[uid]/ficha
 * Crea o actualiza la ficha técnica del equipo asociado a una etiqueta QR.
 * Solo permitida con sesión iniciada de ADMIN o TECHNICIAN (el escaneo del QR
 * por un visitante sin sesión puede VER la ficha, pero no editarla).
 */
export async function POST(request: Request, { params }: { params: Promise<{ uid: string }> }) {
  const denied = await authorize("equipment:write");
  if (denied) return denied;

  const { uid } = await params;
  const label = await prisma.label.findUnique({ where: { uid } });
  if (!label) {
    return NextResponse.json({ error: "Etiqueta no encontrada." }, { status: 404 });
  }
  if (label.status === "RETIRED") {
    return NextResponse.json({ error: "Esta etiqueta fue retirada y ya no puede editarse." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = z.record(z.unknown()).safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    body = parsed.data;
  } catch {
    return NextResponse.json({ error: "Solicitud inválida (se esperaba JSON)." }, { status: 400 });
  }

  const name = cleanStr(body.name, 160);
  const category = cleanStr(body.category, 80);
  if (!name || !category) {
    return NextResponse.json({ error: "El nombre y la categoría del equipo son obligatorios." }, { status: 400 });
  }

  const rawStatus = cleanStr(body.status, 20)?.toUpperCase();
  const status: EquipmentStatus = (STATUSES as string[]).includes(rawStatus ?? "") ? (rawStatus as EquipmentStatus) : "ACTIVE";

  for (const key of ["customerId", "branchId", "siteId"]) {
    const value = body[key];
    if (value != null && value !== "" && !objectId.safeParse(value).success) return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }
  if (body.ownerEmail && !z.string().trim().email().max(160).safeParse(body.ownerEmail).success) return NextResponse.json({ error: "Correo inválido." }, { status: 400 });
  const customerId = cleanStr(body.customerId, 24);
  const branchId = cleanStr(body.branchId, 24);
  const siteId = cleanStr(body.siteId, 24);
  let selectedCustomer: { id: string; name: string; email: string; phone: string | null; branches: { id: string; sites: { id: string }[] }[] } | null = null;
  if (customerId) {
    selectedCustomer = await prisma.customer.findUnique({ where: { id: customerId }, include: { branches: { include: { sites: true } } } });
    if (!selectedCustomer) return NextResponse.json({ error: "El cliente seleccionado no existe." }, { status: 400 });
    if (branchId && !selectedCustomer.branches.some(b => b.id === branchId)) return NextResponse.json({ error: "La sucursal no pertenece al cliente seleccionado." }, { status: 400 });
    if (siteId && !selectedCustomer.branches.some(b => b.id === branchId && b.sites.some(site => site.id === siteId))) return NextResponse.json({ error: "El sitio no pertenece a la sucursal seleccionada." }, { status: 400 });
  } else if (branchId || siteId) {
    return NextResponse.json({ error: "Selecciona un cliente antes de asignar sucursal o sitio." }, { status: 400 });
  }

  const data = {
    name,
    category,
    brand: cleanStr(body.brand, 80) ?? null,
    model: cleanStr(body.model, 120) ?? null,
    serialNumber: cleanStr(body.serialNumber, 120) ?? null,
    location: cleanStr(body.location, 200) ?? null,
    installationAt: toDate(body.installationAt),
    warrantyUntil: toDate(body.warrantyUntil),
    status,
    notes: cleanStr(body.notes, 2000) ?? null,
    ownerName: selectedCustomer?.name ?? cleanStr(body.ownerName, 160) ?? null,
    ownerEmail: selectedCustomer?.email ?? cleanStr(body.ownerEmail, 160)?.toLowerCase() ?? null,
    ownerPhone: selectedCustomer?.phone ?? cleanStr(body.ownerPhone, 40) ?? null,
    customerId: selectedCustomer?.id ?? null,
    branchId: branchId ?? null,
    siteId: siteId ?? null,
  };

  // upsert sobre labelId (campo único en Equipment)
  const existingEquipment = await prisma.equipment.findUnique({ where: { labelId: label.id } });
  const equipment = await prisma.equipment.upsert({
    where: { labelId: label.id },
    update: data,
    create: { labelId: label.id, ...data },
  });

  // La etiqueta pasa a ASIGNADA cuando ya tiene equipo registrado.
  if (label.status === "AVAILABLE") {
    await prisma.label.update({ where: { id: label.id }, data: { status: "ASSIGNED" } });
  }

  return NextResponse.json({ ok: true, created: !existingEquipment, equipmentId: equipment.id });
}
