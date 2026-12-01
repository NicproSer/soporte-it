import { z } from "zod";
export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Identificador inválido.");
export const customerSchema = z.object({
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email("Correo inválido.").max(160).transform(v => v.toLowerCase()),
  phone: z.string().trim().max(40).nullish(),
});
export const branchSchema = z.object({
  name: z.string().trim().min(1).max(160),
  contactName: z.string().trim().max(160).nullish(),
  contactEmail: z.string().trim().max(160).refine(v => !v || z.string().email().safeParse(v).success, "Correo inválido.").nullish(),
  contactPhone: z.string().trim().max(40).nullish(),
});
