import { z } from "zod";

const booleanSchema = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),

    HOST: z.string().min(1).default("0.0.0.0"),

    PORT: z.coerce
      .number()
      .int()
      .min(1)
      .max(65535)
      .default(8080),

    DATABASE_URL: z
      .string()
      .url()
      .optional(),

    DATABASE_SSL: booleanSchema
  })
  .superRefine((value, context) => {
    if (
      value.NODE_ENV === "production" &&
      !value.DATABASE_URL
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DATABASE_URL"],
        message: "DATABASE_URL is required in production."
      });
    }

    if (
      value.DATABASE_URL &&
      !value.DATABASE_URL.startsWith("postgres://") &&
      !value.DATABASE_URL.startsWith("postgresql://")
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DATABASE_URL"],
        message: "DATABASE_URL must use PostgreSQL."
      });
    }
  });

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid server configuration:");

  for (const issue of result.error.issues) {
    console.error(`${issue.path.join(".")}: ${issue.message}`);
  }

  throw new Error("Server configuration validation failed.");
}

export const config = Object.freeze({
  environment: result.data.NODE_ENV,
  host: result.data.HOST,
  port: result.data.PORT,
  databaseUrl: result.data.DATABASE_URL,
  databaseSsl: result.data.DATABASE_SSL
});

export type ServerConfig = typeof config;
