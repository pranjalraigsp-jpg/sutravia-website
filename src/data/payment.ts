export type PaymentStepIcon = 'wallet' | 'build' | 'complete';

export interface PaymentStep {
  number: string;
  title: string;
  description: string;
  icon: PaymentStepIcon;
}

export const PAYMENT_STEPS: PaymentStep[] = [
  {
    number: '01',
    title: 'Pay 40% to start',
    description: 'A 40% advance confirms your booking and starts the work.',
    icon: 'wallet',
  },
  {
    number: '02',
    title: 'We build, you review',
    description:
      'We share a preview or demo link so you can check progress and ask for changes included in your plan.',
    icon: 'build',
  },
  {
    number: '03',
    title: 'Pay the rest on completion',
    description:
      'Pay the remaining 60% when you are happy. We hand over the final files, access and live site after full payment.',
    icon: 'complete',
  },
];

// TODO: owner to confirm all payment terms, refund/cancellation rules, and GST/USD details.
export const PAYMENT_TERMS: string[] = [
  // TODO: owner to confirm, add others if needed
  'Accepted payment methods: UPI, bank transfer (TODO: owner to confirm, add others if needed)',
  // TODO: owner to write the refund / cancellation policy
  'The 40% advance is used to start the work (TODO: owner to write the refund / cancellation policy)',
  'Final files, source access, domain and hosting handover are given after full payment',
  // TODO: GST and international/USD payment details if applicable
  'Prices are in Indian Rupees (TODO: GST and international/USD payment details if applicable)',
  'Work beyond the plan (extra pages, extra customizations) is quoted separately',
];

export const REFUND_INVOICE_CHAT_REPLY = `${PAYMENT_TERMS[0]}. ${PAYMENT_TERMS[1]}. ${PAYMENT_TERMS[3]}. Please share your details and the founder will confirm this for you.`;
