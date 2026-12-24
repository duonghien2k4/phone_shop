import { Module } from '@nestjs/common';
import { ClerkAuthGuard } from '../../common/guards/clerk-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminAppointmentsController } from './admin-appointments.controller';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';

@Module({
  controllers: [AppointmentsController, AdminAppointmentsController],
  providers: [AppointmentsService, ClerkAuthGuard, RolesGuard],
})
export class AppointmentsModule {}
