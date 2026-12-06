import { z } from 'zod';

const googleProfileSchema = z
  .object({
    email: z.string().email(),
    email_verified: z.boolean(),
  })
  .passthrough();

export function getVerifiedGoogleEmail(profile: unknown): string | null {
  const parsed = googleProfileSchema.safeParse(profile);
  if (!parsed.success || parsed.data.email_verified !== true) return null;
  return parsed.data.email.trim().toLowerCase();
}
