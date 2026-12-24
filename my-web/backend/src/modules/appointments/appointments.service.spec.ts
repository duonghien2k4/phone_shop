import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { AppointmentsService } from './appointments.service';

const CONFIG: Record<string, string | number> = {
  'appointments.timezone': 'Asia/Ho_Chi_Minh',
  'appointments.locationName': 'Sóc Mobile - Nguyễn Trãi',
  'appointments.locationAddress': '180 Nguyễn Trãi, Quận Thanh Xuân, Hà Nội',
  'appointments.openingTime': '08:00',
  'appointments.closingTime': '22:00',
  'appointments.slotDurationMinutes': 30,
  'appointments.capacityPerSlot': 1,
};

describe('AppointmentsService', () => {
  const appointmentSlot = {
    findMany: jest.fn(),
    upsert: jest.fn(),
    updateMany: jest.fn(),
  };
  const appointment = {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    updateMany: jest.fn(),
  };
  const appointmentStatusHistory = { create: jest.fn() };
  const user = { findUnique: jest.fn() };
  const transaction = {
    appointmentSlot,
    appointment,
    appointmentStatusHistory,
  };
  const transactionMock = jest.fn(
    (callback: (tx: typeof transaction) => Promise<unknown>) =>
      callback(transaction),
  );
  const prisma = {
    appointmentSlot,
    appointment,
    user,
    $transaction: transactionMock,
  } as unknown as PrismaService;
  const configService = {
    getOrThrow: (key: string) => CONFIG[key],
  } as ConfigService;
  const service = new AppointmentsService(prisma, configService);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns the configured 30-minute slots from 08:00 to 22:00', async () => {
    appointmentSlot.findMany.mockResolvedValue([]);

    const result = await service.getAvailableSlots('2099-12-31');

    expect(result.slots).toHaveLength(28);
    expect(result.slots[0].time).toBe('08:00');
    expect(result.slots[27].time).toBe('21:30');
    expect(result.slots.every((slot) => slot.available)).toBe(true);
  });

  it('marks a slot unavailable when its capacity is exhausted', async () => {
    appointmentSlot.findMany.mockResolvedValue([
      {
        startAt: new Date('2099-12-31T01:00:00.000Z'),
        bookedCount: 1,
      },
    ]);

    const result = await service.getAvailableSlots('2099-12-31');

    expect(result.slots[0]).toMatchObject({
      time: '08:00',
      available: false,
      remainingCapacity: 0,
    });
  });

  it('rejects dates in the past', async () => {
    await expect(
      service.getAvailableSlots('2020-01-01'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(appointmentSlot.findMany).not.toHaveBeenCalled();
  });

  it('looks up an appointment by its private appointment code', async () => {
    appointment.findFirst.mockResolvedValue({
      id: 4,
      appointmentCode: 'APT-20991231-ABCDEF0123456789',
      customerName: 'Nguyễn An',
      deviceModel: 'iPhone 13',
      status: 'PENDING',
      storeName: 'Sóc Mobile - Nguyễn Trãi',
      storeAddress: '180 Nguyễn Trãi, Quận Thanh Xuân, Hà Nội',
      slot: {
        startAt: new Date('2099-12-31T01:00:00.000Z'),
        endAt: new Date('2099-12-31T01:30:00.000Z'),
      },
    });

    const result = await service.lookupCustomerAppointment({
      appointmentCode: 'APT-20991231-ABCDEF0123456789',
    });

    expect(appointment.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          appointmentCode: 'APT-20991231-ABCDEF0123456789',
          deletedAt: null,
        },
      }),
    );
    expect(result).toMatchObject({
      appointmentCode: 'APT-20991231-ABCDEF0123456789',
      deviceModel: 'iPhone 13',
      startAt: '2099-12-31T01:00:00.000Z',
    });
  });

  it('does not disclose appointment details for an unknown appointment code', async () => {
    appointment.findFirst.mockResolvedValue(null);

    await expect(
      service.lookupCustomerAppointment({
        appointmentCode: 'APT-20991231-ABCDEF0123456789',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lists appointments matching the signed-in customer email or phone', async () => {
    const startAt = new Date('2099-12-31T01:00:00.000Z');
    user.findUnique.mockResolvedValue({
      email: 'customer@example.com',
      profile: { phone: '0901234567' },
    });
    appointment.findMany.mockResolvedValue([
      {
        id: 4,
        appointmentCode: 'APT-20991231-ABCDEF0123456789',
        customerName: 'Nguyễn An',
        deviceModel: 'iPhone 13',
        status: 'PENDING',
        storeName: 'Sóc Mobile - Nguyễn Trãi',
        storeAddress: '180 Nguyễn Trãi, Quận Thanh Xuân, Hà Nội',
        slot: {
          startAt,
          endAt: new Date('2099-12-31T01:30:00.000Z'),
        },
      },
    ]);

    const results = await service.getCustomerAppointments(4);

    expect(appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          deletedAt: null,
          OR: [
            {
              customerEmail: {
                equals: 'customer@example.com',
                mode: 'insensitive',
              },
            },
            { customerPhone: '0901234567' },
          ],
        },
      }),
    );
    expect(results[0].startAt).toBe(startAt.toISOString());
  });

  it('atomically claims a slot before creating a pending appointment', async () => {
    appointmentSlot.upsert.mockResolvedValue({ id: 8 });
    appointmentSlot.updateMany.mockResolvedValue({ count: 1 });
    appointment.create.mockResolvedValue({
      id: 4,
      appointmentCode: 'APT-20991231-ABCDEF12',
      customerName: 'Nguyễn An',
      customerPhone: '0901234567',
      customerEmail: null,
      deviceModel: 'iPhone 13',
      deviceCondition: null,
      customerNote: null,
      storeName: 'Sóc Mobile - Nguyễn Trãi',
      storeAddress: '180 Nguyễn Trãi, Quận Thanh Xuân, Hà Nội',
      status: 'PENDING',
      createdAt: new Date('2099-01-01T00:00:00.000Z'),
      slot: {
        startAt: new Date('2099-12-31T01:00:00.000Z'),
        endAt: new Date('2099-12-31T01:30:00.000Z'),
      },
    });

    const dto: CreateAppointmentDto = {
      date: '2099-12-31',
      time: '08:00',
      customerName: 'Nguyễn An',
      customerPhone: '0901234567',
      deviceModel: 'iPhone 13',
    };
    const result = await service.createAppointment(dto);

    expect(appointmentSlot.updateMany).toHaveBeenCalledWith({
      where: { id: 8, bookedCount: { lt: 1 } },
      data: { bookedCount: { increment: 1 } },
    });
    expect(appointment.create).toHaveBeenCalledTimes(1);
    expect(result.status).toBe('PENDING');
    expect(result.time).toBe('08:00');
  });

  it('does not create an appointment when the slot capacity is already full', async () => {
    appointmentSlot.upsert.mockResolvedValue({ id: 8 });
    appointmentSlot.updateMany.mockResolvedValue({ count: 0 });

    const dto: CreateAppointmentDto = {
      date: '2099-12-31',
      time: '08:00',
      customerName: 'Nguyễn An',
      customerPhone: '0901234567',
      deviceModel: 'iPhone 13',
    };

    await expect(service.createAppointment(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(appointment.create).not.toHaveBeenCalled();
  });

  it('records an admin status transition and releases the cancelled slot', async () => {
    appointmentSlot.updateMany.mockResolvedValue({ count: 1 });
    appointment.updateMany.mockResolvedValue({ count: 1 });
    appointment.findFirst
      .mockResolvedValueOnce({
        id: 4,
        slotId: 8,
        status: 'CONFIRMED',
        deletedAt: null,
        slot: {
          startAt: new Date('2099-12-31T01:00:00.000Z'),
          endAt: new Date('2099-12-31T01:30:00.000Z'),
        },
      })
      .mockResolvedValueOnce({
        id: 4,
        status: 'CANCELLED',
        slot: {},
      });

    await service.updateAppointmentStatus(4, { status: 'CANCELLED' }, 21);

    expect(appointmentSlot.updateMany).toHaveBeenCalledWith({
      where: { id: 8, bookedCount: { gt: 0 } },
      data: { bookedCount: { decrement: 1 } },
    });
    expect(appointment.updateMany).toHaveBeenCalledWith({
      where: { id: 4, status: 'CONFIRMED', deletedAt: null },
      data: { status: 'CANCELLED' },
    });
    expect(appointmentStatusHistory.create).toHaveBeenCalledWith({
      data: {
        appointmentId: 4,
        fromStatus: 'CONFIRMED',
        toStatus: 'CANCELLED',
        action: 'STATUS_CHANGED',
        actorId: 21,
        actorType: 'ADMIN',
        reason: null,
      },
    });
  });

  it('rejects invalid status transitions without updating the appointment', async () => {
    appointment.findFirst.mockResolvedValue({
      id: 4,
      slotId: 8,
      status: 'PENDING',
      deletedAt: null,
    });

    await expect(
      service.updateAppointmentStatus(4, { status: 'COMPLETED' }, 21),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(appointment.updateMany).not.toHaveBeenCalled();
    expect(appointmentSlot.updateMany).not.toHaveBeenCalled();
  });

  it('does not free a new slot when a reschedule loses the capacity race', async () => {
    appointment.findFirst.mockResolvedValue({
      id: 4,
      slotId: 8,
      status: 'CONFIRMED',
      deletedAt: null,
      slot: { startAt: new Date('2099-12-31T01:00:00.000Z') },
    });
    appointmentSlot.upsert.mockResolvedValue({ id: 9 });
    appointmentSlot.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.updateAppointment(4, { date: '2099-12-31', time: '09:00' }, 21),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(appointment.updateMany).not.toHaveBeenCalled();
  });

  it('rejects times outside the configured schedule before opening a transaction', async () => {
    const dto: CreateAppointmentDto = {
      date: '2099-12-31',
      time: '22:00',
      customerName: 'Nguyễn An',
      customerPhone: '0901234567',
      deviceModel: 'iPhone 13',
    };

    await expect(service.createAppointment(dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(transactionMock.mock.calls).toHaveLength(0);
  });
});
