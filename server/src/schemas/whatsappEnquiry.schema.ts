import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { z } from 'zod';

function sanitizeSingleLine(val: string): string {
  return Array.from(val)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      return code < 32 || code === 127 ? ' ' : ch;
    })
    .join('')
    .trim()
    .replace(/\s+/g, ' ');
}

function sanitizeMultiline(val: string): string {
  return Array.from(val)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
    })
    .join('')
    .trim();
}

export const whatsappEnquirySchema = z
  .object({
    name: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((v) => v.length >= 2 && v.length <= 100, {
        message: 'Name must be between 2 and 100 characters.',
      }),
    countryCode: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((v) => /^\+[1-9]\d{0,3}$/.test(v), {
        message: 'Invalid country code.',
      }),
    phone: z
      .string()
      .transform((v) => v.trim())
      .transform((val, ctx): string => {
        const parsed = parsePhoneNumberFromString(val);
        if (!parsed || !parsed.isValid()) {
          ctx.addIssue({
            code: 'custom',
            message:
              'Enter a valid WhatsApp / mobile number including country code.',
          });
          return z.NEVER;
        }
        return parsed.number;
      }),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, 'Email must not exceed 254 characters.')
      .email('Please enter a valid email address.'),
    selectedService: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((v) => v.length >= 2 && v.length <= 120, {
        message: 'Please select a valid service.',
      }),
    selectedPackage: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((v) => v.length >= 2 && v.length <= 120, {
        message: 'Please select a valid package.',
      }),
    selectedPrice: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((v) => v.length >= 2 && v.length <= 160, {
        message: 'Selected pricing summary is required.',
      }),
    projectRequirements: z
      .string()
      .transform(sanitizeMultiline)
      .refine((v) => v.length >= 10 && v.length <= 1500, {
        message: 'Project requirements must be between 10 and 1500 characters.',
      }),
    additionalMessage: z
      .string()
      .optional()
      .default('')
      .transform(sanitizeMultiline)
      .refine((v) => v.length <= 1000, {
        message: 'Additional message must not exceed 1000 characters.',
      }),
    submittedDate: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((v) => v.length >= 4 && v.length <= 40, {
        message: 'Invalid submission date.',
      }),
    submittedTime: z
      .string()
      .transform(sanitizeSingleLine)
      .refine((v) => v.length >= 4 && v.length <= 40, {
        message: 'Invalid submission time.',
      }),
    website: z.string().max(200).optional().default(''),
    captchaToken: z
      .string()
      .trim()
      .min(1, 'Please complete the security verification.')
      .max(4096),
  })
  .strict();

export type ValidatedWhatsAppEnquiry = z.infer<typeof whatsappEnquirySchema>;
