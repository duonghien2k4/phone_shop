"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatSocketAuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const backend_1 = require("@clerk/backend");
const jwt = __importStar(require("jsonwebtoken"));
const prisma_service_1 = require("../../database/prisma.service");
const admin_constants_1 = require("../../common/constants/admin.constants");
let ChatSocketAuthService = class ChatSocketAuthService {
    configService;
    prisma;
    constructor(configService, prisma) {
        this.configService = configService;
        this.prisma = prisma;
    }
    async authenticate(token) {
        const localJwtSecret = this.configService.get('jwt.accessSecret');
        if (localJwtSecret) {
            let claims = null;
            try {
                claims = jwt.verify(token, localJwtSecret);
            }
            catch {
                claims = null;
            }
            if (claims) {
                const id = Number(claims.sub);
                if (!Number.isInteger(id) || id < 1) {
                    throw new common_1.UnauthorizedException('Token đăng nhập không hợp lệ');
                }
                return this.loadLocalUser(id);
            }
        }
        return this.authenticateClerkToken(token);
    }
    async loadLocalUser(id) {
        const user = await this.prisma.user.findUnique({ where: { id } });
        if (!user || user.status === 'BANNED') {
            throw new common_1.UnauthorizedException('Tài khoản không thể sử dụng chat');
        }
        return {
            sub: user.id,
            email: user.email,
            role: (0, admin_constants_1.getEffectiveRole)(user.email, user.role),
        };
    }
    async authenticateClerkToken(token) {
        const secretKey = this.configService.get('clerk.secretKey');
        if (!secretKey) {
            throw new common_1.UnauthorizedException('Yêu cầu đăng nhập');
        }
        const jwtKey = this.configService.get('clerk.jwtKey');
        const verifyOptions = {
            secretKey,
            ...(jwtKey ? { jwtKey } : {}),
            clockSkewInMs: 300000,
        };
        let claims;
        try {
            claims = await (0, backend_1.verifyToken)(token, verifyOptions);
        }
        catch (error) {
            const reason = typeof error === 'object' && error !== null && 'reason' in error
                ? String(error.reason)
                : '';
            if (reason !== 'jwk-kid-mismatch' || verifyOptions.jwtKey) {
                throw new common_1.UnauthorizedException('Token Clerk không hợp lệ hoặc đã hết hạn');
            }
            try {
                claims = await (0, backend_1.verifyToken)(token, {
                    ...verifyOptions,
                    skipJwksCache: true,
                });
            }
            catch {
                throw new common_1.UnauthorizedException('Token Clerk không hợp lệ hoặc đã hết hạn');
            }
        }
        if (typeof claims.sub !== 'string' || !claims.sub) {
            throw new common_1.UnauthorizedException('Token Clerk không hợp lệ');
        }
        const user = await this.prisma.user.findFirst({
            where: { passwordHash: `clerk:${claims.sub}` },
        });
        if (!user || user.status === 'BANNED') {
            throw new common_1.UnauthorizedException('Tài khoản chưa được xác thực qua API');
        }
        return {
            sub: user.id,
            email: user.email,
            role: (0, admin_constants_1.getEffectiveRole)(user.email, user.role),
            clerkUserId: claims.sub,
        };
    }
};
exports.ChatSocketAuthService = ChatSocketAuthService;
exports.ChatSocketAuthService = ChatSocketAuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        prisma_service_1.PrismaService])
], ChatSocketAuthService);
//# sourceMappingURL=chat-socket-auth.service.js.map