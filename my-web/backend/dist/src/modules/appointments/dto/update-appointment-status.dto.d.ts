import { AppointmentStatus } from '@prisma/client';
export declare class UpdateAppointmentStatusDto {
    status: AppointmentStatus;
    reason?: string;
}
