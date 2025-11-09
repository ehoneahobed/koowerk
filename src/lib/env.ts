import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string(),
  BETTER_AUTH_URL: z.url(),
  RESEND_API_KEY: z.string(),
  SENDER_EMAIL_ADDRESS: z.email(),
  POLAR_ACCESS_TOKEN: z.string().optional(),
  POLAR_PRO_PRODUCT_ID: z.string().optional(),
  POLAR_PREMIUM_PRODUCT_ID: z.string().optional(),
  POLAR_WEBHOOK_SECRET: z.string().optional(),
});

export const env = envSchema.parse(process.env);
