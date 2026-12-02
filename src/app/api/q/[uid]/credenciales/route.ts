import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { encryptEquipment, decryptEquipment } from "@/lib/equipment-encryption";
import { compare } from "bcryptjs";
import { z } from "zod";
export const dynamic = "force-dynamic";
const secret = z.object({
  username: z.string().max(200),
  password: z.string().max(1024),
  bitlocker: z.enum(["YES", "NO", "UNKNOWN"]),
  recoveryId: z.string().max(100),
  recoveryKey: z.string().max(55),
}).refine(v => v.bitlocker === "YES" ? (!v.recoveryKey || /^\d{6}(-\d{6}){7}$/.test(v.recoveryKey)) : !v.recoveryKey && !v.recoveryId, "Datos BitLocker inválidos.");
const schema = z.object({ adminPassword: z.string().min(1).max(1024), action: z.enum(["read", "write"]), secret: secret.optional() });
function reply(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: Request, {params}: {params: Promise<{uid:string}>}) {
  let stage = "session";
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") return reply({error:"No autorizado."}, session ? 403 : 401);
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return reply({error:"Datos inválidos."},400);
    stage = "rate-limit";
    const limited = await rateLimit("credential-reauth", session.sub, 10, 900);
    if (limited) return limited;
    stage = "reauth";
    const user = await prisma.user.findUnique({where:{id:session.sub},select:{passwordHash:true,role:true,mustChangePassword:true}});
    if (!user || user.role !== "ADMIN" || user.mustChangePassword || !(await compare(parsed.data.adminPassword,user.passwordHash))) return reply({error:"No se pudo confirmar tu identidad."},403);
    const {uid} = await params;
    stage = "equipment";
    const label = await prisma.label.findUnique({where:{uid},select:{status:true,equipment:{select:{id:true}}}});
    if (!label?.equipment || label.status === "RETIRED") return reply({error:"Equipo no disponible."},404);
    const id = label.equipment.id;
    if (parsed.data.action === "write") {
      if (!parsed.data.secret) return reply({error:"Datos requeridos."},400);
      stage = "encrypt";
      const encrypted = encryptEquipment(id,parsed.data.secret);
      stage = "write-transaction";
      await prisma.$transaction([
        prisma.equipmentSecret.upsert({where:{id},create:{id,encrypted},update:{encrypted}}),
        prisma.credentialAudit.create({data:{equipmentId:id,actorId:session.sub,action:"WRITE"}})
      ]);
      return reply({ok:true});
    }
    stage = "read-storage";
    const stored = await prisma.equipmentSecret.findUnique({where:{id}});
    stage = "decrypt";
    const value = stored ? decryptEquipment(id,stored.encrypted) : null;
    stage = "read-audit";
    await prisma.credentialAudit.create({data:{equipmentId:id,actorId:session.sub,action:"READ"}});
    return reply({secret:value});
  } catch (error) {
    console.error("[credentials]", { stage, type: error instanceof Error ? error.name : "Unknown", code: error && typeof error === "object" && "code" in error && typeof error.code === "string" && /^P\d{4}$/.test(error.code) ? error.code : undefined });
    return reply({error:"No se pudo completar la operación de seguridad."},500);
  }
}
