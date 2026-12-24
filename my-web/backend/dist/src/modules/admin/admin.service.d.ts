import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '@prisma/client';
export declare class AdminService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getDashboardStats(): Promise<{
        year: number;
        overview: {
            totalRevenue: number;
            totalOrders: number;
            pendingOrders: number;
            totalProducts: number;
            lowStockVariants: number;
            totalCustomers: number;
            completedOrders: number;
            inventoryTotalVariants: number;
            inventoryHealthyVariants: number;
            yearToDateRevenue: number;
            yearToDateGrossProfit: number;
            yearToDateGrossMargin: number;
            yearToDatePaidOrders: number;
            yearToDatePaidOrdersWithCost: number;
            yearToDatePaidOrdersMissingCost: number;
        };
        recentOrders: ({
            user: {
                email: string;
                profile: {
                    fullName: string | null;
                } | null;
            } | null;
            items: {
                id: number;
                createdAt: Date;
                productId: number;
                color: string;
                storage: string;
                imageUrl: string | null;
                total: Prisma.Decimal;
                productName: string;
                quantity: number;
                unitPrice: Prisma.Decimal;
                unitCostSnapshot: Prisma.Decimal | null;
                variantId: number;
                orderId: number;
            }[];
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.OrderStatus;
            discount: Prisma.Decimal;
            idempotencyKey: string | null;
            idempotencyRequestHash: string | null;
            source: import("@prisma/client").$Enums.OrderSource;
            customerName: string | null;
            customerPhone: string | null;
            customerEmail: string | null;
            inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
            subtotal: Prisma.Decimal;
            shippingFee: Prisma.Decimal;
            total: Prisma.Decimal;
            voucherCode: string | null;
            shippingAddress: Prisma.JsonValue;
            note: string | null;
            paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
            paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
            userId: number | null;
            createdById: number | null;
        })[];
        popularItems: (Prisma.PickEnumerable<Prisma.OrderItemGroupByOutputType, ("productId" | "productName")[]> & {
            _sum: {
                quantity: number | null;
                total: Prisma.Decimal | null;
            };
        })[];
        monthlyData: {
            month: string;
            revenue: number;
            grossProfit: number;
            orders: number;
            paidOrders: number;
        }[];
        paymentMethodData: {
            revenue: number;
            orders: number;
            paymentMethod: string;
        }[];
    }>;
    getProducts(page?: number, limit?: number, search?: string, categoryId?: number, brandId?: number): Promise<{
        items: ({
            category: {
                id: number;
                name: string;
                slug: string;
                description: string | null;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
            };
            brand: {
                id: number;
                name: string;
                slug: string;
                description: string | null;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                logoUrl: string | null;
            };
            variants: ({
                inventory: {
                    id: number;
                    updatedAt: Date;
                    status: import("@prisma/client").$Enums.StockStatus;
                    variantId: number;
                    stock: number;
                    reserved: number;
                } | null;
            } & {
                id: number;
                createdAt: Date;
                updatedAt: Date;
                productId: number;
                color: string;
                storage: string;
                ram: string | null;
                sku: string;
                price: Prisma.Decimal;
                purchasePrice: Prisma.Decimal | null;
                oldPrice: Prisma.Decimal | null;
                imageUrl: string | null;
            })[];
            images: {
                url: string;
                id: number;
                createdAt: Date;
                productId: number;
                altText: string | null;
                sortOrder: number;
            }[];
        } & {
            id: number;
            name: string;
            slug: string;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            brandId: number;
            categoryId: number;
            specs: Prisma.JsonValue | null;
            basePrice: Prisma.Decimal;
            salePrice: Prisma.Decimal | null;
            discount: number | null;
            image: string | null;
            badge: string | null;
            badgeType: string | null;
            soldCount: string | null;
            promotionText: string | null;
            installment: boolean;
            fastDelivery: boolean;
            rating: Prisma.Decimal;
            reviewCount: number;
            isFeatured: boolean;
            tags: string[];
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    createProduct(data: any): Promise<{
        category: {
            id: number;
            name: string;
            slug: string;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
        brand: {
            id: number;
            name: string;
            slug: string;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            logoUrl: string | null;
        };
        variants: ({
            inventory: {
                id: number;
                updatedAt: Date;
                status: import("@prisma/client").$Enums.StockStatus;
                variantId: number;
                stock: number;
                reserved: number;
            } | null;
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            productId: number;
            color: string;
            storage: string;
            ram: string | null;
            sku: string;
            price: Prisma.Decimal;
            purchasePrice: Prisma.Decimal | null;
            oldPrice: Prisma.Decimal | null;
            imageUrl: string | null;
        })[];
        images: {
            url: string;
            id: number;
            createdAt: Date;
            productId: number;
            altText: string | null;
            sortOrder: number;
        }[];
    } & {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        brandId: number;
        categoryId: number;
        specs: Prisma.JsonValue | null;
        basePrice: Prisma.Decimal;
        salePrice: Prisma.Decimal | null;
        discount: number | null;
        image: string | null;
        badge: string | null;
        badgeType: string | null;
        soldCount: string | null;
        promotionText: string | null;
        installment: boolean;
        fastDelivery: boolean;
        rating: Prisma.Decimal;
        reviewCount: number;
        isFeatured: boolean;
        tags: string[];
    }>;
    updateProduct(id: number, data: any): Promise<{
        category: {
            id: number;
            name: string;
            slug: string;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
        brand: {
            id: number;
            name: string;
            slug: string;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            logoUrl: string | null;
        };
        variants: ({
            inventory: {
                id: number;
                updatedAt: Date;
                status: import("@prisma/client").$Enums.StockStatus;
                variantId: number;
                stock: number;
                reserved: number;
            } | null;
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            productId: number;
            color: string;
            storage: string;
            ram: string | null;
            sku: string;
            price: Prisma.Decimal;
            purchasePrice: Prisma.Decimal | null;
            oldPrice: Prisma.Decimal | null;
            imageUrl: string | null;
        })[];
        images: {
            url: string;
            id: number;
            createdAt: Date;
            productId: number;
            altText: string | null;
            sortOrder: number;
        }[];
    } & {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        brandId: number;
        categoryId: number;
        specs: Prisma.JsonValue | null;
        basePrice: Prisma.Decimal;
        salePrice: Prisma.Decimal | null;
        discount: number | null;
        image: string | null;
        badge: string | null;
        badgeType: string | null;
        soldCount: string | null;
        promotionText: string | null;
        installment: boolean;
        fastDelivery: boolean;
        rating: Prisma.Decimal;
        reviewCount: number;
        isFeatured: boolean;
        tags: string[];
    }>;
    deleteProduct(id: number): Promise<{
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        brandId: number;
        categoryId: number;
        specs: Prisma.JsonValue | null;
        basePrice: Prisma.Decimal;
        salePrice: Prisma.Decimal | null;
        discount: number | null;
        image: string | null;
        badge: string | null;
        badgeType: string | null;
        soldCount: string | null;
        promotionText: string | null;
        installment: boolean;
        fastDelivery: boolean;
        rating: Prisma.Decimal;
        reviewCount: number;
        isFeatured: boolean;
        tags: string[];
    }>;
    createVariant(productId: number, data: any): Promise<{
        inventory: {
            id: number;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.StockStatus;
            variantId: number;
            stock: number;
            reserved: number;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        productId: number;
        color: string;
        storage: string;
        ram: string | null;
        sku: string;
        price: Prisma.Decimal;
        purchasePrice: Prisma.Decimal | null;
        oldPrice: Prisma.Decimal | null;
        imageUrl: string | null;
    }>;
    updateVariant(id: number, data: any): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        productId: number;
        color: string;
        storage: string;
        ram: string | null;
        sku: string;
        price: Prisma.Decimal;
        purchasePrice: Prisma.Decimal | null;
        oldPrice: Prisma.Decimal | null;
        imageUrl: string | null;
    }>;
    private parsePurchasePrice;
    deleteVariant(id: number): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        productId: number;
        color: string;
        storage: string;
        ram: string | null;
        sku: string;
        price: Prisma.Decimal;
        purchasePrice: Prisma.Decimal | null;
        oldPrice: Prisma.Decimal | null;
        imageUrl: string | null;
    }>;
    getBrands(): Promise<({
        _count: {
            products: number;
        };
    } & {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        logoUrl: string | null;
    })[]>;
    createBrand(data: any): Promise<{
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        logoUrl: string | null;
    }>;
    updateBrand(id: number, data: any): Promise<{
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        logoUrl: string | null;
    }>;
    deleteBrand(id: number): Promise<{
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        logoUrl: string | null;
    }>;
    getCategories(): Promise<({
        _count: {
            products: number;
        };
    } & {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    })[]>;
    createCategory(data: any): Promise<{
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    updateCategory(id: number, data: any): Promise<{
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    deleteCategory(id: number): Promise<{
        id: number;
        name: string;
        slug: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getInventory(page?: number, limit?: number, search?: string, status?: string): Promise<{
        items: ({
            variant: {
                product: {
                    id: number;
                    name: string;
                    image: string | null;
                    brand: {
                        id: number;
                        name: string;
                        slug: string;
                        description: string | null;
                        isActive: boolean;
                        createdAt: Date;
                        updatedAt: Date;
                        logoUrl: string | null;
                    };
                };
            } & {
                id: number;
                createdAt: Date;
                updatedAt: Date;
                productId: number;
                color: string;
                storage: string;
                ram: string | null;
                sku: string;
                price: Prisma.Decimal;
                purchasePrice: Prisma.Decimal | null;
                oldPrice: Prisma.Decimal | null;
                imageUrl: string | null;
            };
        } & {
            id: number;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.StockStatus;
            variantId: number;
            stock: number;
            reserved: number;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    updateInventoryStock(id: number, stock: number): Promise<({
        variant: {
            product: {
                id: number;
                name: string;
                slug: string;
                description: string | null;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                brandId: number;
                categoryId: number;
                specs: Prisma.JsonValue | null;
                basePrice: Prisma.Decimal;
                salePrice: Prisma.Decimal | null;
                discount: number | null;
                image: string | null;
                badge: string | null;
                badgeType: string | null;
                soldCount: string | null;
                promotionText: string | null;
                installment: boolean;
                fastDelivery: boolean;
                rating: Prisma.Decimal;
                reviewCount: number;
                isFeatured: boolean;
                tags: string[];
            };
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            productId: number;
            color: string;
            storage: string;
            ram: string | null;
            sku: string;
            price: Prisma.Decimal;
            purchasePrice: Prisma.Decimal | null;
            oldPrice: Prisma.Decimal | null;
            imageUrl: string | null;
        };
    } & {
        id: number;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.StockStatus;
        variantId: number;
        stock: number;
        reserved: number;
    }) | null>;
    createStockReceipt(data: any): Promise<{
        items: {
            id: number;
            createdAt: Date;
            quantity: number;
            variantId: number;
            unitCost: Prisma.Decimal;
            receiptId: number;
        }[];
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        supplier: string | null;
        billImageUrl: string | null;
        ocrText: string | null;
    }>;
    getOrders(page?: number, limit?: number, search?: string, status?: string): Promise<{
        items: ({
            user: {
                id: number;
                email: string;
                profile: {
                    id: number;
                    createdAt: Date;
                    updatedAt: Date;
                    userId: number;
                    phone: string | null;
                    address: string | null;
                    city: string | null;
                    fullName: string | null;
                    avatarUrl: string | null;
                    dateOfBirth: Date | null;
                } | null;
            } | null;
            items: {
                id: number;
                createdAt: Date;
                productId: number;
                color: string;
                storage: string;
                imageUrl: string | null;
                total: Prisma.Decimal;
                productName: string;
                quantity: number;
                unitPrice: Prisma.Decimal;
                unitCostSnapshot: Prisma.Decimal | null;
                variantId: number;
                orderId: number;
            }[];
            payment: {
                id: number;
                createdAt: Date;
                updatedAt: Date;
                status: import("@prisma/client").$Enums.PaymentStatus;
                method: import("@prisma/client").$Enums.PaymentMethod;
                amount: Prisma.Decimal;
                transactionId: string | null;
                gatewayData: Prisma.JsonValue | null;
                paidAt: Date | null;
                orderId: number;
            } | null;
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.OrderStatus;
            discount: Prisma.Decimal;
            idempotencyKey: string | null;
            idempotencyRequestHash: string | null;
            source: import("@prisma/client").$Enums.OrderSource;
            customerName: string | null;
            customerPhone: string | null;
            customerEmail: string | null;
            inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
            subtotal: Prisma.Decimal;
            shippingFee: Prisma.Decimal;
            total: Prisma.Decimal;
            voucherCode: string | null;
            shippingAddress: Prisma.JsonValue;
            note: string | null;
            paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
            paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
            userId: number | null;
            createdById: number | null;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    getOrderById(id: number): Promise<{
        user: {
            id: number;
            email: string;
            profile: {
                id: number;
                createdAt: Date;
                updatedAt: Date;
                userId: number;
                phone: string | null;
                address: string | null;
                city: string | null;
                fullName: string | null;
                avatarUrl: string | null;
                dateOfBirth: Date | null;
            } | null;
        } | null;
        items: {
            id: number;
            createdAt: Date;
            productId: number;
            color: string;
            storage: string;
            imageUrl: string | null;
            total: Prisma.Decimal;
            productName: string;
            quantity: number;
            unitPrice: Prisma.Decimal;
            unitCostSnapshot: Prisma.Decimal | null;
            variantId: number;
            orderId: number;
        }[];
        payment: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.PaymentStatus;
            method: import("@prisma/client").$Enums.PaymentMethod;
            amount: Prisma.Decimal;
            transactionId: string | null;
            gatewayData: Prisma.JsonValue | null;
            paidAt: Date | null;
            orderId: number;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.OrderStatus;
        discount: Prisma.Decimal;
        idempotencyKey: string | null;
        idempotencyRequestHash: string | null;
        source: import("@prisma/client").$Enums.OrderSource;
        customerName: string | null;
        customerPhone: string | null;
        customerEmail: string | null;
        inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
        subtotal: Prisma.Decimal;
        shippingFee: Prisma.Decimal;
        total: Prisma.Decimal;
        voucherCode: string | null;
        shippingAddress: Prisma.JsonValue;
        note: string | null;
        paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
        paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
        userId: number | null;
        createdById: number | null;
    }>;
    updateOrderStatus(id: number, status: string, paymentStatus?: string): Promise<{
        payment: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.PaymentStatus;
            method: import("@prisma/client").$Enums.PaymentMethod;
            amount: Prisma.Decimal;
            transactionId: string | null;
            gatewayData: Prisma.JsonValue | null;
            paidAt: Date | null;
            orderId: number;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.OrderStatus;
        discount: Prisma.Decimal;
        idempotencyKey: string | null;
        idempotencyRequestHash: string | null;
        source: import("@prisma/client").$Enums.OrderSource;
        customerName: string | null;
        customerPhone: string | null;
        customerEmail: string | null;
        inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
        subtotal: Prisma.Decimal;
        shippingFee: Prisma.Decimal;
        total: Prisma.Decimal;
        voucherCode: string | null;
        shippingAddress: Prisma.JsonValue;
        note: string | null;
        paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
        paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
        userId: number | null;
        createdById: number | null;
    }>;
    getPayments(page?: number, limit?: number, method?: string, status?: string): Promise<{
        items: ({
            order: {
                user: {
                    email: string;
                    profile: {
                        fullName: string | null;
                        avatarUrl: string | null;
                    } | null;
                } | null;
            } & {
                id: number;
                createdAt: Date;
                updatedAt: Date;
                status: import("@prisma/client").$Enums.OrderStatus;
                discount: Prisma.Decimal;
                idempotencyKey: string | null;
                idempotencyRequestHash: string | null;
                source: import("@prisma/client").$Enums.OrderSource;
                customerName: string | null;
                customerPhone: string | null;
                customerEmail: string | null;
                inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
                subtotal: Prisma.Decimal;
                shippingFee: Prisma.Decimal;
                total: Prisma.Decimal;
                voucherCode: string | null;
                shippingAddress: Prisma.JsonValue;
                note: string | null;
                paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
                paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
                userId: number | null;
                createdById: number | null;
            };
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.PaymentStatus;
            method: import("@prisma/client").$Enums.PaymentMethod;
            amount: Prisma.Decimal;
            transactionId: string | null;
            gatewayData: Prisma.JsonValue | null;
            paidAt: Date | null;
            orderId: number;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    updatePaymentStatus(id: number, status: string): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.PaymentStatus;
        method: import("@prisma/client").$Enums.PaymentMethod;
        amount: Prisma.Decimal;
        transactionId: string | null;
        gatewayData: Prisma.JsonValue | null;
        paidAt: Date | null;
        orderId: number;
    }>;
    getVouchers(page?: number, limit?: number, search?: string): Promise<{
        items: {
            id: number;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            code: string;
            discountType: string;
            discountValue: Prisma.Decimal;
            minOrderValue: Prisma.Decimal;
            maxDiscount: Prisma.Decimal | null;
            usageLimit: number | null;
            usedCount: number;
            startsAt: Date | null;
            expiresAt: Date | null;
        }[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    createVoucher(data: any): Promise<{
        id: number;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        discountType: string;
        discountValue: Prisma.Decimal;
        minOrderValue: Prisma.Decimal;
        maxDiscount: Prisma.Decimal | null;
        usageLimit: number | null;
        usedCount: number;
        startsAt: Date | null;
        expiresAt: Date | null;
    }>;
    updateVoucher(id: number, data: any): Promise<{
        id: number;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        discountType: string;
        discountValue: Prisma.Decimal;
        minOrderValue: Prisma.Decimal;
        maxDiscount: Prisma.Decimal | null;
        usageLimit: number | null;
        usedCount: number;
        startsAt: Date | null;
        expiresAt: Date | null;
    }>;
    deleteVoucher(id: number): Promise<{
        id: number;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        discountType: string;
        discountValue: Prisma.Decimal;
        minOrderValue: Prisma.Decimal;
        maxDiscount: Prisma.Decimal | null;
        usageLimit: number | null;
        usedCount: number;
        startsAt: Date | null;
        expiresAt: Date | null;
    }>;
    getReviews(page?: number, limit?: number, rating?: number): Promise<{
        items: ({
            user: {
                email: string;
                profile: {
                    fullName: string | null;
                    avatarUrl: string | null;
                } | null;
            };
            product: {
                id: number;
                name: string;
                image: string | null;
            };
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            rating: number;
            productId: number;
            userId: number;
            comment: string | null;
            imageUrls: string[];
            isVisible: boolean;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    toggleReviewVisibility(id: number, isVisible: boolean): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        rating: number;
        productId: number;
        userId: number;
        comment: string | null;
        imageUrls: string[];
        isVisible: boolean;
    }>;
    deleteReview(id: number): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        rating: number;
        productId: number;
        userId: number;
        comment: string | null;
        imageUrls: string[];
        isVisible: boolean;
    }>;
    getFinancePartners(): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        badge: string | null;
        badgeType: string | null;
        recommended: boolean;
        approvalRate: string | null;
        interestRate: Prisma.Decimal;
        partnerMonthlyFee: Prisma.Decimal;
        partnerMonthlyFeeLabel: string | null;
        subtext: string | null;
        breakdownNote: string | null;
    }[]>;
    createFinancePartner(data: any): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        badge: string | null;
        badgeType: string | null;
        recommended: boolean;
        approvalRate: string | null;
        interestRate: Prisma.Decimal;
        partnerMonthlyFee: Prisma.Decimal;
        partnerMonthlyFeeLabel: string | null;
        subtext: string | null;
        breakdownNote: string | null;
    }>;
    updateFinancePartner(id: string, data: any): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        badge: string | null;
        badgeType: string | null;
        recommended: boolean;
        approvalRate: string | null;
        interestRate: Prisma.Decimal;
        partnerMonthlyFee: Prisma.Decimal;
        partnerMonthlyFeeLabel: string | null;
        subtext: string | null;
        breakdownNote: string | null;
    }>;
    deleteFinancePartner(id: string): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        badge: string | null;
        badgeType: string | null;
        recommended: boolean;
        approvalRate: string | null;
        interestRate: Prisma.Decimal;
        partnerMonthlyFee: Prisma.Decimal;
        partnerMonthlyFeeLabel: string | null;
        subtext: string | null;
        breakdownNote: string | null;
    }>;
    private static installmentApplications;
    getInstallmentApplications(status?: string): any[];
    updateInstallmentStatus(id: string, status: string, note?: string): any;
    private static tradeInRequests;
    getTradeInRequests(status?: string): Promise<any[]>;
    createTradeInRequest(data: {
        customerName: string;
        phone: string;
        oldDevice: string;
        desiredDevice: string;
        estimatedPrice: number;
        bonusSubsidy?: number;
    }): Promise<{
        id: string;
        estimatedPrice: number;
        bonusSubsidy: number;
        totalDeduction: number;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        status: string;
        customerName: string;
        phone: string;
        oldDevice: string;
        desiredDevice: string;
    }>;
    updateTradeInRequest(id: string, status: string, estimatedPrice?: number, note?: string): Promise<any>;
    private static warrantyRecords;
    getWarrantyRecords(search?: string): any[];
    createWarrantyRecord(data: any): {
        id: string;
        serialNumber: any;
        customerName: any;
        phone: any;
        productName: any;
        purchaseDate: any;
        warrantyExpiry: any;
        status: any;
        issueReported: any;
        technicianNote: any;
        updatedAt: string;
    };
    updateWarrantyRecord(id: string, data: any): any;
    getAiMonitoringStats(): Promise<{
        totalConversations: number;
        averageRating: number;
        responseRate: string;
        feedbacks: {
            query: string;
            id: number;
            createdAt: Date;
            rating: number | null;
            userId: number | null;
            comment: string | null;
            response: string;
        }[];
    }>;
    getAiFeedbacks(page?: number, limit?: number): Promise<{
        items: {
            query: string;
            id: number;
            createdAt: Date;
            rating: number | null;
            userId: number | null;
            comment: string | null;
            response: string;
        }[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
}
