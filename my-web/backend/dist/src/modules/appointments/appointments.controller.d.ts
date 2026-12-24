import type { UserPayload } from '../../common/decorators/get-user.decorator';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { LookupAppointmentDto } from './dto/lookup-appointment.dto';
import { AppointmentsService } from './appointments.service';
export declare class AppointmentsController {
    private readonly appointmentsService;
    constructor(appointmentsService: AppointmentsService);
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
    getMyAppointments(user: UserPayload): Promise<{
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
    lookupAppointment(dto: LookupAppointmentDto): Promise<{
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
}
