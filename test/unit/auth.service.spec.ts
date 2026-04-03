import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';

import { RefreshTokenEntity } from 'src/modules/auth/entities/refresh-token.entity';
import { AuthService } from 'src/modules/auth/auth.service';
import { UserRepository } from 'src/modules/users/repositories/user.repository';

jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    set: jest.fn().mockResolvedValue('OK'),
  }));
});

describe('AuthService', () => {
  const userRepositoryMock: Partial<UserRepository> = {
    findByEmail: jest.fn(),
    createAndSave: jest.fn(),
    updateById: jest.fn(),
  };

  const jwtServiceMock = {
    signAsync: jest.fn(),
    verifyAsync: jest.fn(),
  };

  const refreshTokenRepositoryMock = {
    findOne: jest.fn(),
    update: jest.fn(),
    save: jest.fn(),
    create: jest.fn().mockImplementation((v) => v),
  };

  const configServiceMock = {
    get: jest.fn((key: string, defaultValue?: string) => {
      const map: Record<string, string> = {
        'redis.url': 'redis://localhost:6379',
        'jwt.accessSecret': 'access-secret',
        'jwt.refreshSecret': 'refresh-secret',
        'jwt.accessExpiry': '15m',
        'jwt.refreshExpiry': '7d',
      };

      return map[key] ?? defaultValue ?? '';
    }),
  };

  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserRepository, useValue: userRepositoryMock },
        { provide: JwtService, useValue: jwtServiceMock },
        { provide: ConfigService, useValue: configServiceMock },
        { provide: getRepositoryToken(RefreshTokenEntity), useValue: refreshTokenRepositoryMock },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  it('rejects login for unknown user', async () => {
    (userRepositoryMock.findByEmail as jest.Mock).mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@example.com', password: 'password123' }),
    ).rejects.toThrow('Invalid credentials');
  });

  it('rejects login when password does not match', async () => {
    const passwordHash = await bcrypt.hash('different-password', 10);
    (userRepositoryMock.findByEmail as jest.Mock).mockResolvedValue({
      id: 'user-1',
      tenantId: 'tenant-1',
      role: 'MEMBER',
      passwordHash,
    });

    await expect(
      service.login({ email: 'user@example.com', password: 'password123' }),
    ).rejects.toThrow('Invalid credentials');
  });

  it('registers a user and issues tokens', async () => {
    (userRepositoryMock.findByEmail as jest.Mock).mockResolvedValue(null);
    (userRepositoryMock.createAndSave as jest.Mock).mockResolvedValue({
      id: 'user-1',
      tenantId: 'tenant-1',
      role: 'MEMBER',
    });
    jwtServiceMock.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.register({
      email: 'user@example.com',
      password: 'password123',
      tenantId: 'tenant-1',
    });

    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      tokenType: 'Bearer',
    });
    expect(refreshTokenRepositoryMock.save).toHaveBeenCalled();
  });

  it('rejects duplicate register email', async () => {
    (userRepositoryMock.findByEmail as jest.Mock).mockResolvedValue({ id: 'existing' });

    await expect(
      service.register({
        email: 'user@example.com',
        password: 'password123',
        tenantId: 'tenant-1',
      }),
    ).rejects.toThrow('Email already in use');
  });

  it('refreshes token when refresh token is valid', async () => {
    jwtServiceMock.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      tenantId: 'tenant-1',
      role: 'MEMBER',
    });
    jwtServiceMock.signAsync
      .mockResolvedValueOnce('new-access')
      .mockResolvedValueOnce('new-refresh');

    const tokenHash = await bcrypt.hash('valid-token', 10);
    (refreshTokenRepositoryMock.findOne as jest.Mock).mockResolvedValue({
      id: 'jti-1',
      tokenHash,
      createdAt: new Date(),
    });

    const result = await service.refresh({ refreshToken: 'valid-token' });

    expect(result.accessToken).toBe('new-access');
    expect(refreshTokenRepositoryMock.update).toHaveBeenCalled();
  });

  it('rejects refresh when stored token is missing', async () => {
    jwtServiceMock.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      tenantId: 'tenant-1',
      role: 'MEMBER',
    });
    (refreshTokenRepositoryMock.findOne as jest.Mock).mockResolvedValue(null);

    await expect(service.refresh({ refreshToken: 'valid-token' })).rejects.toThrow(
      'Refresh token invalid',
    );
  });

  it('rejects refresh when JWT verification fails', async () => {
    jwtServiceMock.verifyAsync.mockRejectedValue(new Error('invalid'));

    await expect(service.refresh({ refreshToken: 'invalid-token' })).rejects.toThrow(
      'Refresh token expired or invalid',
    );
  });

  it('logs out by revoking active refresh tokens', async () => {
    jwtServiceMock.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      tenantId: 'tenant-1',
      role: 'MEMBER',
    });

    await service.logout({ refreshToken: 'valid-token' });

    expect(refreshTokenRepositoryMock.update).toHaveBeenCalledWith(
      { userId: 'user-1', isRevoked: false },
      { isRevoked: true },
    );
  });

  it('returns standard forgot/reset/verify responses', async () => {
    await expect(service.forgotPassword({ email: 'user@example.com' })).resolves.toEqual({
      message: 'If an account exists, reset instructions have been sent.',
    });

    await expect(
      service.resetPassword({ token: 't', newPassword: 'password123' }),
    ).resolves.toEqual({
      message: 'Password has been reset.',
    });

    await expect(service.verifyEmail({ token: 't' })).resolves.toEqual({
      message: 'Email verified successfully.',
    });
  });
});
