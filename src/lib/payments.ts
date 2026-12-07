import "server-only";

/**
 * Платіжний шар. Етап 1 — заглушка "stub": поповнення одразу успішне.
 * Після вибору ФОП тут з'явиться реальний провайдер (plata by mono / LiqPay / MAIB / Stripe)
 * з тим самим інтерфейсом: createPayment → редирект на сторінку банку → callback → completeTopup.
 */
export type PaymentIntent = { provider: string; ref: string; redirectUrl: string | null };

export async function createPayment(opts: { amountCents: number; txId: string }): Promise<PaymentIntent> {
  const provider = process.env.PAYMENT_PROVIDER ?? "stub";
  if (provider === "stub") {
    return { provider: "stub", ref: `stub-${opts.txId}-${Date.now()}`, redirectUrl: null };
  }
  throw new Error(`Payment provider "${provider}" is not configured yet`);
}
