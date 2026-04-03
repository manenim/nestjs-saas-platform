import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { ListAuditDto } from 'src/modules/audit/dto/list-audit.dto';
import { AuditLog, AuditLogDocument } from 'src/modules/audit/schemas/audit-log.schema';

interface AuditEvent {
  tenantId: string;
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  ip: string;
  userAgent: string;
}

@Injectable()
export class AuditService {
  constructor(@InjectModel(AuditLog.name) private readonly auditModel: Model<AuditLogDocument>) {}

  /** Persists audit event asynchronously without blocking request lifecycle. */
  log(event: AuditEvent): void {
    void this.auditModel.create({ ...event });
  }

  /** Lists tenant audit logs with optional filtering and pagination. */
  async list(tenantId: string, dto: ListAuditDto) {
    const page = Number(dto.page ?? 1);
    const pageSize = Number(dto.pageSize ?? 25);

    const query: { tenantId: string; action?: string } = { tenantId };
    if (dto.action) {
      query.action = dto.action;
    }

    const [items, total] = await Promise.all([
      this.auditModel
        .find(query)
        .sort({ timestamp: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean()
        .exec(),
      this.auditModel.countDocuments(query),
    ]);

    return {
      items,
      pagination: {
        page,
        pageSize,
        total,
      },
    };
  }

  /** Returns one audit event by id. */
  async getById(id: string) {
    return this.auditModel.findById(id).lean().exec();
  }
}
