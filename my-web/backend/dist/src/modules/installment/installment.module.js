"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InstallmentModule = void 0;
const common_1 = require("@nestjs/common");
const clerk_auth_guard_1 = require("../../common/guards/clerk-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const installment_admin_controller_1 = require("./installment-admin.controller");
const installment_controller_1 = require("./installment.controller");
const installment_service_1 = require("./installment.service");
let InstallmentModule = class InstallmentModule {
};
exports.InstallmentModule = InstallmentModule;
exports.InstallmentModule = InstallmentModule = __decorate([
    (0, common_1.Module)({
        controllers: [installment_controller_1.InstallmentController, installment_admin_controller_1.InstallmentAdminController],
        providers: [installment_service_1.InstallmentService, clerk_auth_guard_1.ClerkAuthGuard, roles_guard_1.RolesGuard],
        exports: [installment_service_1.InstallmentService],
    })
], InstallmentModule);
//# sourceMappingURL=installment.module.js.map