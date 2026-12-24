import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { GetUser } from '../../common/decorators/get-user.decorator';
import type { UserPayload } from '../../common/decorators/get-user.decorator';
import { ClerkAuthGuard } from '../../common/guards/clerk-auth.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@UseGuards(ClerkAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  findMyOrders(@GetUser() user: UserPayload) {
    return this.ordersService.findMyOrders(user.sub);
  }

  @Get(':id')
  findById(
    @GetUser() user: UserPayload,
    @Param('id', ParseIntPipe) orderId: number,
  ) {
    return this.ordersService.findById(user.sub, orderId);
  }

  @Post()
  createOrder(
    @GetUser() user: UserPayload,
    @Body() dto: CreateOrderDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const key = idempotencyKey?.trim();
    if (!key || key.length > 128) {
      throw new BadRequestException(
        'Header Idempotency-Key là bắt buộc và tối đa 128 ký tự',
      );
    }
    return this.ordersService.createOrder(user.sub, dto, key);
  }

  @Post(':id/stripe-checkout')
  createStripeCheckout(
    @GetUser() user: UserPayload,
    @Param('id', ParseIntPipe) orderId: number,
  ) {
    return this.ordersService.createStripeCheckout(user.sub, orderId);
  }
}
