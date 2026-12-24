import { IsOptional, IsString, MaxLength } from 'class-validator';
import { CreateAppointmentDto } from './create-appointment.dto';

export class CreateAdminAppointmentDto extends CreateAppointmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  adminNote?: string;
}
