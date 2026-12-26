import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { z } from 'zod';

function collapseSpaces(val: string): string {
  return val.trim().replace(/\s+/g, ' ');
}

export const leadPayloadSchema = z
  .object({
    name: z
      .string()
      .transform(collapseSpaces)
      .refine((v) => v.length >= 2 && v.length <= 100, {
        message: 'Name must be between 2 and 100 characters.',
      }),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, 'Email must not exceed 254 characters.')
      .email('Please enter a valid email address.'),
    phone: z
      .union([z.string(), z.null()])
      .optional()
      .transform((raw) => (typeof raw === 'string' ? raw.trim() : ''))
      .transform((val, ctx): string | null => {
        if (!val) return null;
        const parsed = parsePhoneNumberFromString(val);
        if (!parsed || !parsed.isValid()) {
          ctx.addIssue({
            code: 'custom',
            message: 'Enter a valid phone number with country code (e.g. +919876543210).',
          });
          return z.NEVER;
        }
        return parsed.number;
      }),
    message: z
      .string()
      .optional()
      .default('')
      .transform((v) => v.trim())
      .refine((v) => v.length <= 2000, {
        message: 'Message must not exceed 2000 characters.',
      }),
    source: z
      .enum(['welcome-gate', 'contact-form', 'book-button', 'chatbot'])
      .optional()
      .default('contact-form'),
    website: z.string().max(200).optional().default(''),
    captchaToken: z
      .string()
      .trim()
      .min(1, 'Please complete the security verification.')
      .max(4096),
  })
  .strict();

export type ValidatedLeadInput = z.infer<typeof leadPayloadSchema>;
