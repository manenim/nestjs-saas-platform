import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { TenantRepository } from 'src/modules/tenants/repositories/tenant.repository';
import { TenantsService } from 'src/modules/tenants/tenants.service';

describe('TenantsService', () => {
  const repositoryMock: Partial<TenantRepository> = {
    findBySlug: jest.fn(),
    createAndSave: jest.fn(),
    findById: jest.fn(),
    updateById: jest.fn(),
  };

  const dataSourceMock: Partial<DataSource> = {
    query: jest.fn().mockResolvedValue(undefined),
  };

  let service: TenantsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        TenantsService,
        { provide: TenantRepository, useValue: repositoryMock },
        { provide: DataSource, useValue: dataSourceMock },
      ],
    }).compile();

    service = moduleRef.get(TenantsService);
  });

  it('creates tenant when slug is unique', async () => {
    (repositoryMock.findBySlug as jest.Mock).mockResolvedValue(null);
    (repositoryMock.createAndSave as jest.Mock).mockResolvedValue({ id: 'tenant-id', slug: 'acme' });

    const result = await service.createTenant({ name: 'Acme', slug: 'acme' });

    expect(result).toEqual({ id: 'tenant-id', slug: 'acme' });
    expect(repositoryMock.createAndSave).toHaveBeenCalled();
  });

  it('throws when slug already exists', async () => {
    (repositoryMock.findBySlug as jest.Mock).mockResolvedValue({ id: 'existing' });

    await expect(service.createTenant({ name: 'Acme', slug: 'acme' })).rejects.toThrow(
      'Tenant slug already exists',
    );
  });

  it('returns tenant by id', async () => {
    (repositoryMock.findById as jest.Mock).mockResolvedValue({ id: 'tenant-id' });

    await expect(service.getTenant('tenant-id')).resolves.toEqual({ id: 'tenant-id' });
  });

  it('throws when tenant is not found', async () => {
    (repositoryMock.findById as jest.Mock).mockResolvedValue(null);

    await expect(service.getTenant('missing')).rejects.toThrow('Tenant not found');
  });

  it('updates tenant and returns fresh entity', async () => {
    (repositoryMock.findById as jest.Mock).mockResolvedValue({ id: 'tenant-id', name: 'New Name' });

    const result = await service.updateTenant('tenant-id', { name: 'New Name' });

    expect(repositoryMock.updateById).toHaveBeenCalledWith('tenant-id', { name: 'New Name' });
    expect(result).toEqual({ id: 'tenant-id', name: 'New Name' });
  });

  it('deactivates tenant', async () => {
    await service.deactivateTenant('tenant-id');

    expect(repositoryMock.updateById).toHaveBeenCalledWith('tenant-id', { isActive: false });
  });
});
