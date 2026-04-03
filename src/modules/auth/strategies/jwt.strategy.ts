import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.accessSecret', ''),
    });
  }

  validate(payload: { sub: string; tenantId: string; role: string }): {
    id: string;
    tenantId: string;
    role: string;
  } {
    return { id: payload.sub, tenantId: payload.tenantId, role: payload.role };
  }
}
