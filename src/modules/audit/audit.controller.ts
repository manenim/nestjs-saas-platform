import { Controller, Get, Headers, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ListAuditDto } from 'src/modules/audit/dto/list-audit.dto';
import { AuditService } from 'src/modules/audit/audit.service';

@ApiTags('audit')
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'List tenant audit logs' })
  list(@Headers('x-tenant-id') tenantId: string, @Query() query: ListAuditDto) {
    return this.auditService.list(tenantId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get audit log entry by ID' })
  getById(@Param('id') id: string) {
    return this.auditService.getById(id);
  }
}
