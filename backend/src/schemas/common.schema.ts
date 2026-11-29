import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();

export const idParamsSchema = z.object({
  id: uuidSchema
}).strict();

export const timestampSchema = z.string().datetime({
  offset: true
});

export const organizationNameSchema = z
  .string()
  .trim()
  .min(2)
  .max(120);

export const deviceNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(100);

export const emailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());

export const paginationQuerySchema = paginationSchema;

export type Pagination = z.infer<typeof paginationSchema>;
export type IdParams = z.infer<typeof idParamsSchema>;
export type OrganizationName = z.infer<
  typeof organizationNameSchema
>;
