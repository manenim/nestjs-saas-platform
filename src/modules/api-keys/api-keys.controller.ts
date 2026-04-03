import { Body, Controller, Delete, Get, Headers, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CreateApiKeyDto } from 'src/modules/api-keys/dto/create-api-key.dto';
import { ApiKeysService } from 'src/modules/api-keys/api-keys.service';

@ApiTags('api-keys')
@Controller('api-keys')
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Get()
  @ApiOperation({ summary: 'List API keys' })
  list(@Headers('x-tenant-id') tenantId: string) {
    return this.apiKeysService.list(tenantId);
  }

  @Post()
  @ApiOperation({ summary: 'Create API key' })
  create(@Headers('x-tenant-id') tenantId: string, @Body() dto: CreateApiKeyDto) {
    return this.apiKeysService.create(tenantId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete API key' })
  remove(@Param('id') id: string) {
    return this.apiKeysService.remove(id);
  }
}
