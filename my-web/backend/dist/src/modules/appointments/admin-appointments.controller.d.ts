import type { UserPayload } from '../../common/decorators/get-user.decorator';
import { CreateAdminAppointmentDto } from './dto/create-admin-appointment.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
import { AppointmentsService } from './appointments.service';
export declare class AdminAppointmentsController {
    private readonly appointmentsService;
    constructor(appointmentsService: AppointmentsService);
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
    getStatistics(): Promise<{
        totalToday: number;
        pending: number;
        confirmed: number;
        completed: number;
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
    createAppointment(dto: CreateAdminAppointmentDto, user: UserPayload): Promise<{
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
    updateAppointment(id: number, dto: UpdateAppointmentDto, user: UserPayload): Promise<{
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
    updateAppointmentStatus(id: number, dto: UpdateAppointmentStatusDto, user: UserPayload): Promise<{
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
    deleteAppointment(id: number, user: UserPayload): Promise<{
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
}
