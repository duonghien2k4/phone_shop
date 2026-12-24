import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { GetUser } from '../../common/decorators/get-user.decorator';
import type { UserPayload } from '../../common/decorators/get-user.decorator';
import { ClerkAuthGuard } from '../../common/guards/clerk-auth.guard';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { LookupAppointmentDto } from './dto/lookup-appointment.dto';
import { AppointmentsService } from './appointments.service';

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get('available-slots')
  getAvailableSlots(@Query('date') date: string) {
    return this.appointmentsService.getAvailableSlots(date);
  }

  @Get('mine')
  @UseGuards(ClerkAuthGuard)
  getMyAppointments(@GetUser() user: UserPayload) {
    return this.appointmentsService.getCustomerAppointments(user.sub);
  }

  @Post('lookup')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  lookupAppointment(@Body() dto: LookupAppointmentDto) {
    return this.appointmentsService.lookupCustomerAppointment(dto);
  }

  @Post()
  createAppointment(@Body() dto: CreateAppointmentDto) {
    return this.appointmentsService.createAppointment(dto);
  }
}
