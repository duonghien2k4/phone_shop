import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import type { UserPayload } from '../../common/decorators/get-user.decorator';
export declare class ChatSocketAuthService {
    private readonly configService;
    private readonly prisma;
    constructor(configService: ConfigService, prisma: PrismaService);
    authenticate(token: string): Promise<UserPayload>;
    private loadLocalUser;
    private authenticateClerkToken;
}
