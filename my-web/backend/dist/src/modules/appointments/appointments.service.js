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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppointmentsService = void 0;
const client_1 = require("@prisma/client");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
const prisma_service_1 = require("../../database/prisma.service");
const VIETNAM_UTC_OFFSET_MINUTES = 7 * 60;
const ACTIVE_STATUSES = new Set([
    client_1.AppointmentStatus.PENDING,
    client_1.AppointmentStatus.CONFIRMED,
]);
const ALLOWED_TRANSITIONS = {
    PENDING: [client_1.AppointmentStatus.CONFIRMED, client_1.AppointmentStatus.CANCELLED],
    CONFIRMED: [
        client_1.AppointmentStatus.COMPLETED,
        client_1.AppointmentStatus.NO_SHOW,
        client_1.AppointmentStatus.CANCELLED,
    ],
    COMPLETED: [],
    CANCELLED: [],
    NO_SHOW: [],
};
let AppointmentsService = class AppointmentsService {
    prisma;
    schedule;
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.schedule = {
            timezone: configService.getOrThrow('appointments.timezone'),
            locationName: configService.getOrThrow('appointments.locationName'),
            locationAddress: configService.getOrThrow('appointments.locationAddress'),
            openingTime: configService.getOrThrow('appointments.openingTime'),
            closingTime: configService.getOrThrow('appointments.closingTime'),
            slotDurationMinutes: configService.getOrThrow('appointments.slotDurationMinutes'),
            capacityPerSlot: configService.getOrThrow('appointments.capacityPerSlot'),
        };
    }
    async getAvailableSlots(date) {
        this.assertValidDate(date);
        this.assertNotPastDate(date);
        const slots = this.generateSlots(date);
        const reservedSlots = await this.prisma.appointmentSlot.findMany({
            where: {
                startAt: {
                    gte: slots[0].startAt,
                    lt: this.toUtcDate(this.addDays(date, 1), '00:00'),
                },
            },
            select: {
                startAt: true,
                bookedCount: true,
            },
        });
        const bookedCounts = new Map(reservedSlots.map((slot) => [
            slot.startAt.toISOString(),
            slot.bookedCount,
        ]));
        const now = Date.now();
        return {
            date,
            locationName: this.schedule.locationName,
            locationAddress: this.schedule.locationAddress,
            slots: slots.map((slot) => {
                const bookedCount = bookedCounts.get(slot.startAt.toISOString()) ?? 0;
                const remainingCapacity = Math.max(0, this.schedule.capacityPerSlot - bookedCount);
                const isPast = slot.startAt.getTime() <= now;
                return {
                    time: slot.time,
                    startAt: slot.startAt.toISOString(),
                    available: !isPast && remainingCapacity > 0,
                    isPast,
                    remainingCapacity,
                };
            }),
        };
    }
    createAppointment(dto) {
        return this.createAppointmentRecord(dto, {
            userId: 0,
            actorType: client_1.StatusHistoryActorType.CUSTOMER,
        });
    }
    async lookupCustomerAppointment(dto) {
        const appointment = await this.prisma.appointment.findFirst({
            where: {
                appointmentCode: dto.appointmentCode,
                deletedAt: null,
            },
            select: {
                id: true,
                appointmentCode: true,
                customerName: true,
                deviceModel: true,
                status: true,
                storeName: true,
                storeAddress: true,
                slot: { select: { startAt: true, endAt: true } },
            },
        });
        if (!appointment) {
            throw new common_1.NotFoundException('Không tìm thấy lịch hẹn. Vui lòng kiểm tra lại mã lịch.');
        }
        return {
            ...appointment,
            startAt: appointment.slot.startAt.toISOString(),
            endAt: appointment.slot.endAt.toISOString(),
        };
    }
    createAdminAppointment(dto, userId) {
        return this.createAppointmentRecord(dto, { userId, actorType: client_1.StatusHistoryActorType.ADMIN }, dto.adminNote);
    }
    async getAppointments(query) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 50;
        const where = this.buildAppointmentWhere(query);
        const [items, total] = await Promise.all([
            this.prisma.appointment.findMany({
                where,
                include: { slot: true },
                orderBy: [{ slot: { startAt: 'asc' } }, { id: 'asc' }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.appointment.count({ where }),
        ]);
        return {
            items,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }
    async getAppointment(id) {
        const appointment = await this.prisma.appointment.findFirst({
            where: { id, deletedAt: null },
            include: {
                slot: true,
                statusHistory: { orderBy: { createdAt: 'desc' } },
            },
        });
        if (!appointment) {
            throw new common_1.NotFoundException('Không tìm thấy lịch hẹn');
        }
        return appointment;
    }
    async getCustomerAppointments(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                email: true,
                profile: { select: { phone: true } },
            },
        });
        if (!user) {
            throw new common_1.NotFoundException('Không tìm thấy tài khoản');
        }
        const customerMatches = [
            {
                customerEmail: {
                    equals: user.email,
                    mode: 'insensitive',
                },
            },
        ];
        const phone = user.profile?.phone?.trim();
        if (phone) {
            customerMatches.push({ customerPhone: phone });
        }
        const appointments = await this.prisma.appointment.findMany({
            where: { deletedAt: null, OR: customerMatches },
            select: {
                id: true,
                appointmentCode: true,
                customerName: true,
                deviceModel: true,
                status: true,
                storeName: true,
                storeAddress: true,
                slot: { select: { startAt: true, endAt: true } },
            },
            orderBy: { slot: { startAt: 'asc' } },
        });
        return appointments.map((appointment) => ({
            ...appointment,
            startAt: appointment.slot.startAt.toISOString(),
            endAt: appointment.slot.endAt.toISOString(),
        }));
    }
    async getStatistics() {
        const today = this.getTodayInScheduleTimezone();
        const tomorrow = this.addDays(today, 1);
        const [totalToday, countsByStatus] = await Promise.all([
            this.prisma.appointment.count({
                where: {
                    deletedAt: null,
                    slot: {
                        startAt: {
                            gte: this.toUtcDate(today, '00:00'),
                            lt: this.toUtcDate(tomorrow, '00:00'),
                        },
                    },
                },
            }),
            this.prisma.appointment.groupBy({
                by: ['status'],
                where: { deletedAt: null },
                _count: { _all: true },
            }),
        ]);
        const counts = new Map(countsByStatus.map((row) => [row.status, row._count._all]));
        return {
            totalToday,
            pending: counts.get(client_1.AppointmentStatus.PENDING) ?? 0,
            confirmed: counts.get(client_1.AppointmentStatus.CONFIRMED) ?? 0,
            completed: counts.get(client_1.AppointmentStatus.COMPLETED) ?? 0,
        };
    }
    async updateAppointment(id, dto, userId) {
        this.assertHasUpdateFields(dto);
        return this.prisma.$transaction(async (transaction) => {
            const current = await transaction.appointment.findFirst({
                where: { id, deletedAt: null },
                include: { slot: true },
            });
            if (!current) {
                throw new common_1.NotFoundException('Không tìm thấy lịch hẹn');
            }
            if (!ACTIVE_STATUSES.has(current.status)) {
                throw new common_1.ConflictException('Không thể chỉnh sửa lịch hẹn đã kết thúc');
            }
            const hasDate = dto.date !== undefined;
            const hasTime = dto.time !== undefined;
            if (hasDate !== hasTime) {
                throw new common_1.BadRequestException('Khi đổi lịch cần gửi cả ngày và giờ hẹn');
            }
            const updateData = {};
            if (dto.customerName !== undefined) {
                if (!dto.customerName) {
                    throw new common_1.BadRequestException('Họ tên không được để trống');
                }
                updateData.customerName = dto.customerName;
            }
            if (dto.customerPhone !== undefined) {
                updateData.customerPhone = dto.customerPhone;
            }
            if (dto.customerEmail !== undefined) {
                updateData.customerEmail = dto.customerEmail || null;
            }
            if (dto.deviceModel !== undefined) {
                if (!dto.deviceModel) {
                    throw new common_1.BadRequestException('Model điện thoại không được để trống');
                }
                updateData.deviceModel = dto.deviceModel;
            }
            if (dto.deviceCondition !== undefined) {
                updateData.deviceCondition = dto.deviceCondition || null;
            }
            if (dto.customerNote !== undefined) {
                updateData.customerNote = dto.customerNote || null;
            }
            if (dto.adminNote !== undefined) {
                updateData.adminNote = dto.adminNote || null;
            }
            let wasRescheduled = false;
            if (hasDate && hasTime) {
                const targetSlot = this.resolveSlot(dto.date, dto.time);
                if (targetSlot.startAt.getTime() !== current.slot.startAt.getTime()) {
                    const newSlotId = await this.claimSlot(transaction, targetSlot);
                    await this.releaseSlot(transaction, current.slotId);
                    updateData.slotId = newSlotId;
                    wasRescheduled = true;
                }
                else {
                    updateData.slotId = current.slotId;
                }
            }
            const changed = await transaction.appointment.updateMany({
                where: { id, status: current.status, deletedAt: null },
                data: updateData,
            });
            if (changed.count !== 1) {
                throw new common_1.ConflictException('Lịch hẹn vừa được cập nhật bởi người khác. Vui lòng tải lại.');
            }
            const updated = await transaction.appointment.findFirst({
                where: { id },
                include: { slot: true },
            });
            if (!updated) {
                throw new common_1.NotFoundException('Không tìm thấy lịch hẹn');
            }
            if (wasRescheduled) {
                await this.recordStatusHistory(transaction, id, current.status, current.status, 'RESCHEDULED', userId);
            }
            return updated;
        });
    }
    async updateAppointmentStatus(id, dto, userId) {
        return this.prisma.$transaction(async (transaction) => {
            const current = await transaction.appointment.findFirst({
                where: { id, deletedAt: null },
                include: { slot: true },
            });
            if (!current) {
                throw new common_1.NotFoundException('Không tìm thấy lịch hẹn');
            }
            if (!ALLOWED_TRANSITIONS[current.status].includes(dto.status)) {
                throw new common_1.ConflictException(`Không thể chuyển lịch hẹn từ ${current.status} sang ${dto.status}`);
            }
            if (dto.status === client_1.AppointmentStatus.CANCELLED ||
                dto.status === client_1.AppointmentStatus.NO_SHOW) {
                await this.releaseSlot(transaction, current.slotId);
            }
            const changed = await transaction.appointment.updateMany({
                where: { id, status: current.status, deletedAt: null },
                data: { status: dto.status },
            });
            if (changed.count !== 1) {
                throw new common_1.ConflictException('Trạng thái lịch hẹn vừa được cập nhật bởi người khác. Vui lòng tải lại.');
            }
            const updated = await transaction.appointment.findFirst({
                where: { id },
                include: { slot: true },
            });
            if (!updated) {
                throw new common_1.NotFoundException('Không tìm thấy lịch hẹn');
            }
            await this.recordStatusHistory(transaction, id, current.status, dto.status, 'STATUS_CHANGED', userId, dto.reason);
            return updated;
        });
    }
    async softDeleteAppointment(id, userId) {
        return this.prisma.$transaction(async (transaction) => {
            const current = await transaction.appointment.findFirst({
                where: { id, deletedAt: null },
            });
            if (!current) {
                throw new common_1.NotFoundException('Không tìm thấy lịch hẹn');
            }
            if (current.status === client_1.AppointmentStatus.COMPLETED) {
                throw new common_1.ConflictException('Không thể xóa lịch hẹn đã hoàn thành; lịch sử cần được lưu lại');
            }
            if (ACTIVE_STATUSES.has(current.status)) {
                await this.releaseSlot(transaction, current.slotId);
            }
            const deletedStatus = ACTIVE_STATUSES.has(current.status)
                ? client_1.AppointmentStatus.CANCELLED
                : current.status;
            const changed = await transaction.appointment.updateMany({
                where: { id, status: current.status, deletedAt: null },
                data: {
                    status: deletedStatus,
                    deletedAt: new Date(),
                },
            });
            if (changed.count !== 1) {
                throw new common_1.ConflictException('Lịch hẹn vừa được cập nhật bởi người khác. Vui lòng tải lại.');
            }
            const deleted = await transaction.appointment.findFirst({
                where: { id },
                include: { slot: true },
            });
            if (!deleted) {
                throw new common_1.NotFoundException('Không tìm thấy lịch hẹn');
            }
            await this.recordStatusHistory(transaction, id, current.status, deletedStatus, 'SOFT_DELETED', userId);
            return deleted;
        });
    }
    async createAppointmentRecord(dto, actor, adminNote) {
        const slot = this.resolveSlot(dto.date, dto.time);
        return this.prisma.$transaction(async (transaction) => {
            const slotId = await this.claimSlot(transaction, slot);
            const appointment = await transaction.appointment.create({
                data: {
                    appointmentCode: this.createAppointmentCode(dto.date),
                    customerName: dto.customerName.trim(),
                    customerPhone: dto.customerPhone.trim(),
                    customerEmail: dto.customerEmail?.trim() || null,
                    deviceModel: dto.deviceModel.trim(),
                    deviceCondition: dto.deviceCondition?.trim() || null,
                    customerNote: dto.customerNote?.trim() || null,
                    adminNote: adminNote?.trim() || null,
                    storeName: this.schedule.locationName,
                    storeAddress: this.schedule.locationAddress,
                    status: client_1.AppointmentStatus.PENDING,
                    slotId,
                },
                include: { slot: true },
            });
            await this.recordStatusHistory(transaction, appointment.id, null, client_1.AppointmentStatus.PENDING, 'CREATED', actor.userId, undefined, actor.actorType);
            return {
                ...appointment,
                startAt: appointment.slot.startAt.toISOString(),
                endAt: appointment.slot.endAt.toISOString(),
                date: dto.date,
                time: dto.time,
            };
        });
    }
    buildAppointmentWhere(query) {
        const where = { deletedAt: null };
        if (query.status)
            where.status = query.status;
        if (query.search?.trim()) {
            const search = query.search.trim();
            where.OR = [
                { customerName: { contains: search, mode: 'insensitive' } },
                { customerPhone: { contains: search } },
            ];
        }
        if (query.from || query.to) {
            const from = query.from ? new Date(query.from) : undefined;
            const to = query.to ? new Date(query.to) : undefined;
            if ((from && Number.isNaN(from.getTime())) ||
                (to && Number.isNaN(to.getTime()))) {
                throw new common_1.BadRequestException('Khoảng thời gian không hợp lệ');
            }
            if (from && to && from.getTime() >= to.getTime()) {
                throw new common_1.BadRequestException('Thời gian bắt đầu phải trước thời gian kết thúc');
            }
            where.slot = {
                startAt: {
                    ...(from ? { gte: from } : {}),
                    ...(to ? { lt: to } : {}),
                },
            };
        }
        return where;
    }
    assertHasUpdateFields(dto) {
        if (Object.values(dto).every((value) => value === undefined)) {
            throw new common_1.BadRequestException('Cần cung cấp ít nhất một thông tin cập nhật');
        }
    }
    resolveSlot(date, time) {
        this.assertValidDate(date);
        this.assertNotPastDate(date);
        const slot = this.generateSlots(date).find((candidate) => candidate.time === time);
        if (!slot) {
            throw new common_1.BadRequestException('Khung giờ hẹn không hợp lệ');
        }
        if (slot.startAt.getTime() <= Date.now()) {
            throw new common_1.BadRequestException('Không thể đặt lịch vào thời gian đã qua');
        }
        return slot;
    }
    async claimSlot(transaction, slot) {
        const reservedSlot = await transaction.appointmentSlot.upsert({
            where: { startAt: slot.startAt },
            create: {
                startAt: slot.startAt,
                endAt: slot.endAt,
                capacity: this.schedule.capacityPerSlot,
            },
            update: {
                endAt: slot.endAt,
                capacity: this.schedule.capacityPerSlot,
            },
        });
        const capacityClaim = await transaction.appointmentSlot.updateMany({
            where: {
                id: reservedSlot.id,
                bookedCount: { lt: this.schedule.capacityPerSlot },
            },
            data: { bookedCount: { increment: 1 } },
        });
        if (capacityClaim.count !== 1) {
            throw new common_1.ConflictException('Khung giờ này vừa có khách đặt. Vui lòng chọn giờ khác.');
        }
        return reservedSlot.id;
    }
    async releaseSlot(transaction, slotId) {
        const released = await transaction.appointmentSlot.updateMany({
            where: { id: slotId, bookedCount: { gt: 0 } },
            data: { bookedCount: { decrement: 1 } },
        });
        if (released.count !== 1) {
            throw new common_1.InternalServerErrorException('Không thể đồng bộ sức chứa khung giờ; thay đổi đã được hủy');
        }
    }
    async recordStatusHistory(transaction, appointmentId, fromStatus, toStatus, action, actorId, reason, actorType = client_1.StatusHistoryActorType.ADMIN) {
        await transaction.appointmentStatusHistory.create({
            data: {
                appointmentId,
                fromStatus,
                toStatus,
                action,
                actorId: actorId || null,
                actorType,
                reason: reason?.trim() || null,
            },
        });
    }
    generateSlots(date) {
        const openingMinutes = this.toMinutes(this.schedule.openingTime);
        const closingMinutes = this.toMinutes(this.schedule.closingTime);
        const slots = [];
        for (let minutes = openingMinutes; minutes + this.schedule.slotDurationMinutes <= closingMinutes; minutes += this.schedule.slotDurationMinutes) {
            const hours = Math.floor(minutes / 60);
            const remainder = minutes % 60;
            const time = `${String(hours).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
            const startAt = this.toUtcDate(date, time);
            slots.push({
                time,
                startAt,
                endAt: new Date(startAt.getTime() + this.schedule.slotDurationMinutes * 60_000),
            });
        }
        return slots;
    }
    assertValidDate(date) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            throw new common_1.BadRequestException('Ngày hẹn phải có định dạng YYYY-MM-DD');
        }
        const [year, month, day] = date.split('-').map(Number);
        const parsedDate = new Date(Date.UTC(year, month - 1, day));
        if (parsedDate.getUTCFullYear() !== year ||
            parsedDate.getUTCMonth() !== month - 1 ||
            parsedDate.getUTCDate() !== day) {
            throw new common_1.BadRequestException('Ngày hẹn không hợp lệ');
        }
    }
    assertNotPastDate(date) {
        if (date < this.getTodayInScheduleTimezone()) {
            throw new common_1.BadRequestException('Không thể đặt lịch vào ngày đã qua');
        }
    }
    getTodayInScheduleTimezone() {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: this.schedule.timezone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(new Date());
        const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        return `${values.year}-${values.month}-${values.day}`;
    }
    addDays(date, days) {
        const [year, month, day] = date.split('-').map(Number);
        const value = new Date(Date.UTC(year, month - 1, day + days));
        return value.toISOString().slice(0, 10);
    }
    toUtcDate(date, time) {
        const [year, month, day] = date.split('-').map(Number);
        const [hours, minutes] = time.split(':').map(Number);
        return new Date(Date.UTC(year, month - 1, day, hours, minutes - VIETNAM_UTC_OFFSET_MINUTES));
    }
    toMinutes(time) {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
    }
    createAppointmentCode(date) {
        return `APT-${date.replace(/-/g, '')}-${(0, crypto_1.randomBytes)(8).toString('hex').toUpperCase()}`;
    }
};
exports.AppointmentsService = AppointmentsService;
exports.AppointmentsService = AppointmentsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], AppointmentsService);
//# sourceMappingURL=appointments.service.js.map