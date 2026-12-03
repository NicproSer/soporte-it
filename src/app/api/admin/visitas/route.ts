import { after, NextResponse } from "next/server";

export const maxDuration = 60;
import crypto from "node:crypto";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendProposalToClientEmail, sendAdminAcceptedClientDateEmail } from "@/lib/mail";

const schema = z.object({
  visitId: z.string().regex(/^[a-f0-9]{24}$/i),
  proposedDate: z.coerce.date().refine((d) => d.getTime() > Date.now() - 60_000, "La fecha propuesta debe ser futura."),
  message: z.string().trim().max(500).optional(),
});

/** El administrador propone un día/hora; se envía correo al cliente con opciones aceptar/rechazar/proponer. */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !["ADMIN","TECHNICIAN"].includes(session.role)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datos inválidos." }, { status: 400 });
    }
    const { visitId, proposedDate, message } = parsed.data;

    const visit = await prisma.visitRequest.findUnique({ where: { id: visitId },include:{equipment:{include:{branch:true}}} });
    if (!visit) return NextResponse.json({ error: "Solicitud no encontrada." }, { status: 404 });
    if(session.role==="TECHNICIAN" && visit.assignedToId!==session.sub)return NextResponse.json({error:"Visita no asignada."},{status:403});
    if (!["PENDING","PROPOSED","RESCHEDULE_REQUESTED"].includes(visit.status)) {
      return NextResponse.json({ error: "Esta solicitud ya está cerrada." }, { status: 409 });
    }

    // Tokens únicos para los botones del correo del cliente.
    const acceptToken = crypto.randomBytes(24).toString("hex");
    const rejectToken = crypto.randomBytes(24).toString("hex");
    const proposeToken = crypto.randomBytes(24).toString("hex");

    const claimed = await prisma.visitRequest.updateMany({
      where: { id: visitId,status:visit.status,updatedAt:visit.updatedAt,...(session.role==="TECHNICIAN"?{assignedToId:session.sub}:{}) },
      data: {
        proposedDate,
        proposedMessage: message || null,
        status: "PROPOSED",
        acceptToken,
        rejectToken,
        proposeToken,
        tokenExpiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000), // 30 días
      },
    });

    if(claimed.count!==1)return NextResponse.json({error:"La solicitud cambió. Actualiza el panel."},{status:409});
    const updated=visit;
    // El estado PROPOSED ya quedó guardado en la BD. El correo al cliente se
    // envía EN SEGUNDO PLANO para que la petición no quede esperando a Gmail
    // (causa típica de los errores 504 cuando el SMTP responde lento).
    let emailSent = false;
    let emailError: string | undefined;
    after(() => sendProposalToClientEmail({
      id: updated.id,
      customerName: updated.equipment?.branch?.contactEmail ? updated.equipment.branch.contactName || updated.customerName : updated.contactName || updated.customerName,
      customerEmail: updated.equipment?.branch?.contactEmail || updated.contactEmail || updated.customerEmail,
      proposedDate,
      proposedMessage: message,
      acceptToken,
      rejectToken,
      proposeToken,
    })
      .then(() => console.log(`[admin/visitas] propuesta enviada por correo a ${updated.customerEmail}`))
      .catch((e) => {
        console.error("[admin/visitas] error enviando propuesta:", e);
        // Si falla, marcamos la solicitud para reenvío desde el dashboard.
        prisma.visitRequest
          .update({ where: { id: visitId }, data: { proposalEmailFailed: true } })
          .catch(() => undefined);
      }));
    emailSent = true; // entregado al mailer en background

    return NextResponse.json({ ok: true, emailSent, emailError });
  } catch (e) {
    console.error("[admin/visitas] error:", e);
    return NextResponse.json({ error: "No se pudo registrar la propuesta." }, { status: 500 });
  }
}

const acceptSchema = z.object({ visitId: z.string().regex(/^[a-f0-9]{24}$/i), expectedDate:z.string().datetime().optional() });

/** El admin/técnico ACEPTA la fecha que propuso el cliente: la visita pasa a
 *  CONFIRMADA en ese día, queda registrado quién aceptó y se avisa al cliente. */
export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !["ADMIN", "TECHNICIAN"].includes(session.role)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const parsed = acceptSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    const { visitId } = parsed.data;

    const visit = await prisma.visitRequest.findUnique({ where: { id: visitId },include:{equipment:{include:{branch:true}}} });
    if (!visit) return NextResponse.json({ error: "Solicitud no encontrada." }, { status: 404 });
    const dateToConfirm = visit.status === "AWAITING_CONFIRMATION"
      ? visit.proposedDate
      : visit.status === "RESCHEDULE_REQUESTED"
        ? visit.customerSuggestedDate
        : visit.status === "PENDING" ? visit.preferredDate : null;
    if (session.role === "TECHNICIAN" && visit.assignedToId !== session.sub) {
      return NextResponse.json({ error: "Esta visita no está asignada a tu usuario." }, { status: 403 });
    }
    if(parsed.data.expectedDate && dateToConfirm?.getTime()!==Date.parse(parsed.data.expectedDate))return NextResponse.json({error:"El horario cambió. Actualiza el panel."},{status:409});
    if (!dateToConfirm || dateToConfirm.getTime()<Date.now()) {
      return NextResponse.json({ error: "No hay una fecha aceptada o sugerida pendiente de confirmar." }, { status: 409 });
    }
    if (["CONFIRMED", "COMPLETED", "CANCELLED", "REJECTED"].includes(visit.status)) {
      return NextResponse.json({ error: "Esta solicitud ya está cerrada." }, { status: 409 });
    }

    const claimed = await prisma.visitRequest.updateMany({
      where: {
        id: visitId,
        status: visit.status,
        updatedAt:visit.updatedAt,
        ...(session.role === "TECHNICIAN" ? { assignedToId: session.sub } : {}),
      },
      data: {
        status: "CONFIRMED",
        // La fecha del cliente pasa a ser la fecha oficial de la visita.
        proposedDate: dateToConfirm,
        assignedToId:visit.assignedToId??session.sub,
        assignedAt:visit.assignedAt??new Date(),
        acceptedById: session.sub,
        acceptedAt: new Date(),
        // Los enlaces de respuesta del correo anterior dejan de ser válidos.
        acceptToken: null,
        rejectToken: null,
        proposeToken: null,
        tokenExpiresAt:null,
        responseTokenHash:null,
      },
    });
    if (claimed.count !== 1) {
      return NextResponse.json({ error: "La visita ya fue modificada o confirmada por otro usuario. Actualiza el panel." }, { status: 409 });
    }

    after(() => sendAdminAcceptedClientDateEmail({
      id: visit.id,
      customerName: visit.equipment?.branch?.contactEmail ? visit.equipment.branch.contactName || visit.customerName : visit.contactName || visit.customerName,
      customerEmail: visit.equipment?.branch?.contactEmail || visit.contactEmail || visit.customerEmail,
      confirmedDate: dateToConfirm,
    })
      .then(() => console.log(`[admin/visitas] confirmación enviada a ${visit.customerEmail}`))
      .catch((e) => console.error("[admin/visitas] error enviando confirmación:", e)));

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[admin/visitas] error confirmando visita:", e);
    return NextResponse.json({ error: "No se pudo confirmar la visita." }, { status: 500 });
  }
}
