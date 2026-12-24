import type { UserPayload } from '../../common/decorators/get-user.decorator';
import { AdminService } from './admin.service';
import { CloudinaryUploadService } from './cloudinary-upload.service';
import type { UploadedImageFile } from './cloudinary-upload.service';
import { OrdersService } from '../orders/orders.service';
import { CreateStoreOrderDto } from '../orders/dto/create-store-order.dto';
export declare class AdminController {
    private readonly adminService;
    private readonly cloudinaryUploadService;
    private readonly ordersService;
    constructor(adminService: AdminService, cloudinaryUploadService: CloudinaryUploadService, ordersService: OrdersService);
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
                total: import("@prisma/client-runtime-utils").Decimal;
                productName: string;
                quantity: number;
                unitPrice: import("@prisma/client-runtime-utils").Decimal;
                unitCostSnapshot: import("@prisma/client-runtime-utils").Decimal | null;
                variantId: number;
                orderId: number;
            }[];
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.OrderStatus;
            discount: import("@prisma/client-runtime-utils").Decimal;
            idempotencyKey: string | null;
            idempotencyRequestHash: string | null;
            source: import("@prisma/client").$Enums.OrderSource;
            customerName: string | null;
            customerPhone: string | null;
            customerEmail: string | null;
            inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
            subtotal: import("@prisma/client-runtime-utils").Decimal;
            shippingFee: import("@prisma/client-runtime-utils").Decimal;
            total: import("@prisma/client-runtime-utils").Decimal;
            voucherCode: string | null;
            shippingAddress: import("@prisma/client/runtime/client").JsonValue;
            note: string | null;
            paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
            paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
            userId: number | null;
            createdById: number | null;
        })[];
        popularItems: (import("@prisma/client").Prisma.PickEnumerable<import("@prisma/client").Prisma.OrderItemGroupByOutputType, ("productId" | "productName")[]> & {
            _sum: {
                quantity: number | null;
                total: import("@prisma/client-runtime-utils").Decimal | null;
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
    uploadProductImage(file?: UploadedImageFile): Promise<{
        url: string;
    }>;
    uploadReceiptImage(file?: UploadedImageFile): Promise<{
        url: string;
    }>;
    getProducts(page?: string, limit?: string, search?: string, categoryId?: string, brandId?: string): Promise<{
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
                price: import("@prisma/client-runtime-utils").Decimal;
                purchasePrice: import("@prisma/client-runtime-utils").Decimal | null;
                oldPrice: import("@prisma/client-runtime-utils").Decimal | null;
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
            specs: import("@prisma/client/runtime/client").JsonValue | null;
            basePrice: import("@prisma/client-runtime-utils").Decimal;
            salePrice: import("@prisma/client-runtime-utils").Decimal | null;
            discount: number | null;
            image: string | null;
            badge: string | null;
            badgeType: string | null;
            soldCount: string | null;
            promotionText: string | null;
            installment: boolean;
            fastDelivery: boolean;
            rating: import("@prisma/client-runtime-utils").Decimal;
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
            price: import("@prisma/client-runtime-utils").Decimal;
            purchasePrice: import("@prisma/client-runtime-utils").Decimal | null;
            oldPrice: import("@prisma/client-runtime-utils").Decimal | null;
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
        specs: import("@prisma/client/runtime/client").JsonValue | null;
        basePrice: import("@prisma/client-runtime-utils").Decimal;
        salePrice: import("@prisma/client-runtime-utils").Decimal | null;
        discount: number | null;
        image: string | null;
        badge: string | null;
        badgeType: string | null;
        soldCount: string | null;
        promotionText: string | null;
        installment: boolean;
        fastDelivery: boolean;
        rating: import("@prisma/client-runtime-utils").Decimal;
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
            price: import("@prisma/client-runtime-utils").Decimal;
            purchasePrice: import("@prisma/client-runtime-utils").Decimal | null;
            oldPrice: import("@prisma/client-runtime-utils").Decimal | null;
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
        specs: import("@prisma/client/runtime/client").JsonValue | null;
        basePrice: import("@prisma/client-runtime-utils").Decimal;
        salePrice: import("@prisma/client-runtime-utils").Decimal | null;
        discount: number | null;
        image: string | null;
        badge: string | null;
        badgeType: string | null;
        soldCount: string | null;
        promotionText: string | null;
        installment: boolean;
        fastDelivery: boolean;
        rating: import("@prisma/client-runtime-utils").Decimal;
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
        specs: import("@prisma/client/runtime/client").JsonValue | null;
        basePrice: import("@prisma/client-runtime-utils").Decimal;
        salePrice: import("@prisma/client-runtime-utils").Decimal | null;
        discount: number | null;
        image: string | null;
        badge: string | null;
        badgeType: string | null;
        soldCount: string | null;
        promotionText: string | null;
        installment: boolean;
        fastDelivery: boolean;
        rating: import("@prisma/client-runtime-utils").Decimal;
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
        price: import("@prisma/client-runtime-utils").Decimal;
        purchasePrice: import("@prisma/client-runtime-utils").Decimal | null;
        oldPrice: import("@prisma/client-runtime-utils").Decimal | null;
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
        price: import("@prisma/client-runtime-utils").Decimal;
        purchasePrice: import("@prisma/client-runtime-utils").Decimal | null;
        oldPrice: import("@prisma/client-runtime-utils").Decimal | null;
        imageUrl: string | null;
    }>;
    deleteVariant(id: number): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        productId: number;
        color: string;
        storage: string;
        ram: string | null;
        sku: string;
        price: import("@prisma/client-runtime-utils").Decimal;
        purchasePrice: import("@prisma/client-runtime-utils").Decimal | null;
        oldPrice: import("@prisma/client-runtime-utils").Decimal | null;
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
    getInventory(page?: string, limit?: string, search?: string, status?: string): Promise<{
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
                price: import("@prisma/client-runtime-utils").Decimal;
                purchasePrice: import("@prisma/client-runtime-utils").Decimal | null;
                oldPrice: import("@prisma/client-runtime-utils").Decimal | null;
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
    updateInventoryStock(id: number, data: {
        stock: number;
    }): Promise<({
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
                specs: import("@prisma/client/runtime/client").JsonValue | null;
                basePrice: import("@prisma/client-runtime-utils").Decimal;
                salePrice: import("@prisma/client-runtime-utils").Decimal | null;
                discount: number | null;
                image: string | null;
                badge: string | null;
                badgeType: string | null;
                soldCount: string | null;
                promotionText: string | null;
                installment: boolean;
                fastDelivery: boolean;
                rating: import("@prisma/client-runtime-utils").Decimal;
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
            price: import("@prisma/client-runtime-utils").Decimal;
            purchasePrice: import("@prisma/client-runtime-utils").Decimal | null;
            oldPrice: import("@prisma/client-runtime-utils").Decimal | null;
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
            unitCost: import("@prisma/client-runtime-utils").Decimal;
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
    getOrders(page?: string, limit?: string, search?: string, status?: string): Promise<{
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
                total: import("@prisma/client-runtime-utils").Decimal;
                productName: string;
                quantity: number;
                unitPrice: import("@prisma/client-runtime-utils").Decimal;
                unitCostSnapshot: import("@prisma/client-runtime-utils").Decimal | null;
                variantId: number;
                orderId: number;
            }[];
            payment: {
                id: number;
                createdAt: Date;
                updatedAt: Date;
                status: import("@prisma/client").$Enums.PaymentStatus;
                method: import("@prisma/client").$Enums.PaymentMethod;
                amount: import("@prisma/client-runtime-utils").Decimal;
                transactionId: string | null;
                gatewayData: import("@prisma/client/runtime/client").JsonValue | null;
                paidAt: Date | null;
                orderId: number;
            } | null;
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.OrderStatus;
            discount: import("@prisma/client-runtime-utils").Decimal;
            idempotencyKey: string | null;
            idempotencyRequestHash: string | null;
            source: import("@prisma/client").$Enums.OrderSource;
            customerName: string | null;
            customerPhone: string | null;
            customerEmail: string | null;
            inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
            subtotal: import("@prisma/client-runtime-utils").Decimal;
            shippingFee: import("@prisma/client-runtime-utils").Decimal;
            total: import("@prisma/client-runtime-utils").Decimal;
            voucherCode: string | null;
            shippingAddress: import("@prisma/client/runtime/client").JsonValue;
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
            total: import("@prisma/client-runtime-utils").Decimal;
            productName: string;
            quantity: number;
            unitPrice: import("@prisma/client-runtime-utils").Decimal;
            unitCostSnapshot: import("@prisma/client-runtime-utils").Decimal | null;
            variantId: number;
            orderId: number;
        }[];
        payment: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.PaymentStatus;
            method: import("@prisma/client").$Enums.PaymentMethod;
            amount: import("@prisma/client-runtime-utils").Decimal;
            transactionId: string | null;
            gatewayData: import("@prisma/client/runtime/client").JsonValue | null;
            paidAt: Date | null;
            orderId: number;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.OrderStatus;
        discount: import("@prisma/client-runtime-utils").Decimal;
        idempotencyKey: string | null;
        idempotencyRequestHash: string | null;
        source: import("@prisma/client").$Enums.OrderSource;
        customerName: string | null;
        customerPhone: string | null;
        customerEmail: string | null;
        inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
        subtotal: import("@prisma/client-runtime-utils").Decimal;
        shippingFee: import("@prisma/client-runtime-utils").Decimal;
        total: import("@prisma/client-runtime-utils").Decimal;
        voucherCode: string | null;
        shippingAddress: import("@prisma/client/runtime/client").JsonValue;
        note: string | null;
        paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
        paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
        userId: number | null;
        createdById: number | null;
    }>;
    createStoreOrder(dto: CreateStoreOrderDto, user: UserPayload): Promise<{
        items: {
            id: number;
            createdAt: Date;
            productId: number;
            color: string;
            storage: string;
            imageUrl: string | null;
            total: import("@prisma/client-runtime-utils").Decimal;
            productName: string;
            quantity: number;
            unitPrice: import("@prisma/client-runtime-utils").Decimal;
            unitCostSnapshot: import("@prisma/client-runtime-utils").Decimal | null;
            variantId: number;
            orderId: number;
        }[];
        payment: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.PaymentStatus;
            method: import("@prisma/client").$Enums.PaymentMethod;
            amount: import("@prisma/client-runtime-utils").Decimal;
            transactionId: string | null;
            gatewayData: import("@prisma/client/runtime/client").JsonValue | null;
            paidAt: Date | null;
            orderId: number;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.OrderStatus;
        discount: import("@prisma/client-runtime-utils").Decimal;
        idempotencyKey: string | null;
        idempotencyRequestHash: string | null;
        source: import("@prisma/client").$Enums.OrderSource;
        customerName: string | null;
        customerPhone: string | null;
        customerEmail: string | null;
        inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
        subtotal: import("@prisma/client-runtime-utils").Decimal;
        shippingFee: import("@prisma/client-runtime-utils").Decimal;
        total: import("@prisma/client-runtime-utils").Decimal;
        voucherCode: string | null;
        shippingAddress: import("@prisma/client/runtime/client").JsonValue;
        note: string | null;
        paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
        paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
        userId: number | null;
        createdById: number | null;
    }>;
    updateOrderStatus(id: number, data: {
        status: string;
        paymentStatus?: string;
    }): Promise<{
        payment: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.PaymentStatus;
            method: import("@prisma/client").$Enums.PaymentMethod;
            amount: import("@prisma/client-runtime-utils").Decimal;
            transactionId: string | null;
            gatewayData: import("@prisma/client/runtime/client").JsonValue | null;
            paidAt: Date | null;
            orderId: number;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.OrderStatus;
        discount: import("@prisma/client-runtime-utils").Decimal;
        idempotencyKey: string | null;
        idempotencyRequestHash: string | null;
        source: import("@prisma/client").$Enums.OrderSource;
        customerName: string | null;
        customerPhone: string | null;
        customerEmail: string | null;
        inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
        subtotal: import("@prisma/client-runtime-utils").Decimal;
        shippingFee: import("@prisma/client-runtime-utils").Decimal;
        total: import("@prisma/client-runtime-utils").Decimal;
        voucherCode: string | null;
        shippingAddress: import("@prisma/client/runtime/client").JsonValue;
        note: string | null;
        paymentMethod: import("@prisma/client").$Enums.PaymentMethod;
        paymentStatus: import("@prisma/client").$Enums.PaymentStatus;
        userId: number | null;
        createdById: number | null;
    }>;
    getPayments(page?: string, limit?: string, method?: string, status?: string): Promise<{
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
                discount: import("@prisma/client-runtime-utils").Decimal;
                idempotencyKey: string | null;
                idempotencyRequestHash: string | null;
                source: import("@prisma/client").$Enums.OrderSource;
                customerName: string | null;
                customerPhone: string | null;
                customerEmail: string | null;
                inventoryAllocationStatus: import("@prisma/client").$Enums.InventoryAllocationStatus;
                subtotal: import("@prisma/client-runtime-utils").Decimal;
                shippingFee: import("@prisma/client-runtime-utils").Decimal;
                total: import("@prisma/client-runtime-utils").Decimal;
                voucherCode: string | null;
                shippingAddress: import("@prisma/client/runtime/client").JsonValue;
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
            amount: import("@prisma/client-runtime-utils").Decimal;
            transactionId: string | null;
            gatewayData: import("@prisma/client/runtime/client").JsonValue | null;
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
    updatePaymentStatus(id: number, data: {
        status: string;
    }): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.PaymentStatus;
        method: import("@prisma/client").$Enums.PaymentMethod;
        amount: import("@prisma/client-runtime-utils").Decimal;
        transactionId: string | null;
        gatewayData: import("@prisma/client/runtime/client").JsonValue | null;
        paidAt: Date | null;
        orderId: number;
    }>;
    getVouchers(page?: string, limit?: string, search?: string): Promise<{
        items: {
            id: number;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            code: string;
            discountType: string;
            discountValue: import("@prisma/client-runtime-utils").Decimal;
            minOrderValue: import("@prisma/client-runtime-utils").Decimal;
            maxDiscount: import("@prisma/client-runtime-utils").Decimal | null;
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
        discountValue: import("@prisma/client-runtime-utils").Decimal;
        minOrderValue: import("@prisma/client-runtime-utils").Decimal;
        maxDiscount: import("@prisma/client-runtime-utils").Decimal | null;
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
        discountValue: import("@prisma/client-runtime-utils").Decimal;
        minOrderValue: import("@prisma/client-runtime-utils").Decimal;
        maxDiscount: import("@prisma/client-runtime-utils").Decimal | null;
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
        discountValue: import("@prisma/client-runtime-utils").Decimal;
        minOrderValue: import("@prisma/client-runtime-utils").Decimal;
        maxDiscount: import("@prisma/client-runtime-utils").Decimal | null;
        usageLimit: number | null;
        usedCount: number;
        startsAt: Date | null;
        expiresAt: Date | null;
    }>;
    getReviews(page?: string, limit?: string, rating?: string): Promise<{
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
    toggleReviewVisibility(id: number, data: {
        isVisible: boolean;
    }): Promise<{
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
        interestRate: import("@prisma/client-runtime-utils").Decimal;
        partnerMonthlyFee: import("@prisma/client-runtime-utils").Decimal;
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
        interestRate: import("@prisma/client-runtime-utils").Decimal;
        partnerMonthlyFee: import("@prisma/client-runtime-utils").Decimal;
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
        interestRate: import("@prisma/client-runtime-utils").Decimal;
        partnerMonthlyFee: import("@prisma/client-runtime-utils").Decimal;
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
        interestRate: import("@prisma/client-runtime-utils").Decimal;
        partnerMonthlyFee: import("@prisma/client-runtime-utils").Decimal;
        partnerMonthlyFeeLabel: string | null;
        subtext: string | null;
        breakdownNote: string | null;
    }>;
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
    updateTradeInRequest(id: string, data: {
        status: string;
        estimatedPrice?: number;
        note?: string;
    }): Promise<any>;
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
    getAiFeedbacks(page?: string, limit?: string): Promise<{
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
