import {
  AppointmentStatus,
  Prisma,
  StatusHistoryActorType,
} from '@prisma/client';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { CreateAdminAppointmentDto } from './dto/create-admin-appointment.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { LookupAppointmentDto } from './dto/lookup-appointment.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';

interface AppointmentSchedule {
  timezone: string;
  locationName: string;
  locationAddress: string;
  openingTime: string;
  closingTime: string;
  slotDurationMinutes: number;
  capacityPerSlot: number;
}

interface GeneratedSlot {
  time: string;
  startAt: Date;
  endAt: Date;
}

interface AppointmentActor {
  userId: number;
  actorType: StatusHistoryActorType;
}

const VIETNAM_UTC_OFFSET_MINUTES = 7 * 60;
const ACTIVE_STATUSES = new Set<AppointmentStatus>([
  AppointmentStatus.PENDING,
  AppointmentStatus.CONFIRMED,
]);
const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: [AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED],
  CONFIRMED: [
    AppointmentStatus.COMPLETED,
    AppointmentStatus.NO_SHOW,
    AppointmentStatus.CANCELLED,
  ],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

@Injectable()
export class AppointmentsService {
  private readonly schedule: AppointmentSchedule;

  constructor(
    private readonly prisma: PrismaService,
    configService: ConfigService,
  ) {
    this.schedule = {
      timezone: configService.getOrThrow<string>('appointments.timezone'),
      locationName: configService.getOrThrow<string>(
        'appointments.locationName',
      ),
      locationAddress: configService.getOrThrow<string>(
        'appointments.locationAddress',
      ),
      openingTime: configService.getOrThrow<string>('appointments.openingTime'),
      closingTime: configService.getOrThrow<string>('appointments.closingTime'),
      slotDurationMinutes: configService.getOrThrow<number>(
        'appointments.slotDurationMinutes',
      ),
      capacityPerSlot: configService.getOrThrow<number>(
        'appointments.capacityPerSlot',
      ),
    };
  }

