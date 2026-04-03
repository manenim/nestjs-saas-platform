import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AuthController } from 'src/modules/auth/auth.controller';
import { AuthService } from 'src/modules/auth/auth.service';

describe('Auth endpoints (integration)', () => {
  let app: INestApplication;

  const authServiceMock = {
    login: jest
      .fn()
      .mockResolvedValue({ accessToken: 'token', refreshToken: 'refresh', tokenType: 'Bearer' }),
    refresh: jest.fn().mockResolvedValue({
      accessToken: 'token-2',
      refreshToken: 'refresh-2',
      tokenType: 'Bearer',
    }),
    register: jest.fn().mockResolvedValue({
      accessToken: 'token-r',
      refreshToken: 'refresh-r',
      tokenType: 'Bearer',
    }),
    logout: jest.fn().mockResolvedValue(undefined),
    forgotPassword: jest.fn().mockResolvedValue({ message: 'ok' }),
    resetPassword: jest.fn().mockResolvedValue({ message: 'ok' }),
    verifyEmail: jest.fn().mockResolvedValue({ message: 'ok' }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authServiceMock }],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /auth/login returns 201 for valid payload', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'user@example.com', password: 'password123' })
      .expect(201);
  });

  it('POST /auth/login returns 400 for invalid payload', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'invalid-email', password: 'short' })
      .expect(400);
  });

  it('POST /auth/refresh returns 201 for valid token', async () => {
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: 'rt-123' })
      .expect(201);
  });
});
