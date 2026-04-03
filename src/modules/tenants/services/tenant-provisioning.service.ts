import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class TenantProvisioningService {
  constructor(private readonly dataSource: DataSource) {}

  /** Provisions schema and seeds tenant-local RBAC defaults. */
  async provisionTenantInfrastructure(schemaName: string): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);
      await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS "${schemaName}"."roles" (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(50) NOT NULL UNIQUE,
          permissions JSONB NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);

      await queryRunner.query(
        `
          INSERT INTO "${schemaName}"."roles" (name, permissions)
          VALUES
            ('OWNER', '["*"]'::jsonb),
            ('ADMIN', '["users.read","users.write","billing.read"]'::jsonb),
            ('MEMBER', '["users.read.self","notifications.read"]'::jsonb),
            ('VIEWER', '["users.read.self"]'::jsonb)
          ON CONFLICT (name) DO NOTHING
        `,
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
