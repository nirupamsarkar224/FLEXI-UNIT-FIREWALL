import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((value) => value.toLowerCase()),

  password: z
    .string()
    .min(1)
    .max(1024),

  organizationId: z
    .string()
    .uuid()
}).strict();

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1)
    .max(1024),

  newPassword: z
    .string()
    .min(12)
    .max(1024)
    .refine(
      (value) => !/^\s+$/.test(value),
      "Password cannot contain only whitespace."
    )
}).strict().refine(
  (value) => value.currentPassword !== value.newPassword,
  {
    message: "New password must differ from current password.",
    path: ["newPassword"]
  }
);

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<
  typeof changePasswordSchema
>;