  async getAvailableSlots(date: string) {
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
    const bookedCounts = new Map(
      reservedSlots.map((slot) => [
        slot.startAt.toISOString(),
        slot.bookedCount,
      ]),
    );
    const now = Date.now();

    return {
      date,
      locationName: this.schedule.locationName,
      locationAddress: this.schedule.locationAddress,
      slots: slots.map((slot) => {
        const bookedCount = bookedCounts.get(slot.startAt.toISOString()) ?? 0;
        const remainingCapacity = Math.max(
          0,
          this.schedule.capacityPerSlot - bookedCount,
        );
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

  createAppointment(dto: CreateAppointmentDto) {
    return this.createAppointmentRecord(dto, {
      userId: 0,
      actorType: StatusHistoryActorType.CUSTOMER,
    });
  }

  async lookupCustomerAppointment(dto: LookupAppointmentDto) {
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
      throw new NotFoundException(
        'Không tìm thấy lịch hẹn. Vui lòng kiểm tra lại mã lịch.',
      );
    }

    return {
      ...appointment,
      startAt: appointment.slot.startAt.toISOString(),
      endAt: appointment.slot.endAt.toISOString(),
    };
  }

  createAdminAppointment(dto: CreateAdminAppointmentDto, userId: number) {
    return this.createAppointmentRecord(
      dto,
      { userId, actorType: StatusHistoryActorType.ADMIN },
      dto.adminNote,
    );
  }

  async getAppointments(query: ListAppointmentsDto) {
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

  async getAppointment(id: number) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, deletedAt: null },
      include: {
        slot: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!appointment) {
      throw new NotFoundException('Không tìm thấy lịch hẹn');
    }
    return appointment;
  }

  async getCustomerAppointments(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        profile: { select: { phone: true } },
      },
    });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản');
    }

    const customerMatches: Prisma.AppointmentWhereInput[] = [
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
    const counts = new Map(
      countsByStatus.map((row) => [row.status, row._count._all]),
    );

    return {
      totalToday,
      pending: counts.get(AppointmentStatus.PENDING) ?? 0,
      confirmed: counts.get(AppointmentStatus.CONFIRMED) ?? 0,
      completed: counts.get(AppointmentStatus.COMPLETED) ?? 0,
    };
  }

  async updateAppointment(
    id: number,
    dto: UpdateAppointmentDto,
    userId: number,
  ) {
    this.assertHasUpdateFields(dto);

    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.appointment.findFirst({
        where: { id, deletedAt: null },
        include: { slot: true },
      });
      if (!current) {
        throw new NotFoundException('Không tìm thấy lịch hẹn');
      }
      if (!ACTIVE_STATUSES.has(current.status)) {
        throw new ConflictException('Không thể chỉnh sửa lịch hẹn đã kết thúc');
      }

      const hasDate = dto.date !== undefined;
      const hasTime = dto.time !== undefined;
      if (hasDate !== hasTime) {
        throw new BadRequestException(
          'Khi đổi lịch cần gửi cả ngày và giờ hẹn',
        );
      }

      const updateData: Prisma.AppointmentUncheckedUpdateInput = {};
      if (dto.customerName !== undefined) {
        if (!dto.customerName) {
          throw new BadRequestException('Họ tên không được để trống');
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
          throw new BadRequestException('Model điện thoại không được để trống');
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
        const targetSlot = this.resolveSlot(dto.date!, dto.time!);
        if (targetSlot.startAt.getTime() !== current.slot.startAt.getTime()) {
          const newSlotId = await this.claimSlot(transaction, targetSlot);
          await this.releaseSlot(transaction, current.slotId);
          updateData.slotId = newSlotId;
          wasRescheduled = true;
        } else {
          updateData.slotId = current.slotId;
        }
      }

      const changed = await transaction.appointment.updateMany({
        where: { id, status: current.status, deletedAt: null },
        data: updateData,
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'Lịch hẹn vừa được cập nhật bởi người khác. Vui lòng tải lại.',
        );
      }
      const updated = await transaction.appointment.findFirst({
        where: { id },
        include: { slot: true },
      });
      if (!updated) {
        throw new NotFoundException('Không tìm thấy lịch hẹn');
      }
      if (wasRescheduled) {
        await this.recordStatusHistory(
          transaction,
          id,
          current.status,
          current.status,
          'RESCHEDULED',
          userId,
        );
      }
      return updated;
    });
  }

  async updateAppointmentStatus(
    id: number,
    dto: UpdateAppointmentStatusDto,
    userId: number,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.appointment.findFirst({
        where: { id, deletedAt: null },
        include: { slot: true },
      });
      if (!current) {
        throw new NotFoundException('Không tìm thấy lịch hẹn');
      }
      if (!ALLOWED_TRANSITIONS[current.status].includes(dto.status)) {
        throw new ConflictException(
          `Không thể chuyển lịch hẹn từ ${current.status} sang ${dto.status}`,
        );
      }

      if (
        dto.status === AppointmentStatus.CANCELLED ||
        dto.status === AppointmentStatus.NO_SHOW
      ) {
        await this.releaseSlot(transaction, current.slotId);
      }

      const changed = await transaction.appointment.updateMany({
        where: { id, status: current.status, deletedAt: null },
        data: { status: dto.status },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'Trạng thái lịch hẹn vừa được cập nhật bởi người khác. Vui lòng tải lại.',
        );
      }
      const updated = await transaction.appointment.findFirst({
        where: { id },
        include: { slot: true },
      });
      if (!updated) {
        throw new NotFoundException('Không tìm thấy lịch hẹn');
      }
      await this.recordStatusHistory(
        transaction,
        id,
        current.status,
        dto.status,
        'STATUS_CHANGED',
        userId,
        dto.reason,
      );
      return updated;
    });
  }

  async softDeleteAppointment(id: number, userId: number) {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.appointment.findFirst({
        where: { id, deletedAt: null },
      });
      if (!current) {
        throw new NotFoundException('Không tìm thấy lịch hẹn');
      }
      if (current.status === AppointmentStatus.COMPLETED) {
        throw new ConflictException(
          'Không thể xóa lịch hẹn đã hoàn thành; lịch sử cần được lưu lại',
        );
      }
      if (ACTIVE_STATUSES.has(current.status)) {
        await this.releaseSlot(transaction, current.slotId);
      }
      const deletedStatus = ACTIVE_STATUSES.has(current.status)
        ? AppointmentStatus.CANCELLED
        : current.status;

      const changed = await transaction.appointment.updateMany({
        where: { id, status: current.status, deletedAt: null },
        data: {
          status: deletedStatus,
          deletedAt: new Date(),
        },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'Lịch hẹn vừa được cập nhật bởi người khác. Vui lòng tải lại.',
        );
      }
      const deleted = await transaction.appointment.findFirst({
        where: { id },
        include: { slot: true },
      });
      if (!deleted) {
        throw new NotFoundException('Không tìm thấy lịch hẹn');
      }
      await this.recordStatusHistory(
        transaction,
        id,
        current.status,
        deletedStatus,
        'SOFT_DELETED',
        userId,
      );
      return deleted;
    });
  }

  private async createAppointmentRecord(
    dto: CreateAppointmentDto,
    actor: AppointmentActor,
    adminNote?: string,
  ) {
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
          status: AppointmentStatus.PENDING,
          slotId,
        },
        include: { slot: true },
      });
      await this.recordStatusHistory(
        transaction,
        appointment.id,
        null,
        AppointmentStatus.PENDING,
        'CREATED',
        actor.userId,
        undefined,
        actor.actorType,
      );

      return {
        ...appointment,
        startAt: appointment.slot.startAt.toISOString(),
        endAt: appointment.slot.endAt.toISOString(),
        date: dto.date,
        time: dto.time,
      };
    });
  }

  private buildAppointmentWhere(
    query: ListAppointmentsDto,
  ): Prisma.AppointmentWhereInput {
    const where: Prisma.AppointmentWhereInput = { deletedAt: null };
    if (query.status) where.status = query.status;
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
      if (
        (from && Number.isNaN(from.getTime())) ||
        (to && Number.isNaN(to.getTime()))
      ) {
        throw new BadRequestException('Khoảng thời gian không hợp lệ');
      }
      if (from && to && from.getTime() >= to.getTime()) {
        throw new BadRequestException(
          'Thời gian bắt đầu phải trước thời gian kết thúc',
        );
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

  private assertHasUpdateFields(dto: UpdateAppointmentDto): void {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException(
        'Cần cung cấp ít nhất một thông tin cập nhật',
      );
    }
  }

  private resolveSlot(date: string, time: string): GeneratedSlot {
    this.assertValidDate(date);
    this.assertNotPastDate(date);
    const slot = this.generateSlots(date).find(
      (candidate) => candidate.time === time,
    );
    if (!slot) {
      throw new BadRequestException('Khung giờ hẹn không hợp lệ');
    }
    if (slot.startAt.getTime() <= Date.now()) {
      throw new BadRequestException('Không thể đặt lịch vào thời gian đã qua');
    }
    return slot;
  }

  private async claimSlot(
    transaction: Prisma.TransactionClient,
    slot: GeneratedSlot,
  ): Promise<number> {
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
      throw new ConflictException(
        'Khung giờ này vừa có khách đặt. Vui lòng chọn giờ khác.',
      );
    }
    return reservedSlot.id;
  }

  private async releaseSlot(
    transaction: Prisma.TransactionClient,
    slotId: number,
  ): Promise<void> {
    const released = await transaction.appointmentSlot.updateMany({
      where: { id: slotId, bookedCount: { gt: 0 } },
      data: { bookedCount: { decrement: 1 } },
    });
    if (released.count !== 1) {
      throw new InternalServerErrorException(
        'Không thể đồng bộ sức chứa khung giờ; thay đổi đã được hủy',
      );
    }
  }

  private async recordStatusHistory(
    transaction: Prisma.TransactionClient,
    appointmentId: number,
    fromStatus: AppointmentStatus | null,
    toStatus: AppointmentStatus,
    action: string,
    actorId: number,
    reason?: string,
    actorType: StatusHistoryActorType = StatusHistoryActorType.ADMIN,
  ): Promise<void> {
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

  private generateSlots(date: string): GeneratedSlot[] {
    const openingMinutes = this.toMinutes(this.schedule.openingTime);
    const closingMinutes = this.toMinutes(this.schedule.closingTime);
    const slots: GeneratedSlot[] = [];

    for (
      let minutes = openingMinutes;
      minutes + this.schedule.slotDurationMinutes <= closingMinutes;
      minutes += this.schedule.slotDurationMinutes
    ) {
      const hours = Math.floor(minutes / 60);
      const remainder = minutes % 60;
      const time = `${String(hours).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
      const startAt = this.toUtcDate(date, time);
      slots.push({
        time,
        startAt,
        endAt: new Date(
          startAt.getTime() + this.schedule.slotDurationMinutes * 60_000,
        ),
      });
    }
    return slots;
  }

  private assertValidDate(date: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('Ngày hẹn phải có định dạng YYYY-MM-DD');
    }
    const [year, month, day] = date.split('-').map(Number);
    const parsedDate = new Date(Date.UTC(year, month - 1, day));
    if (
      parsedDate.getUTCFullYear() !== year ||
      parsedDate.getUTCMonth() !== month - 1 ||
      parsedDate.getUTCDate() !== day
    ) {
      throw new BadRequestException('Ngày hẹn không hợp lệ');
    }
  }

  private assertNotPastDate(date: string): void {
    if (date < this.getTodayInScheduleTimezone()) {
      throw new BadRequestException('Không thể đặt lịch vào ngày đã qua');
    }
  }

  private getTodayInScheduleTimezone(): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: this.schedule.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );
    return `${values.year}-${values.month}-${values.day}`;
  }

  private addDays(date: string, days: number): string {
    const [year, month, day] = date.split('-').map(Number);
    const value = new Date(Date.UTC(year, month - 1, day + days));
    return value.toISOString().slice(0, 10);
  }

  private toUtcDate(date: string, time: string): Date {
    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    return new Date(
      Date.UTC(
        year,
        month - 1,
        day,
        hours,
        minutes - VIETNAM_UTC_OFFSET_MINUTES,
      ),
    );
  }

  private toMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private createAppointmentCode(date: string): string {
    return `APT-${date.replace(/-/g, '')}-${randomBytes(8).toString('hex').toUpperCase()}`;
  }
}
