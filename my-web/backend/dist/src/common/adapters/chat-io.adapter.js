"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatIoAdapter = void 0;
const platform_socket_io_1 = require("@nestjs/platform-socket.io");
class ChatIoAdapter extends platform_socket_io_1.IoAdapter {
    configService;
    constructor(app, configService) {
        super(app);
        this.configService = configService;
    }
    createIOServer(port, options) {
        const frontendUrl = this.configService.get('frontendUrl') ?? 'http://localhost:3000';
        const allowedOrigins = this.configService.get('cors.allowedOrigins');
        const origins = allowedOrigins
            ? allowedOrigins.split(',').map((url) => url.trim())
            : [
                frontendUrl,
                'http://localhost:3000',
                'http://127.0.0.1:3000',
                'http://[::1]:3000',
            ];
        return super.createIOServer(port, {
            ...options,
            cors: {
                origin: origins,
                credentials: true,
                methods: ['GET', 'POST'],
            },
        });
    }
}
exports.ChatIoAdapter = ChatIoAdapter;
//# sourceMappingURL=chat-io.adapter.js.map