"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminAppointmentsController = void 0;
const common_1 = require("@nestjs/common");
const clerk_auth_guard_1 = require("../../common/guards/clerk-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const get_user_decorator_1 = require("../../common/decorators/get-user.decorator");
const create_admin_appointment_dto_1 = require("./dto/create-admin-appointment.dto");
const list_appointments_dto_1 = require("./dto/list-appointments.dto");
const update_appointment_dto_1 = require("./dto/update-appointment.dto");
const update_appointment_status_dto_1 = require("./dto/update-appointment-status.dto");
const appointments_service_1 = require("./appointments.service");
let AdminAppointmentsController = class AdminAppointmentsController {
    appointmentsService;
    constructor(appointmentsService) {
        this.appointmentsService = appointmentsService;
    }
    getAppointments(query) {
        return this.appointmentsService.getAppointments(query);
    }
    getStatistics() {
        return this.appointmentsService.getStatistics();
    }
    getAppointment(id) {
        return this.appointmentsService.getAppointment(id);
    }
    createAppointment(dto, user) {
        return this.appointmentsService.createAdminAppointment(dto, user.sub);
    }
    updateAppointment(id, dto, user) {
        return this.appointmentsService.updateAppointment(id, dto, user.sub);
    }
    updateAppointmentStatus(id, dto, user) {
        return this.appointmentsService.updateAppointmentStatus(id, dto, user.sub);
    }
    deleteAppointment(id, user) {
        return this.appointmentsService.softDeleteAppointment(id, user.sub);
    }
};
exports.AdminAppointmentsController = AdminAppointmentsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [list_appointments_dto_1.ListAppointmentsDto]),
    __metadata("design:returntype", void 0)
], AdminAppointmentsController.prototype, "getAppointments", null);
__decorate([
    (0, common_1.Get)('statistics'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminAppointmentsController.prototype, "getStatistics", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminAppointmentsController.prototype, "getAppointment", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, get_user_decorator_1.GetUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_admin_appointment_dto_1.CreateAdminAppointmentDto, Object]),
    __metadata("design:returntype", void 0)
], AdminAppointmentsController.prototype, "createAppointment", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, get_user_decorator_1.GetUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, update_appointment_dto_1.UpdateAppointmentDto, Object]),
    __metadata("design:returntype", void 0)
], AdminAppointmentsController.prototype, "updateAppointment", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, get_user_decorator_1.GetUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, update_appointment_status_dto_1.UpdateAppointmentStatusDto, Object]),
    __metadata("design:returntype", void 0)
], AdminAppointmentsController.prototype, "updateAppointmentStatus", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, get_user_decorator_1.GetUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], AdminAppointmentsController.prototype, "deleteAppointment", null);
exports.AdminAppointmentsController = AdminAppointmentsController = __decorate([
    (0, common_1.UseGuards)(clerk_auth_guard_1.ClerkAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('admin/appointments'),
    __metadata("design:paramtypes", [appointments_service_1.AppointmentsService])
], AdminAppointmentsController);
//# sourceMappingURL=admin-appointments.controller.js.map