import "server-only";
import { getSession, type SessionPayload } from "@/lib/auth";
import { NextResponse } from "next/server";

export type Permission = "customers:read" | "customers:write" | "equipment:write";
export function hasPermission(session: SessionPayload | null, permission: Permission): boolean {
  return session?.role === "ADMIN" || (session?.role === "TECHNICIAN" && permission !== "customers:write");
}
export async function authorize(permission: Permission) {
  const session = await getSession();
  if (!session || !hasPermission(session, permission)) {
    return NextResponse.json({ error: "No autorizado." }, { status: session ? 403 : 401 });
  }
  return null;
}
