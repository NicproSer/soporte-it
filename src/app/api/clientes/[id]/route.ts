import { NextResponse } from "next/server";
import { authorize } from "@/lib/permissions";
import { customerSchema, objectId } from "@/lib/validation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await authorize("customers:write");
  if (denied) return denied;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  try {
    const parsed = customerSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Nombre, correo o teléfono inválido." }, { status: 400 });
    const { name, email, phone } = parsed.data;
    const cliente = await prisma.customer.update({ where: { id }, data: { name, email, phone: phone || null } });
    return NextResponse.json({ cliente });
  } catch {
    return NextResponse.json({ error: "No se pudo actualizar el cliente." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await authorize("customers:write");
  if (denied) return denied;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  try {
    const customer = await prisma.customer.findUnique({ where: { id }, include: { branches: { include: { sites: true } } } });
    if (!customer) return NextResponse.json({ error: "El cliente no existe." }, { status: 404 });
    const branchIds = customer.branches.map((branch) => branch.id);
    const siteIds = customer.branches.flatMap((branch) => branch.sites.map((site) => site.id));
    const equipmentCount = await prisma.equipment.count({ where: { OR: [{ customerId: id }, ...(branchIds.length ? [{ branchId: { in: branchIds } }] : []), ...(siteIds.length ? [{ siteId: { in: siteIds } }] : [])] } });
    if (equipmentCount > 0) return NextResponse.json({ error: "No se puede eliminar este cliente porque tiene equipos asociados. Reasigna esos equipos primero." }, { status: 409 });
    await prisma.site.deleteMany({ where: { branchId: { in: branchIds } } });
    await prisma.branch.deleteMany({ where: { customerId: id } });
    await prisma.customer.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo eliminar el cliente." }, { status: 400 });
  }
}
