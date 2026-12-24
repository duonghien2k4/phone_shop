import { PrismaService } from '../../database/prisma.service';
import { ProductsService } from './products.service';
import { ListProductsDto } from './dto/list-products.dto';

describe('ProductsService reviews', () => {
  const prisma = {
    product: {
      findFirst: jest.fn(),
    },
    order: {
      findFirst: jest.fn(),
    },
    review: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  } as unknown as PrismaService;

  const service = new ProductsService(prisma);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not include variant purchase costs in public product responses', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const productPrisma = {
      product: {
        findMany,
        count: jest.fn().mockResolvedValue(0),
      },
    } as unknown as PrismaService;
    const productsService = new ProductsService(productPrisma);

    await productsService.findAll(new ListProductsDto());

    expect(findMany.mock.calls[0][0].include.variants.select).not.toHaveProperty(
      'purchasePrice',
    );
  });

  it('allows a customer to review a product after placing a pending order', async () => {
    (prisma.product.findFirst as jest.Mock).mockResolvedValue({ id: 12 });
    (prisma.order.findFirst as jest.Mock).mockResolvedValue({ id: 34 });

    await expect(service.canUserReview('phone-slug', 56)).resolves.toEqual({
      canReview: true,
      reason: null,
    });

    expect(prisma.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: 56,
          status: {
            in: ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED'],
          },
          items: { some: { productId: 12 } },
        }),
      }),
    );
  });

  it('does not allow reviews when the customer has no eligible order', async () => {
    (prisma.product.findFirst as jest.Mock).mockResolvedValue({ id: 12 });
    (prisma.order.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(service.canUserReview('phone-slug', 56)).resolves.toMatchObject({
      canReview: false,
    });
  });

  it('creates a new review for each submission by the same customer', async () => {
    (prisma.product.findFirst as jest.Mock).mockResolvedValue({ id: 12 });
    (prisma.order.findFirst as jest.Mock).mockResolvedValue({ id: 34 });
    (prisma.review.create as jest.Mock).mockResolvedValue({ id: 78 });

    await service.createReview('phone-slug', 56, {
      rating: 5,
      comment: 'First review',
    });
    await service.createReview('phone-slug', 56, {
      rating: 4,
      comment: 'Second review',
    });

    expect(prisma.review.create).toHaveBeenCalledTimes(2);
    expect(prisma.review.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 56,
          productId: 12,
          rating: 4,
          comment: 'Second review',
        }),
      }),
    );
    expect(prisma.review.findFirst).not.toHaveBeenCalled();
    expect(prisma.review.update).not.toHaveBeenCalled();
  });
});
