import {
  InventoryAllocationStatus,
  OrderStatus,
  PaymentStatus,
} from '@prisma/client';
import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AdminService } from './admin.service';

describe('AdminService dashboard statistics', () => {
  it('recognizes revenue on the payment date and keeps legacy paid orders', async () => {
    const year = new Date().getUTCFullYear();
    const januaryPaidOrder = {
      createdAt: new Date(Date.UTC(year, 0, 10)),
      updatedAt: new Date(Date.UTC(year, 0, 10)),
      total: 250000,
      subtotal: 250000,
      discount: 0,
      shippingFee: 0,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: 'COD',
      items: [{ quantity: 1, unitCostSnapshot: 150000 }],
    };
    const januaryPendingOrder = {
      createdAt: new Date(Date.UTC(year, 0, 15)),
      total: 100000,
      subtotal: 100000,
      discount: 0,
      shippingFee: 0,
      paymentStatus: PaymentStatus.PENDING,
      paymentMethod: 'COD',
      items: [{ quantity: 1, unitCostSnapshot: 60000 }],
    };
    const februaryPaidOrder = {
      createdAt: new Date(Date.UTC(year, 1, 5)),
      updatedAt: new Date(Date.UTC(year, 1, 5)),
      total: 500000,
      subtotal: 500000,
      discount: 0,
      shippingFee: 0,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: 'VNPAY',
      items: [{ quantity: 1, unitCostSnapshot: 350000 }],
    };
    const marchPaidOrderWithoutCost = {
      createdAt: new Date(Date.UTC(year, 2, 8)),
      updatedAt: new Date(Date.UTC(year, 2, 8)),
      total: 125000,
      subtotal: 125000,
      discount: 0,
      shippingFee: 0,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: 'MOMO',
      items: [{ quantity: 1, unitCostSnapshot: null }],
    };
    const previousYearOrderPaidThisYear = {
      createdAt: new Date(Date.UTC(year - 1, 11, 20)),
      updatedAt: new Date(Date.UTC(year, 2, 10)),
      total: 175000,
      subtotal: 175000,
      discount: 0,
      paymentMethod: 'CARD',
      payment: {
        amount: 175000,
        paidAt: new Date(Date.UTC(year, 2, 10)),
      },
      items: [{ quantity: 1, unitCostSnapshot: 100000 }],
    };
    const legacyPaidOrderWithoutPayment = {
      createdAt: new Date(Date.UTC(year - 1, 10, 5)),
      updatedAt: new Date(Date.UTC(year, 3, 5)),
      total: 80000,
      subtotal: 80000,
      discount: 0,
      paymentMethod: 'CASH',
      payment: null,
      items: [{ quantity: 1, unitCostSnapshot: 50000 }],
    };
    const orderFindMany = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        januaryPaidOrder,
        januaryPendingOrder,
        februaryPaidOrder,
        marchPaidOrderWithoutCost,
      ])
      .mockResolvedValueOnce([
        {
          ...januaryPaidOrder,
          payment: {
            amount: 250000,
            paidAt: new Date(Date.UTC(year, 0, 11)),
          },
        },
        {
          ...februaryPaidOrder,
          payment: {
            amount: 500000,
            paidAt: new Date(Date.UTC(year, 1, 6)),
          },
        },
        {
          ...marchPaidOrderWithoutCost,
          payment: {
            amount: 125000,
            paidAt: new Date(Date.UTC(year, 2, 8)),
          },
        },
        previousYearOrderPaidThisYear,
        legacyPaidOrderWithoutPayment,
      ]);
    const groupBy = jest.fn().mockResolvedValue([]);
    const prisma = {
      order: {
        count: jest.fn().mockResolvedValue(3),
        findMany: orderFindMany,
      },
      product: { count: jest.fn().mockResolvedValue(0) },
      inventory: { count: jest.fn().mockResolvedValue(0) },
      user: { count: jest.fn().mockResolvedValue(0) },
      orderItem: { groupBy },
    } as unknown as PrismaService;
    const service = new AdminService(prisma);

    const result = await service.getDashboardStats();

    expect(result.year).toBe(year);
    expect(groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          order: {
            is: {
              paymentStatus: PaymentStatus.PAID,
              createdAt: {
                gte: new Date(Date.UTC(year, 0, 1)),
                lt: new Date(Date.UTC(year + 1, 0, 1)),
              },
            },
          },
        },
      }),
    );
    expect(result.monthlyData[0]).toEqual({
      month: 'Th 1',
      revenue: 250000,
      grossProfit: 100000,
      orders: 2,
      paidOrders: 1,
    });
    expect(result.monthlyData[1]).toEqual({
      month: 'Th 2',
      revenue: 500000,
      grossProfit: 150000,
      orders: 1,
      paidOrders: 1,
    });
    expect(result.monthlyData[2]).toEqual({
      month: 'Th 3',
      revenue: 300000,
      grossProfit: 75000,
      orders: 1,
      paidOrders: 2,
    });
    expect(result.monthlyData[3]).toEqual({
      month: 'Th 4',
      revenue: 80000,
      grossProfit: 30000,
      orders: 0,
      paidOrders: 1,
    });
    expect(result.monthlyData).toHaveLength(12);
    expect(orderFindMany).toHaveBeenNthCalledWith(1, {
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { email: true, profile: { select: { fullName: true } } } },
        items: true,
      },
    });
    expect(orderFindMany).toHaveBeenNthCalledWith(2, {
      where: {
        createdAt: {
          gte: new Date(Date.UTC(year, 0, 1)),
          lt: new Date(Date.UTC(year + 1, 0, 1)),
        },
      },
      select: {
        createdAt: true,
        total: true,
        subtotal: true,
        discount: true,
        paymentStatus: true,
        paymentMethod: true,
        items: {
          select: {
            quantity: true,
            unitCostSnapshot: true,
            variant: {
              select: {
                purchasePrice: true,
              },
            },
          },
        },
      },
    });
    expect(orderFindMany).toHaveBeenNthCalledWith(3, {
      where: {
        OR: [
          { payment: { is: { status: PaymentStatus.PAID } } },
          {
            payment: { is: null },
            paymentStatus: PaymentStatus.PAID,
          },
        ],
      },
      select: {
        createdAt: true,
        updatedAt: true,
        total: true,
        subtotal: true,
        discount: true,
        paymentMethod: true,
        payment: {
          select: {
            amount: true,
            paidAt: true,
          },
        },
        items: {
          select: {
            quantity: true,
            unitCostSnapshot: true,
            variant: {
              select: {
                purchasePrice: true,
              },
            },
          },
        },
      },
    });
    expect(result.overview.totalRevenue).toBe(1130000);
    expect(result.overview.yearToDateGrossProfit).toBe(355000);
    expect(result.overview.yearToDateRevenue).toBe(1130000);
    expect(result.overview.yearToDatePaidOrders).toBe(5);
    expect(result.overview.yearToDatePaidOrdersWithCost).toBe(4);
    expect(result.overview.yearToDatePaidOrdersMissingCost).toBe(1);
    expect(result.paymentMethodData).toEqual([
      { paymentMethod: 'COD', revenue: 250000, orders: 1 },
      { paymentMethod: 'VNPAY', revenue: 500000, orders: 1 },
      { paymentMethod: 'MOMO', revenue: 125000, orders: 1 },
      { paymentMethod: 'CARD', revenue: 175000, orders: 1 },
      { paymentMethod: 'CASH', revenue: 80000, orders: 1 },
    ]);
  });

  it('rejects a negative purchase cost when creating a variant', async () => {
    const createVariant = jest.fn();
    const prisma = {
      productVariant: { create: createVariant },
    } as unknown as PrismaService;
    const service = new AdminService(prisma);

    await expect(
      service.createVariant(12, {
        storage: '256GB',
        price: 25000000,
        purchasePrice: -1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(createVariant).not.toHaveBeenCalled();
  });

  it('stores the entered purchase cost on the default product variant', async () => {
    const createProduct = jest.fn().mockResolvedValue({});
    const prisma = {
      product: { create: createProduct },
    } as unknown as PrismaService;
    const service = new AdminService(prisma);

    await service.createProduct({
      name: 'Test phone',
      basePrice: 30000000,
      salePrice: 28000000,
      purchasePrice: 22000000,
      brandId: 1,
      categoryId: 1,
    });

    expect(createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          variants: {
            create: [
              expect.objectContaining({
                storage: '128GB',
                purchasePrice: 22000000,
              }),
            ],
          },
        }),
      }),
    );
  });

  describe('AdminService order inventory allocation', () => {
    const createService = (
      currentOrder: Record<string, unknown>,
      rawAffectedRows = 1,
    ) => {
      const transaction = {
        order: {
          findUnique: jest.fn().mockResolvedValue(currentOrder),
          update: jest.fn().mockImplementation(({ data }) =>
            Promise.resolve({ ...currentOrder, ...data, payment: null }),
          ),
        },
        $executeRaw: jest.fn().mockResolvedValue(rawAffectedRows),
        payment: {
          update: jest.fn(),
          upsert: jest.fn().mockResolvedValue({ id: 8, status: PaymentStatus.PAID }),
        },
      };
      const prisma = {
        $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
          callback(transaction),
        ),
      } as unknown as PrismaService;
      return { service: new AdminService(prisma), transaction };
    };

    const pendingOrder = {
      id: 34,
      status: OrderStatus.PENDING,
      inventoryAllocationStatus: InventoryAllocationStatus.RESERVED,
      paymentMethod: 'CASH',
      total: 123000,
      items: [{ variantId: 12, quantity: 2, productName: 'Phone' }],
    };

    it('commits reserved stock when an order is confirmed', async () => {
      const { service, transaction } = createService(pendingOrder);

      await service.updateOrderStatus(34, OrderStatus.CONFIRMED);

      expect(transaction.$executeRaw).toHaveBeenCalledTimes(1);
      expect(transaction.$executeRaw.mock.calls[0][0].join('')).toContain(
        '"stock" = "stock" - ',
      );
      expect(transaction.$executeRaw.mock.calls[0][0].join('')).toContain(
        '"reserved" = "reserved" - ',
      );
      expect(transaction.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: OrderStatus.CONFIRMED,
            inventoryAllocationStatus: InventoryAllocationStatus.COMMITTED,
          }),
        }),
      );
    });

    it('releases reserved stock without reducing physical stock when cancelled', async () => {
      const { service, transaction } = createService(pendingOrder);

      await service.updateOrderStatus(34, OrderStatus.CANCELLED);

      const query = transaction.$executeRaw.mock.calls[0][0].join('');
      expect(query).toContain('"reserved" = "reserved" - ');
      expect(query).not.toContain('"stock" = "stock" - ');
      expect(transaction.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            inventoryAllocationStatus: InventoryAllocationStatus.RELEASED,
          }),
        }),
      );
    });

    it('restores stock when a previously committed pending order is cancelled', async () => {
      const legacyOrder = {
        ...pendingOrder,
        inventoryAllocationStatus: InventoryAllocationStatus.COMMITTED,
      };
      const { service, transaction } = createService(legacyOrder);

      await service.updateOrderStatus(34, OrderStatus.CANCELLED);

      const query = transaction.$executeRaw.mock.calls[0][0].join('');
      expect(query).toContain('"stock" = "stock" + ');
      expect(query).not.toContain('"reserved" = "reserved" - ');
      expect(transaction.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            inventoryAllocationStatus: InventoryAllocationStatus.RELEASED,
          }),
        }),
      );
    });

    it('does not confirm an order if its reserved quantity is missing', async () => {
      const { service, transaction } = createService(pendingOrder, 0);

      await expect(
        service.updateOrderStatus(34, OrderStatus.CONFIRMED),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(transaction.order.update).not.toHaveBeenCalled();
    });

    it('creates a payment record when an admin marks a legacy order as paid', async () => {
      const { service, transaction } = createService(pendingOrder);

      const updated = await service.updateOrderStatus(
        34,
        OrderStatus.CONFIRMED,
        PaymentStatus.PAID,
      );

      expect(transaction.payment.upsert).toHaveBeenCalledWith({
        where: { orderId: 34 },
        update: {
          status: PaymentStatus.PAID,
          paidAt: expect.any(Date),
        },
        create: {
          orderId: 34,
          method: 'CASH',
          status: PaymentStatus.PAID,
          amount: 123000,
          paidAt: expect.any(Date),
        },
      });
      expect(updated.payment).toEqual({ id: 8, status: PaymentStatus.PAID });
    });
  });
});
