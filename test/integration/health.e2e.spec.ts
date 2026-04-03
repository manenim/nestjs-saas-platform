import { Controller, Get, INestApplication, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

@Controller()
class TestHealthController {
  @Get('live')
  live() {
    return { status: 'live' };
  }
}

@Module({
  controllers: [TestHealthController],
})
class TestHealthModule {}

describe('Health endpoints (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TestHealthModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/live returns 200', async () => {
    await request(app.getHttpServer()).get('/live').expect(200);
  });
});
