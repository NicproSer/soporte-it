import { NextResponse } from "next/server";
import { authorize } from "@/lib/permissions";
import { customerSchema } from "@/lib/validation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";


export async function GET() {
  const denied = await authorize("customers:read");
  if (denied) return denied;
  const clientes = await prisma.customer.findMany({
    orderBy: { name: "asc" },
    include: {
      branches: {
        orderBy: { name: "asc" },
        include: {
          equipment: {
            select: {
              id: true,
              name: true,
              category: true,
              brand: true,
              model: true,
              serialNumber: true,
              status: true,
              location: true,
              siteId: true,
              label: { select: { uid: true } },
            },
          },
          sites: {
            orderBy: { name: "asc" },
            include: {
              equipment: {
                select: {
                  id: true,
                  name: true,
                  category: true,
                  brand: true,
                  model: true,
                  serialNumber: true,
                  status: true,
                  location: true,
                  siteId: true,
                  label: { select: { uid: true } },
                },
              },
            },
          },
        },
      },
      equipment: {
        select: { id: true, name: true, location: true, branchId: true, siteId: true },
      },
    },
  });
  return NextResponse.json({ clientes });
}

export async function POST(request: Request) {
  const denied = await authorize("customers:write");
  if (denied) return denied;
  try {
    const parsed = customerSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Nombre, correo o teléfono inválido." }, { status: 400 });
    const { name, email, phone } = parsed.data;
    const customer = await prisma.customer.create({ data: { name, email, phone: phone || null } });
    return NextResponse.json({ cliente: customer }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo crear el cliente." }, { status: 400 });
  }
}
