import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { TenantRepository } from 'src/modules/tenants/repositories/tenant.repository';
import { TenantsService } from 'src/modules/tenants/tenants.service';

describe('TenantsService', () => {
  it('creates tenant when slug is unique', async () => {
    const repositoryMock: Partial<TenantRepository> = {
      findBySlug: jest.fn().mockResolvedValue(null),
      createAndSave: jest.fn().mockResolvedValue({ id: 'tenant-id', slug: 'acme' }),
    };

    const dataSourceMock: Partial<DataSource> = {
      query: jest.fn().mockResolvedValue(undefined),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        TenantsService,
        { provide: TenantRepository, useValue: repositoryMock },
        { provide: DataSource, useValue: dataSourceMock },
      ],
    }).compile();

    const service = moduleRef.get(TenantsService);
    const result = await service.createTenant({ name: 'Acme', slug: 'acme' });

    expect(result).toEqual({ id: 'tenant-id', slug: 'acme' });
    expect(repositoryMock.createAndSave).toHaveBeenCalled();
  });
});
