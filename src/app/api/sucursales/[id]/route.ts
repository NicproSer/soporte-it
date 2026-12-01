import { NextResponse } from "next/server";
import { authorize } from "@/lib/permissions";
import { branchSchema, objectId } from "@/lib/validation";
import { prisma } from "@/lib/prisma";


export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await authorize("customers:write");
  if (denied) return denied;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  try {
    const parsed = branchSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Datos de sucursal inválidos." }, { status: 400 });
    const body = parsed.data;
    const name = body.name;
    const sucursal = await prisma.branch.update({ where: { id }, data: {
      name,
      contactName: String(body.contactName ?? "").trim() || null,
      contactEmail: String(body.contactEmail ?? "").trim().toLowerCase() || null,
      contactPhone: String(body.contactPhone ?? "").trim() || null,
    } });
    return NextResponse.json({ sucursal });
  } catch {
    return NextResponse.json({ error: "No se pudo actualizar la sucursal." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await authorize("customers:write");
  if (denied) return denied;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  try {
    const branch = await prisma.branch.findUnique({ where: { id }, include: { sites: true } });
    if (!branch) return NextResponse.json({ error: "La sucursal no existe." }, { status: 404 });
    const siteIds = branch.sites.map((site) => site.id);
    const equipmentCount = await prisma.equipment.count({ where: { OR: [{ branchId: id }, ...(siteIds.length ? [{ siteId: { in: siteIds } }] : [])] } });
    if (equipmentCount > 0) return NextResponse.json({ error: "No se puede eliminar esta sucursal porque tiene equipos asociados. Reasigna esos equipos primero." }, { status: 409 });
    await prisma.site.deleteMany({ where: { branchId: id } });
    await prisma.branch.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo eliminar la sucursal." }, { status: 400 });
  }
}
