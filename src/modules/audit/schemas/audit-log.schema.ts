import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ collection: 'audit_logs', timestamps: { createdAt: 'timestamp', updatedAt: false } })
export class AuditLog {
  @Prop({ required: true })
  tenantId!: string;

  @Prop({ required: true })
  userId!: string;

  @Prop({ required: true })
  action!: string;

  @Prop({ required: true })
  resource!: string;

  @Prop({ required: true })
  resourceId!: string;

  @Prop({ type: Object, required: false })
  before?: Record<string, unknown>;

  @Prop({ type: Object, required: false })
  after?: Record<string, unknown>;

  @Prop({ required: true })
  ip!: string;

  @Prop({ required: true })
  userAgent!: string;

  @Prop()
  timestamp?: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
