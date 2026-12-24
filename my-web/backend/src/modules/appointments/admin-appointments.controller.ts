import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClerkAuthGuard } from '../../common/guards/clerk-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import type { UserPayload } from '../../common/decorators/get-user.decorator';
import { CreateAdminAppointmentDto } from './dto/create-admin-appointment.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
import { AppointmentsService } from './appointments.service';

@UseGuards(ClerkAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/appointments')
export class AdminAppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get()
  getAppointments(@Query() query: ListAppointmentsDto) {
    return this.appointmentsService.getAppointments(query);
  }

  @Get('statistics')
  getStatistics() {
    return this.appointmentsService.getStatistics();
  }

  @Get(':id')
  getAppointment(@Param('id', ParseIntPipe) id: number) {
    return this.appointmentsService.getAppointment(id);
  }

  @Post()
  createAppointment(
    @Body() dto: CreateAdminAppointmentDto,
    @GetUser() user: UserPayload,
  ) {
    return this.appointmentsService.createAdminAppointment(dto, user.sub);
  }

  @Patch(':id')
  updateAppointment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAppointmentDto,
    @GetUser() user: UserPayload,
  ) {
    return this.appointmentsService.updateAppointment(id, dto, user.sub);
  }

  @Patch(':id/status')
  updateAppointmentStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAppointmentStatusDto,
    @GetUser() user: UserPayload,
  ) {
    return this.appointmentsService.updateAppointmentStatus(id, dto, user.sub);
  }

  @Delete(':id')
  deleteAppointment(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: UserPayload,
  ) {
    return this.appointmentsService.softDeleteAppointment(id, user.sub);
  }
}
