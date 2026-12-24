import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { CreateAdminAppointmentDto } from './dto/create-admin-appointment.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { LookupAppointmentDto } from './dto/lookup-appointment.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
export declare class AppointmentsService {
    private readonly prisma;
    private readonly schedule;
    constructor(prisma: PrismaService, configService: ConfigService);
    getAvailableSlots(date: string): Promise<{
        date: string;
        locationName: string;
        locationAddress: string;
        slots: {
            time: string;
            startAt: string;
            available: boolean;
            isPast: boolean;
            remainingCapacity: number;
        }[];
    }>;
    createAppointment(dto: CreateAppointmentDto): Promise<{
        startAt: string;
        endAt: string;
        date: string;
        time: string;
        slot: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            startAt: Date;
            endAt: Date;
            capacity: number;
            bookedCount: number;
        };
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        customerName: string;
        customerPhone: string;
        customerEmail: string | null;
        storeAddress: string;
        deviceModel: string;
        deviceCondition: string | null;
        customerNote: string | null;
        adminNote: string | null;
        appointmentCode: string;
        storeName: string;
        deletedAt: Date | null;
        slotId: number;
    }>;
    lookupCustomerAppointment(dto: LookupAppointmentDto): Promise<{
        startAt: string;
        endAt: string;
        id: number;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        customerName: string;
        storeAddress: string;
        deviceModel: string;
        appointmentCode: string;
        storeName: string;
        slot: {
            startAt: Date;
            endAt: Date;
        };
    }>;
    createAdminAppointment(dto: CreateAdminAppointmentDto, userId: number): Promise<{
        startAt: string;
        endAt: string;
        date: string;
        time: string;
        slot: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            startAt: Date;
            endAt: Date;
            capacity: number;
            bookedCount: number;
        };
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        customerName: string;
        customerPhone: string;
        customerEmail: string | null;
        storeAddress: string;
        deviceModel: string;
        deviceCondition: string | null;
        customerNote: string | null;
        adminNote: string | null;
        appointmentCode: string;
        storeName: string;
        deletedAt: Date | null;
        slotId: number;
    }>;
    getAppointments(query: ListAppointmentsDto): Promise<{
        items: ({
            slot: {
                id: number;
                createdAt: Date;
                updatedAt: Date;
                startAt: Date;
                endAt: Date;
                capacity: number;
                bookedCount: number;
            };
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.AppointmentStatus;
            customerName: string;
            customerPhone: string;
            customerEmail: string | null;
            storeAddress: string;
            deviceModel: string;
            deviceCondition: string | null;
            customerNote: string | null;
            adminNote: string | null;
            appointmentCode: string;
            storeName: string;
            deletedAt: Date | null;
            slotId: number;
        })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getAppointment(id: number): Promise<{
        statusHistory: {
            id: number;
            createdAt: Date;
            reason: string | null;
            fromStatus: import("@prisma/client").$Enums.AppointmentStatus | null;
            toStatus: import("@prisma/client").$Enums.AppointmentStatus;
            action: string;
            actorId: number | null;
            actorType: import("@prisma/client").$Enums.StatusHistoryActorType;
            appointmentId: number;
        }[];
        slot: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            startAt: Date;
            endAt: Date;
            capacity: number;
            bookedCount: number;
        };
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        customerName: string;
        customerPhone: string;
        customerEmail: string | null;
        storeAddress: string;
        deviceModel: string;
        deviceCondition: string | null;
        customerNote: string | null;
        adminNote: string | null;
        appointmentCode: string;
        storeName: string;
        deletedAt: Date | null;
        slotId: number;
    }>;
    getCustomerAppointments(userId: number): Promise<{
        startAt: string;
        endAt: string;
        id: number;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        customerName: string;
        storeAddress: string;
        deviceModel: string;
        appointmentCode: string;
        storeName: string;
        slot: {
            startAt: Date;
            endAt: Date;
        };
    }[]>;
    getStatistics(): Promise<{
        totalToday: number;
        pending: number;
        confirmed: number;
        completed: number;
    }>;
    updateAppointment(id: number, dto: UpdateAppointmentDto, userId: number): Promise<{
        slot: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            startAt: Date;
            endAt: Date;
            capacity: number;
            bookedCount: number;
        };
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        customerName: string;
        customerPhone: string;
        customerEmail: string | null;
        storeAddress: string;
        deviceModel: string;
        deviceCondition: string | null;
        customerNote: string | null;
        adminNote: string | null;
        appointmentCode: string;
        storeName: string;
        deletedAt: Date | null;
        slotId: number;
    }>;
    updateAppointmentStatus(id: number, dto: UpdateAppointmentStatusDto, userId: number): Promise<{
        slot: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            startAt: Date;
            endAt: Date;
            capacity: number;
            bookedCount: number;
        };
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        customerName: string;
        customerPhone: string;
        customerEmail: string | null;
        storeAddress: string;
        deviceModel: string;
        deviceCondition: string | null;
        customerNote: string | null;
        adminNote: string | null;
        appointmentCode: string;
        storeName: string;
        deletedAt: Date | null;
        slotId: number;
    }>;
    softDeleteAppointment(id: number, userId: number): Promise<{
        slot: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            startAt: Date;
            endAt: Date;
            capacity: number;
            bookedCount: number;
        };
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AppointmentStatus;
        customerName: string;
        customerPhone: string;
        customerEmail: string | null;
        storeAddress: string;
        deviceModel: string;
        deviceCondition: string | null;
        customerNote: string | null;
        adminNote: string | null;
        appointmentCode: string;
        storeName: string;
        deletedAt: Date | null;
        slotId: number;
    }>;
    private createAppointmentRecord;
    private buildAppointmentWhere;
    private assertHasUpdateFields;
    private resolveSlot;
    private claimSlot;
    private releaseSlot;
    private recordStatusHistory;
    private generateSlots;
    private assertValidDate;
    private assertNotPastDate;
    private getTodayInScheduleTimezone;
    private addDays;
    private toUtcDate;
    private toMinutes;
    private createAppointmentCode;
}
