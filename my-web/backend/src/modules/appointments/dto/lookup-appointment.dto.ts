import { IsString, Matches } from 'class-validator';

export class LookupAppointmentDto {
  @IsString()
  @Matches(/^APT-\d{8}-[A-F0-9]{16}$/)
  appointmentCode: string;
}
