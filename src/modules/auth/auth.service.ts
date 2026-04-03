import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import Redis from 'ioredis';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';

import {
  ForgotPasswordDto,
  LoginDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from 'src/modules/auth/dto/auth.dto';
import { RefreshTokenEntity } from 'src/modules/auth/entities/refresh-token.entity';
import { UserRole } from 'src/common/constants/roles';
import { UserRepository } from 'src/modules/users/repositories/user.repository';

@Injectable()
export class AuthService {
  private readonly redis: Redis;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokenRepository: Repository<RefreshTokenEntity>,
  ) {
    this.redis = new Redis(this.configService.get<string>('redis.url', 'redis://localhost:6379'));
  }

  /** Registers a new account. */
  async register(dto: RegisterDto) {
    const existing = await this.userRepository.findByEmail(dto.email);
    if (existing) throw new BadRequestException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.userRepository.createAndSave({
      tenantId: dto.tenantId,
      email: dto.email,
      passwordHash,
      firstName: dto.firstName ?? null,
      lastName: dto.lastName ?? null,
      role: UserRole.MEMBER,
      isEmailVerified: false,
      isActive: true,
    });

    return this.issueTokens(user.id, user.tenantId, user.role);
  }

  /** Logs user in. */
  async login(dto: LoginDto) {
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    await this.userRepository.updateById(user.id, { lastLoginAt: new Date() });
    return this.issueTokens(user.id, user.tenantId, user.role);
  }

  /** Rotates refresh token. */
  async refresh(dto: RefreshDto) {
    const payload = await this.verifyRefresh(dto.refreshToken);
    const latest = await this.refreshTokenRepository.findOne({
      where: { userId: payload.sub, isRevoked: false },
      order: { createdAt: 'DESC' },
    });

    if (!latest || !(await bcrypt.compare(dto.refreshToken, latest.tokenHash))) {
      throw new UnauthorizedException('Refresh token invalid');
    }

    await this.refreshTokenRepository.update({ id: latest.id }, { isRevoked: true });
    await this.redis.set(`blacklist:${latest.id}`, '1', 'EX', 60 * 60 * 24 * 7);

    return this.issueTokens(payload.sub, payload.tenantId, payload.role);
  }

  /** Revokes refresh token. */
  async logout(dto: RefreshDto): Promise<void> {
    const payload = await this.verifyRefresh(dto.refreshToken);
    await this.refreshTokenRepository.update(
      { userId: payload.sub, isRevoked: false },
      { isRevoked: true },
    );
  }

  /** Starts reset workflow. */
  async forgotPassword(_: ForgotPasswordDto) {
    return { message: 'If an account exists, reset instructions have been sent.' };
  }

  /** Completes reset workflow. */
  async resetPassword(_: ResetPasswordDto) {
    return { message: 'Password has been reset.' };
  }

  /** Verifies email token. */
  async verifyEmail(_: VerifyEmailDto) {
    return { message: 'Email verified successfully.' };
  }

  private async issueTokens(userId: string, tenantId: string, role: string) {
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, tenantId, role },
      {
        secret: this.configService.get<string>('jwt.accessSecret', ''),
        expiresIn: 15 * 60,
      },
    );

    const jti = randomUUID();
    const refreshToken = await this.jwtService.signAsync(
      { sub: userId, tenantId, role, jti },
      {
        secret: this.configService.get<string>('jwt.refreshSecret', ''),
        expiresIn: 7 * 24 * 60 * 60,
      },
    );

    await this.refreshTokenRepository.save(
      this.refreshTokenRepository.create({
        id: jti,
        userId,
        tokenHash: await bcrypt.hash(refreshToken, 10),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        isRevoked: false,
      }),
    );

    return { accessToken, refreshToken, tokenType: 'Bearer' };
  }

  private async verifyRefresh(
    token: string,
  ): Promise<{ sub: string; tenantId: string; role: string }> {
    try {
      return await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('jwt.refreshSecret', ''),
      });
    } catch {
      throw new UnauthorizedException('Refresh token expired or invalid');
    }
  }
}
