import crypto from 'node:crypto';
import type { AppConfig } from '../config/env.js';
import type { ValidatedWhatsAppEnquiry } from '../schemas/whatsappEnquiry.schema.js';
import {
  createInMemoryDuplicateDetector,
  DuplicateLeadError,
  type DuplicateDetector,
} from './leads.service.js';

export class WebhookConfigurationError extends Error {
  public readonly statusCode = 503;
  constructor() {
    super('WhatsApp notification webhook is not configured.');
    this.name = 'WebhookConfigurationError';
  }
}

export class WebhookDeliveryError extends Error {
  public readonly statusCode = 502;
  constructor(message = 'WhatsApp notification delivery failed.') {
    super(message);
    this.name = 'WebhookDeliveryError';
  }
}

export function formatWhatsAppEnquiryMessage(
  enquiry: ValidatedWhatsAppEnquiry
): string {
  const additional = enquiry.additionalMessage.trim() || 'None provided';

  return [
    'NEW CLIENT ENQUIRY – SUTRVIA',
    '',
    'CUSTOMER INFORMATION:',
    `Name: ${enquiry.name}`,
    `WhatsApp Number: ${enquiry.phone}`,
    `Email: ${enquiry.email}`,
    '',
    'SERVICE DETAILS:',
    `Selected Service: ${enquiry.selectedService}`,
    `Selected Package: ${enquiry.selectedPackage}`,
    `Selected Price: ${enquiry.selectedPrice}`,
    '',
    'PROJECT REQUIREMENTS:',
    enquiry.projectRequirements,
    '',
    'ADDITIONAL MESSAGE:',
    additional,
    '',
    'SUBMISSION DETAILS:',
    `Date: ${enquiry.submittedDate}`,
    `Time: ${enquiry.submittedTime}`,
    '',
    'Status: New Enquiry',
  ].join('\n');
}

export interface WhatsAppWebhookDispatchInput {
  enquiry: ValidatedWhatsAppEnquiry;
  formattedMessage: string;
  recipientNumber: string;
  requestId: string;
  webhookUrl: string;
  webhookSecret: string;
}

export type WhatsAppWebhookSender = (
  input: WhatsAppWebhookDispatchInput
) => Promise<{ delivered: boolean; messageId?: string }>;

export function createDefaultWhatsAppWebhookSender(
  timeoutMs = 10_000
): WhatsAppWebhookSender {
  return async (input) => {
    const bodyObject = {
      event: 'sutravia.contact_enquiry',
      recipientNumber: input.recipientNumber,
      formattedMessage: input.formattedMessage,
      enquiry: {
        name: input.enquiry.name,
        whatsappNumber: input.enquiry.phone,
        countryCode: input.enquiry.countryCode,
        email: input.enquiry.email,
        selectedService: input.enquiry.selectedService,
        selectedPackage: input.enquiry.selectedPackage,
        selectedPrice: input.enquiry.selectedPrice,
        projectRequirements: input.enquiry.projectRequirements,
        additionalMessage: input.enquiry.additionalMessage || 'None provided',
        submittedDate: input.enquiry.submittedDate,
        submittedTime: input.enquiry.submittedTime,
        status: 'New Enquiry',
      },
      // Ordered parameters matching Meta Utility template `sutravia_new_enquiry_alert`
      templateParameters: [
        input.enquiry.name,
        input.enquiry.phone,
        input.enquiry.email,
        input.enquiry.selectedService,
        input.enquiry.selectedPackage,
        input.enquiry.selectedPrice,
        input.enquiry.projectRequirements,
        input.enquiry.additionalMessage || 'None provided',
        input.enquiry.submittedDate,
        input.enquiry.submittedTime,
      ],
    };

    const rawBody = JSON.stringify(bodyObject);
    const signature = crypto
      .createHmac('sha256', input.webhookSecret)
      .update(rawBody)
      .digest('hex');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(input.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-request-id': input.requestId,
          'x-sutravia-webhook-secret': input.webhookSecret,
          'x-sutravia-signature-256': `sha256=${signature}`,
        },
        body: rawBody,
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => ({}))) as {
        delivered?: unknown;
        messageId?: unknown;
        error?: unknown;
      };

      if (!res.ok || data.delivered !== true) {
        return { delivered: false };
      }

      return {
        delivered: true,
        messageId: typeof data.messageId === 'string' ? data.messageId : undefined,
      };
    } catch {
      return { delivered: false };
    } finally {
      clearTimeout(timer);
    }
  };
}

function computeEnquiryFingerprint(enquiry: ValidatedWhatsAppEnquiry): string {
  const raw = [
    enquiry.email,
    enquiry.phone,
    enquiry.selectedService,
    enquiry.selectedPackage,
    enquiry.projectRequirements.slice(0, 200),
  ].join('|');
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function createWhatsAppEnquiryService(
  config: AppConfig,
  sender: WhatsAppWebhookSender = createDefaultWhatsAppWebhookSender(),
  duplicates: DuplicateDetector = createInMemoryDuplicateDetector()
) {
  return {
    async submitEnquiry(
      enquiry: ValidatedWhatsAppEnquiry,
      requestId: string
    ): Promise<{ delivered: true }> {
      if (!config.n8nWebhookUrl || !config.whatsappRecipientNumber) {
        throw new WebhookConfigurationError();
      }

      const fp = computeEnquiryFingerprint(enquiry);
      if (duplicates.isDuplicate(fp)) {
        throw new DuplicateLeadError();
      }

      const formattedMessage = formatWhatsAppEnquiryMessage(enquiry);
      const result = await sender({
        enquiry,
        formattedMessage,
        recipientNumber: config.whatsappRecipientNumber,
        requestId,
        webhookUrl: config.n8nWebhookUrl,
        webhookSecret: config.n8nWebhookSecret,
      });

      if (!result.delivered) {
        throw new WebhookDeliveryError(
          'Unable to confirm WhatsApp delivery through n8n. Please try again in a moment.'
        );
      }

      duplicates.record(fp);
      return { delivered: true };
    },
  };
}

export type WhatsAppEnquiryService = ReturnType<
  typeof createWhatsAppEnquiryService
>;
