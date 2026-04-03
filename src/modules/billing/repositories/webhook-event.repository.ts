import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { StripeWebhookEventEntity } from 'src/modules/billing/entities/webhook-event.entity';

@Injectable()
export class WebhookEventRepository {
  constructor(
    @InjectRepository(StripeWebhookEventEntity)
    private readonly repository: Repository<StripeWebhookEventEntity>,
  ) {}

  async findByStripeEventId(stripeEventId: string): Promise<StripeWebhookEventEntity | null> {
    return this.repository.findOne({ where: { stripeEventId } });
  }

  async createProcessedEvent(payload: {
    stripeEventId: string;
    eventType: string;
    tenantId: string | null;
  }): Promise<StripeWebhookEventEntity> {
    return this.repository.save(
      this.repository.create({
        stripeEventId: payload.stripeEventId,
        eventType: payload.eventType,
        tenantId: payload.tenantId,
        processed: true,
      }),
    );
  }
}
