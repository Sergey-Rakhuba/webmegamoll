import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Відправка SMS. Зараз підтримується лише провайдер "console":
 * код пишеться в лог сервера (для розробки).
 * Реального провайдера (Twilio, місцевий SMS-шлюз) підключимо окремо.
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(private readonly config: ConfigService) {}

  async send(phone: string, text: string): Promise<void> {
    const provider = this.config.get<string>('SMS_PROVIDER', 'console');
    if (provider === 'console') {
      this.logger.log(`SMS -> ${phone}: ${text}`);
      return;
    }
    throw new Error(`SMS provider "${provider}" is not configured`);
  }
}
