import { BadRequestException, ConflictException } from '@nestjs/common';
import { PaymentMethod, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { ConfigService } from '@nestjs/config';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  it('replays the original order for a repeated idempotency key', async () => {
    const findOrder = jest.fn().mockResolvedValue(null);
    const createOrder = jest.fn().mockResolvedValue({
      id: 33,
      paymentStatus: 'PENDING',
      items: [],
    });
    const transaction = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      cart: {
        findUnique: jest.fn().mockResolvedValue({
          id: 8,
          items: [
            {
              variantId: 12,
              quantity: 1,
              variant: {
                productId: 5,
                product: { id: 5, name: 'Phone' },
                color: 'Black',
                storage: '128GB',
                imageUrl: null,
                price: 100,
                purchasePrice: 65,
              },
            },
          ],
        }),
      },
      $executeRaw: jest.fn().mockResolvedValue(1),
      order: { findFirst: findOrder, create: createOrder },
      cartItem: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
      user: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const service = new OrdersService(
      prisma,
      { get: jest.fn().mockReturnValue(false) } as unknown as ConfigService,
    );
    const dto = {
      variantIds: [12],
      shippingFee: 0,
      discount: 0,
      paymentMethod: 'COD' as const,
      shippingAddress: {
        name: 'Customer',
        phone: '0900000000',
        address: 'Address',
        city: 'Hồ Chí Minh',
        fulfillmentMode: 'HOME_DELIVERY' as const,
      },
    };

    const firstOrder = await service.createOrder(4, dto, 'checkout-key-1');
    const savedOrderData = createOrder.mock.calls[0][0].data;
    findOrder.mockResolvedValue({
      id: firstOrder.id,
      ...savedOrderData,
      items: [],
    });
    const retryOrder = await service.createOrder(4, dto, 'checkout-key-1');

    expect(retryOrder.id).toBe(firstOrder.id);
    expect(createOrder).toHaveBeenCalledTimes(1);
    expect(transaction.cart.findUnique).toHaveBeenCalledTimes(1);
    expect(transaction.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it('rejects reusing an idempotency key with a different request', async () => {
    const transaction = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      order: {
        findFirst: jest.fn().mockResolvedValue({
          id: 33,
          idempotencyRequestHash: 'different-request-hash',
          items: [],
        }),
      },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
    } as unknown as PrismaService;
    const service = new OrdersService(
      prisma,
      { get: jest.fn() } as unknown as ConfigService,
    );

    await expect(
      service.createOrder(
        4,
        {
          variantIds: [12],
          shippingFee: 0,
          discount: 0,
          paymentMethod: 'COD',
          shippingAddress: {
            name: 'Customer',
            phone: '0900000000',
            address: 'Address',
            city: 'Hồ Chí Minh',
            fulfillmentMode: 'HOME_DELIVERY',
          },
        },
        'checkout-key-1',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects a store sale when stock was reserved by a concurrent checkout', async () => {
    const transaction = {
      productVariant: {
        findUnique: jest.fn().mockResolvedValue({
          id: 12,
          productId: 5,
          product: { id: 5, name: 'Phone' },
          color: 'Black',
          storage: '128GB',
          imageUrl: null,
          price: 100,
          purchasePrice: 65,
          inventory: { stock: 2, reserved: 0 },
        }),
      },
      $executeRaw: jest.fn().mockResolvedValue(0),
      order: { create: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
    } as unknown as PrismaService;
    const service = new OrdersService(
      prisma,
      { get: jest.fn() } as unknown as ConfigService,
    );

    await expect(
      service.createStoreOrder(4, {
        customerName: 'Customer',
        customerPhone: '0900000000',
        paymentMethod: PaymentMethod.CASH,
        paymentStatus: PaymentStatus.PAID,
        items: [{ variantId: 12, quantity: 2 }],
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.$executeRaw.mock.calls[0][0].join('')).toContain(
      '"stock" - "reserved" >= ',
    );
    expect(transaction.order.create).not.toHaveBeenCalled();
  });

  it('should return empty list when user has no orders', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = {
      order: {
        findMany,
      },
    } as unknown as PrismaService;

    const configService = { get: jest.fn() } as unknown as ConfigService;
    const service = new OrdersService(prisma, configService);

    await expect(service.findMyOrders(1)).resolves.toEqual([]);
    expect(findMany.mock.calls[0][0].include.items.select).not.toHaveProperty(
      'unitCostSnapshot',
    );
  });

  it('reserves inventory and creates a pending order without reducing physical stock', async () => {
    const transaction = {
      cart: {
        findUnique: jest.fn().mockResolvedValue({
          id: 8,
          items: [
            {
              variantId: 12,
              quantity: 2,
              variant: {
                productId: 5,
                name: undefined,
                product: { id: 5, name: 'Phone' },
                color: 'Black',
                storage: '128GB',
                imageUrl: null,
                price: 100,
                purchasePrice: 65,
              },
            },
          ],
        }),
      },
      $executeRaw: jest.fn().mockResolvedValue(1),
      order: {
        create: jest.fn().mockResolvedValue({ id: 33, items: [] }),
      },
      cartItem: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
      user: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const service = new OrdersService(
      prisma,
      { get: jest.fn() } as unknown as ConfigService,
    );

    await service.createOrder(4, {
      variantIds: [12],
      shippingFee: 0,
      discount: 0,
      paymentMethod: 'COD',
      shippingAddress: {
        name: 'Customer',
        phone: '0900000000',
        address: 'Address',
        city: 'Hồ Chí Minh',
        fulfillmentMode: 'HOME_DELIVERY',
      },
    });

    expect(transaction.$executeRaw).toHaveBeenCalledTimes(1);
    expect(transaction.$executeRaw.mock.calls[0][0].join('')).toContain(
      '"reserved" = "reserved" + ',
    );
    expect(transaction.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'PENDING',
          inventoryAllocationStatus: 'RESERVED',
          items: {
            create: [
              expect.objectContaining({
                unitCostSnapshot: '65',
              }),
            ],
          },
        }),
      }),
    );
  });

  it('marks a confirmed VietQR simulation as paid and creates its payment record', async () => {
    const transaction = {
      cart: {
        findUnique: jest.fn().mockResolvedValue({
          id: 8,
          items: [
            {
              variantId: 12,
              quantity: 1,
              variant: {
                productId: 5,
                product: { id: 5, name: 'Phone' },
                color: 'Black',
                storage: '128GB',
                imageUrl: null,
                price: 100,
                purchasePrice: 65,
              },
            },
          ],
        }),
      },
      $executeRaw: jest.fn().mockResolvedValue(1),
      order: {
        create: jest.fn().mockResolvedValue({ id: 33, items: [] }),
      },
      cartItem: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
      user: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const getConfig = jest.fn(() => true);
    const service = new OrdersService(
      prisma,
      { get: getConfig } as unknown as ConfigService,
    );

    const dto = {
      variantIds: [12],
      shippingFee: 0,
      discount: 0,
      paymentAmount: 100,
      paymentMethod: 'BANK_TRANSFER' as const,
      simulateQrPayment: true,
      shippingAddress: {
        name: 'Customer',
        phone: '0900000000',
        address: 'Address',
        city: 'Hồ Chí Minh',
        fulfillmentMode: 'HOME_DELIVERY',
      },
    };
    await service.createOrder(4, dto);

    expect(transaction.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          paymentStatus: 'PAID',
          payment: {
            create: expect.objectContaining({
              method: 'BANK_TRANSFER',
              status: 'PAID',
              amount: '100',
              gatewayData: { simulation: true },
            }),
          },
        }),
      }),
    );

    getConfig.mockReturnValue(false);
    await service.createOrder(4, dto);

    expect(transaction.order.create.mock.calls[1][0].data).toMatchObject({
      paymentStatus: 'PENDING',
      payment: {
        create: {
          status: 'PENDING',
          amount: '100',
        },
      },
    });
  });

  it('rejects an order when there is not enough unreserved stock', async () => {
    const transaction = {
      cart: {
        findUnique: jest.fn().mockResolvedValue({
          id: 8,
          items: [
            {
              variantId: 12,
              quantity: 2,
              variant: {
                productId: 5,
                product: { id: 5, name: 'Phone' },
                color: 'Black',
                storage: '128GB',
                imageUrl: null,
                price: 100,
              },
            },
          ],
        }),
      },
      $executeRaw: jest.fn().mockResolvedValue(0),
      order: { create: jest.fn() },
      cartItem: { deleteMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      ),
    } as unknown as PrismaService;
    const service = new OrdersService(
      prisma,
      { get: jest.fn() } as unknown as ConfigService,
    );

    await expect(
      service.createOrder(4, {
        variantIds: [12],
        shippingFee: 0,
        discount: 0,
        paymentMethod: 'COD',
        shippingAddress: {
          name: 'Customer',
          phone: '0900000000',
          address: 'Address',
          city: 'Hồ Chí Minh',
          fulfillmentMode: 'HOME_DELIVERY',
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction.order.create).not.toHaveBeenCalled();
  });
});
