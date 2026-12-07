import "server-only";

/**
 * Відправлення SMS. На етапі 1 — провайдер "console": код пишеться в лог сервера
 * і показується на екрані входу (тільки поки SMS_PROVIDER=console).
 * Реальний провайдер (локальний шлюз MD/UA або Twilio) додається тут.
 */
export async function sendSms(phone: string, text: string) {
  const provider = process.env.SMS_PROVIDER ?? "console";
  if (provider === "console") {
    console.log(`[SMS → ${phone}] ${text}`);
    return { ok: true, devVisible: true };
  }
  throw new Error(`SMS provider "${provider}" is not configured yet`);
}
