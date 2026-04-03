import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';

import { RefreshTokenEntity } from 'src/modules/auth/entities/refresh-token.entity';
import { AuthService } from 'src/modules/auth/auth.service';
import { UserRepository } from 'src/modules/users/repositories/user.repository';

describe('AuthService', () => {
  it('rejects login for unknown user', async () => {
    const userRepositoryMock: Partial<UserRepository> = {
      findByEmail: jest.fn().mockResolvedValue(null),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserRepository, useValue: userRepositoryMock },
        { provide: JwtService, useValue: { signAsync: jest.fn(), verifyAsync: jest.fn() } },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('redis://localhost:6379') },
        },
        {
          provide: getRepositoryToken(RefreshTokenEntity),
          useValue: { findOne: jest.fn(), update: jest.fn(), save: jest.fn(), create: jest.fn() },
        },
      ],
    }).compile();

    const service = moduleRef.get(AuthService);

    await expect(
      service.login({ email: 'missing@example.com', password: 'password123' }),
    ).rejects.toThrow('Invalid credentials');
  });
});
