import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyToken } from '@clerk/backend';
import * as jwt from 'jsonwebtoken';
import { PrismaService } from '../../database/prisma.service';
import { getEffectiveRole } from '../../common/constants/admin.constants';
import type { UserPayload } from '../../common/decorators/get-user.decorator';

type TokenClaims = {
  sub?: string | number;
};

@Injectable()
export class ChatSocketAuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async authenticate(token: string): Promise<UserPayload> {
    const localJwtSecret = this.configService.get<string>('jwt.accessSecret');
    if (localJwtSecret) {
      let claims: TokenClaims | null = null;
      try {
        claims = jwt.verify(token, localJwtSecret) as TokenClaims;
      } catch {
        claims = null;
      }
      if (claims) {
        const id = Number(claims.sub);
        if (!Number.isInteger(id) || id < 1) {
          throw new UnauthorizedException('Token đăng nhập không hợp lệ');
        }
        return this.loadLocalUser(id);
      }
    }

    return this.authenticateClerkToken(token);
  }

  private async loadLocalUser(id: number): Promise<UserPayload> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.status === 'BANNED') {
      throw new UnauthorizedException('Tài khoản không thể sử dụng chat');
    }

    return {
      sub: user.id,
      email: user.email,
      role: getEffectiveRole(user.email, user.role),
    };
  }

  private async authenticateClerkToken(token: string): Promise<UserPayload> {
    const secretKey = this.configService.get<string>('clerk.secretKey');
    if (!secretKey) {
      throw new UnauthorizedException('Yêu cầu đăng nhập');
    }

    const jwtKey = this.configService.get<string>('clerk.jwtKey');
    const verifyOptions = {
      secretKey,
      ...(jwtKey ? { jwtKey } : {}),
      clockSkewInMs: 300000,
    };
    let claims: TokenClaims;
    try {
      claims = await verifyToken(token, verifyOptions);
    } catch (error: unknown) {
      const reason =
        typeof error === 'object' && error !== null && 'reason' in error
          ? String(error.reason)
          : '';
      if (reason !== 'jwk-kid-mismatch' || verifyOptions.jwtKey) {
        throw new UnauthorizedException(
          'Token Clerk không hợp lệ hoặc đã hết hạn',
        );
      }
      try {
        claims = await verifyToken(token, {
          ...verifyOptions,
          skipJwksCache: true,
        });
      } catch {
        throw new UnauthorizedException(
          'Token Clerk không hợp lệ hoặc đã hết hạn',
        );
      }
    }

    if (typeof claims.sub !== 'string' || !claims.sub) {
      throw new UnauthorizedException('Token Clerk không hợp lệ');
    }
    const user = await this.prisma.user.findFirst({
      where: { passwordHash: `clerk:${claims.sub}` },
    });
    if (!user || user.status === 'BANNED') {
      throw new UnauthorizedException('Tài khoản chưa được xác thực qua API');
    }

    return {
      sub: user.id,
      email: user.email,
      role: getEffectiveRole(user.email, user.role),
      clerkUserId: claims.sub,
    };
  }
}
