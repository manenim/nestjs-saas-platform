import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'stripe_webhook_events', schema: 'public' })
export class StripeWebhookEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  stripeEventId!: string;

  @Column({ type: 'varchar', length: 255 })
  eventType!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  tenantId!: string | null;

  @Column({ type: 'boolean', default: true })
  processed!: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  processedAt!: Date;
}
