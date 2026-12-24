import { Module } from '@nestjs/common';
import { ClerkAuthGuard } from '../../common/guards/clerk-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { InstallmentAdminController } from './installment-admin.controller';
import { InstallmentController } from './installment.controller';
import { InstallmentService } from './installment.service';

@Module({
  controllers: [InstallmentController, InstallmentAdminController],
  providers: [InstallmentService, ClerkAuthGuard, RolesGuard],
  exports: [InstallmentService],
})
export class InstallmentModule {}
