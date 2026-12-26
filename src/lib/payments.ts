export interface AdvancePaymentInput {
  plan: string;
  price: number;
  advance: number;
  balance: number;
  currency: 'INR';
  paymentLink?: string;
}

export interface AdvancePaymentResult {
  openedExternalLink: boolean;
}

// TODO: Connect Razorpay, Cashfree, or a UPI payment link here.
// IMPORTANT: A payment gateway requires a SERVER to create orders and verify signatures,
// so NEVER put secret API keys (e.g. Razorpay Key Secret) in front-end code.
// Front-end code should only open public payment links or use public key IDs.
export async function startAdvancePayment(
  input: AdvancePaymentInput
): Promise<AdvancePaymentResult> {
  if (input.paymentLink && input.paymentLink.trim()) {
    window.open(input.paymentLink.trim(), '_blank', 'noopener,noreferrer');
    return { openedExternalLink: true };
  }

  console.info('[Sutravia Advance Payment Initiated]', {
    plan: input.plan,
    price: input.price,
    advance: input.advance,
    balance: input.balance,
    currency: input.currency,
  });

  return { openedExternalLink: false };
}
