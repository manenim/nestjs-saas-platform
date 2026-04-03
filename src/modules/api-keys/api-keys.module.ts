import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApiKeysController } from 'src/modules/api-keys/api-keys.controller';
import { ApiKeysService } from 'src/modules/api-keys/api-keys.service';
import { ApiKeyEntity } from 'src/modules/api-keys/entities/api-key.entity';
import { ApiKeyRepository } from 'src/modules/api-keys/repositories/api-key.repository';

@Module({
  imports: [TypeOrmModule.forFeature([ApiKeyEntity])],
  controllers: [ApiKeysController],
  providers: [ApiKeysService, ApiKeyRepository],
})
export class ApiKeysModule {}
