import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

// Fixed windows shared across server instances; atomic conditional increments.
export async function rateLimit(scope: string, key: string, limit: number, seconds: number) {
  const now = Date.now();
  const window = Math.floor(now / (seconds * 1000));
  const expiresAt = new Date((window + 1) * seconds * 1000);
  const id = createHash("sha256").update(JSON.stringify([scope, key, window])).digest("hex");
  try {
    await prisma.rateLimitBucket.create({ data: { id, count: 1, expiresAt } });
    return null;
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
  }
  const result = await prisma.rateLimitBucket.updateMany({ where: { id, count: { lt: limit } }, data: { count: { increment: 1 } } });
  if (result.count) return null;
  return NextResponse.json({ error: "Demasiadas solicitudes. Inténtalo más tarde." }, {
    status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil((expiresAt.getTime() - now) / 1000))) },
  });
}
