import { z } from "zod";

const serverEnvSchema = z.object({
  TURSO_CONNECTION_URL: z.string().min(1).default("file:local.db"),
  TURSO_AUTH_TOKEN: z.string().optional(),
  AUTH_SECRET: z
    .string()
    .min(16)
    .default("dev-only-secret-change-in-production-32bytes"),
  AUTH_URL: z.string().url().optional(),
  STORAGE_PROVIDER: z.enum(["local", "s3"]).default("local"),
  LOCAL_STORAGE_DIR: z.string().min(1).default("./storage"),
  OPENAI_API_KEY: z.string().optional(),
  IMAGE_GEN_PROVIDER: z.string().optional(),
  IMAGE_GEN_API_KEY: z.string().optional(),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid server environment configuration: ${parsed.error.message}`,
    );
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isImageGenerationConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.IMAGE_GEN_PROVIDER && env.IMAGE_GEN_API_KEY);
}
