"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var OrdersService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrdersService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const config_1 = require("@nestjs/config");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../database/prisma.service");
const stripe_1 = __importDefault(require("stripe"));
const customerOrderItemSelect = {
    id: true,
    orderId: true,
    productId: true,
    variantId: true,
    productName: true,
    color: true,
    storage: true,
    imageUrl: true,
    quantity: true,
    unitPrice: true,
    total: true,
    createdAt: true,
};
function stableSerialize(value) {
    if (value === null || typeof value !== 'object') {
        return JSON.stringify(value) ?? 'null';
    }
    if (Array.isArray(value)) {
        return `[${value.map(stableSerialize).join(',')}]`;
    }
    const record = value;
    const entries = Object.keys(record)
        .filter((key) => record[key] !== undefined)
        .sort()
        .map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`);
    return `{${entries.join(',')}}`;
}
let OrdersService = OrdersService_1 = class OrdersService {
    prisma;
    configService;
    logger = new common_1.Logger(OrdersService_1.name);
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.configService = configService;
    }
    getStripe() {
        const secretKey = this.configService.get('stripe.secretKey');
        if (!secretKey || !/^sk_(test|live)_/.test(secretKey)) {
            throw new common_1.BadRequestException('SECRET_STRIPE_KEY phải là secret key dạng sk_test_... hoặc sk_live_...');
        }
        return new stripe_1.default(secretKey);
    }
    async createStripeCheckout(userId, orderId) {
        const order = await this.prisma.order.findFirst({
            where: { id: orderId, userId },
            include: { items: true, payment: true },
        });
        if (!order)
            throw new common_1.NotFoundException('Không tìm thấy đơn hàng');
        if (order.paymentStatus === 'PAID') {
            throw new common_1.BadRequestException('Đơn hàng đã được thanh toán');
        }
        const stripe = this.getStripe();
        let session;
        try {
            session = await stripe.checkout.sessions.create({
                mode: 'payment',
                line_items: order.items.map((item) => ({
                    price_data: {
                        currency: 'vnd',
                        product_data: {
                            name: `${item.productName} - ${item.storage} ${item.color}`,
                        },
                        unit_amount: Math.round(Number(item.unitPrice)),
                    },
                    quantity: item.quantity,
                })),
                customer_email: (await this.prisma.user.findUnique({
                    where: { id: userId },
                    select: { email: true },
                }))?.email,
                success_url: `${this.configService.get('frontendUrl')}/orders/${order.id}?payment=success`,
                cancel_url: `${this.configService.get('frontendUrl')}/checkout?payment=cancelled`,
                metadata: { orderId: String(order.id) },
            });
        }
        catch (error) {
            const stripeError = error;
            this.logger.error(`Stripe checkout failed (${stripeError.code ?? stripeError.type ?? 'unknown'}): ${stripeError.message ?? String(error)}`);
            throw new common_1.BadGatewayException('Không thể kết nối Stripe. Kiểm tra secret key và chế độ Test/Live trên backend.');
        }
        await this.prisma.payment.upsert({
            where: { orderId: order.id },
            create: {
                orderId: order.id,
                method: 'STRIPE',
                status: 'PENDING',
                amount: order.total,
                transactionId: session.id,
                gatewayData: { checkoutSessionId: session.id },
            },
            update: {
                method: 'STRIPE',
                transactionId: session.id,
                gatewayData: { checkoutSessionId: session.id },
            },
        });
        return { checkoutUrl: session.url };
    }
    async handleStripeWebhook(signature, rawBody) {
        const webhookSecret = this.configService.get('stripe.webhookSecret');
        if (!signature || !rawBody || !webhookSecret) {
            throw new common_1.BadRequestException('Stripe webhook chưa được cấu hình đầy đủ');
        }
        const stripe = this.getStripe();
        const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
        if (event.type === 'checkout.session.completed') {
            const session = event.data.object;
            const orderId = Number(session.metadata?.orderId);
            if (Number.isInteger(orderId)) {
                await this.prisma.$transaction([
                    this.prisma.payment.updateMany({
                        where: { orderId },
                        data: {
                            status: 'PAID',
                            paidAt: new Date(),
                            gatewayData: session,
                        },
                    }),
                    this.prisma.order.update({
                        where: { id: orderId },
                        data: { paymentStatus: 'PAID' },
                    }),
                ]);
            }
        }
        if (event.type === 'checkout.session.expired') {
            const session = event.data.object;
            const orderId = Number(session.metadata?.orderId);
            if (Number.isInteger(orderId)) {
                await this.prisma.payment.updateMany({
                    where: { orderId },
                    data: { status: 'FAILED', gatewayData: session },
                });
            }
        }
        return { received: true };
    }
    async findMyOrders(userId) {
        return this.prisma.order.findMany({
            where: { userId },
            include: {
                items: { select: customerOrderItemSelect },
                payment: true,
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async findById(userId, orderId) {
        const order = await this.prisma.order.findFirst({
            where: { id: orderId, userId },
            include: {
                items: { select: customerOrderItemSelect },
                payment: true,
            },
        });
        if (!order) {
            throw new common_1.NotFoundException('Không tìm thấy đơn hàng');
        }
        return order;
    }
    async createStoreOrder(userId, dto) {
        if (!dto.items?.length) {
            throw new common_1.BadRequestException('Đơn hàng phải có ít nhất một sản phẩm');
        }
        const quantities = new Map();
        for (const item of dto.items) {
            quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);
        }
        return this.prisma.$transaction(async (transaction) => {
            const orderItems = [];
            let subtotal = 0;
            for (const [variantId, quantity] of quantities) {
                const variant = await transaction.productVariant.findUnique({
                    where: { id: variantId },
                    include: { product: true, inventory: true },
                });
                if (!variant) {
                    throw new common_1.NotFoundException(`Không tìm thấy biến thể sản phẩm ${variantId}`);
                }
                const available = (variant.inventory?.stock ?? 0) - (variant.inventory?.reserved ?? 0);
                if (available < quantity) {
                    throw new common_1.BadRequestException(`Sản phẩm "${variant.product.name}" không đủ số lượng trong kho`);
                }
                const updated = await transaction.$executeRaw `
          UPDATE "inventories"
          SET
            "stock" = "stock" - ${quantity},
            "status" = CASE
              WHEN "stock" - ${quantity} - "reserved" <= 0 THEN 'OUT_OF_STOCK'::"StockStatus"
              WHEN "stock" - ${quantity} - "reserved" <= 5 THEN 'LOW_STOCK'::"StockStatus"
              ELSE 'IN_STOCK'::"StockStatus"
            END,
            "updatedAt" = CURRENT_TIMESTAMP
          WHERE "variantId" = ${variantId}
            AND "stock" - "reserved" >= ${quantity}
        `;
                if (updated === 0) {
                    throw new common_1.ConflictException('Số lượng kho vừa thay đổi, vui lòng thử lại');
                }
                const unitPrice = Number(variant.price);
                const unitCost = variant.purchasePrice ? Number(variant.purchasePrice) : null;
                subtotal += unitPrice * quantity;
                orderItems.push({
                    productId: variant.productId,
                    variantId,
                    productName: variant.product.name,
                    color: variant.color,
                    storage: variant.storage,
                    imageUrl: variant.imageUrl,
                    quantity,
                    unitPrice: new client_1.Prisma.Decimal(unitPrice),
                    unitCostSnapshot: unitCost === null ? null : new client_1.Prisma.Decimal(unitCost),
                    total: new client_1.Prisma.Decimal(unitPrice * quantity),
                });
            }
            const discount = Math.min(dto.discount ?? 0, subtotal);
            const total = subtotal - discount;
            const order = await transaction.order.create({
                data: {
                    createdById: userId,
                    source: client_1.OrderSource.STORE,
                    customerName: dto.customerName.trim(),
                    customerPhone: dto.customerPhone.trim(),
                    customerEmail: dto.customerEmail?.trim() || null,
                    status: client_1.OrderStatus.CONFIRMED,
                    inventoryAllocationStatus: 'COMMITTED',
                    subtotal: new client_1.Prisma.Decimal(subtotal),
                    shippingFee: new client_1.Prisma.Decimal(0),
                    discount: new client_1.Prisma.Decimal(discount),
                    total: new client_1.Prisma.Decimal(total),
                    shippingAddress: {
                        name: dto.customerName.trim(),
                        phone: dto.customerPhone.trim(),
                        address: 'Mua trực tiếp tại cửa hàng',
                        city: '',
                    },
                    note: dto.note?.trim() || null,
                    paymentMethod: dto.paymentMethod,
                    paymentStatus: dto.paymentStatus,
                    items: { create: orderItems },
                    payment: dto.paymentStatus === client_1.PaymentStatus.PAID
                        ? {
                            create: {
                                method: dto.paymentMethod,
                                status: client_1.PaymentStatus.PAID,
                                amount: new client_1.Prisma.Decimal(total),
                                paidAt: new Date(),
                            },
                        }
                        : undefined,
                },
                include: {
                    items: true,
                    payment: true,
                },
            });
            return order;
        });
    }
    async createOrder(userId, dto, idempotencyKey) {
        const qrSimulationEnabled = this.configService.get('qrPaymentSimulation') === true;
        const idempotencyRequestHash = idempotencyKey
            ? (0, node_crypto_1.createHash)('sha256').update(stableSerialize(dto)).digest('hex')
            : undefined;
        let replayedRequest = false;
        const order = await this.prisma.$transaction(async (transaction) => {
            if (idempotencyKey && idempotencyRequestHash) {
                const lockKey = `${userId}:${idempotencyKey}`;
                await transaction.$queryRaw `
          SELECT 1
          FROM (
            SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))
          ) AS checkout_lock
        `;
                const existingOrder = await transaction.order.findFirst({
                    where: { userId, idempotencyKey },
                    include: { items: { select: customerOrderItemSelect } },
                });
                if (existingOrder) {
                    if (existingOrder.idempotencyRequestHash !== idempotencyRequestHash) {
                        throw new common_1.ConflictException('Idempotency-Key đã được dùng cho một yêu cầu khác');
                    }
                    replayedRequest = true;
                    return existingOrder;
                }
            }
            const cart = await transaction.cart.findUnique({
                where: { userId },
                include: {
                    items: {
                        include: {
                            variant: { include: { product: true } },
                        },
                    },
                },
            });
            if (!cart?.items.length) {
                throw new common_1.BadRequestException('Giỏ hàng đang trống');
            }
            const targetItems = dto.variantIds && dto.variantIds.length > 0
                ? cart.items.filter((item) => dto.variantIds.includes(item.variantId))
                : cart.items;
            if (!targetItems.length) {
                throw new common_1.BadRequestException('Không có sản phẩm nào được chọn để thanh toán');
            }
            for (const item of targetItems) {
                const updateResult = await transaction.$executeRaw `
          UPDATE "inventories"
          SET
            "reserved" = "reserved" + ${item.quantity},
            "status" = CASE
              WHEN "stock" - ("reserved" + ${item.quantity}) <= 0 THEN 'OUT_OF_STOCK'::"StockStatus"
              WHEN "stock" - ("reserved" + ${item.quantity}) <= 5 THEN 'LOW_STOCK'::"StockStatus"
              ELSE 'IN_STOCK'::"StockStatus"
            END,
            "updatedAt" = CURRENT_TIMESTAMP
          WHERE "variantId" = ${item.variantId}
            AND "stock" - "reserved" >= ${item.quantity}
        `;
                if (updateResult === 0) {
                    const itemName = `${item.variant.product.name} (${item.variant.storage || ''} ${item.variant.color || ''})`.trim();
                    throw new common_1.BadRequestException(`Sản phẩm "${itemName}" đã hết hàng hoặc không đủ số lượng trong kho.`);
                }
            }
            const subtotal = targetItems.reduce((sum, item) => sum + Number(item.variant.price) * item.quantity, 0);
            const shippingFee = dto.shippingFee ?? 0;
            let discount = 0;
            if (dto.voucherCode) {
                const voucher = await transaction.voucher.findUnique({
                    where: { code: dto.voucherCode },
                });
                const now = new Date();
                if (!voucher ||
                    !voucher.isActive ||
                    (voucher.startsAt && voucher.startsAt > now) ||
                    (voucher.expiresAt && voucher.expiresAt < now) ||
                    (voucher.usageLimit !== null &&
                        voucher.usedCount >= voucher.usageLimit)) {
                    throw new common_1.BadRequestException('Mã giảm giá không hợp lệ hoặc đã hết hạn');
                }
                if (subtotal < Number(voucher.minOrderValue)) {
                    throw new common_1.BadRequestException('Đơn hàng chưa đạt giá trị tối thiểu của mã giảm giá');
                }
                discount =
                    voucher.discountType === 'PERCENT'
                        ? Math.round((subtotal * Number(voucher.discountValue)) / 100)
                        : Number(voucher.discountValue);
                if (voucher.maxDiscount !== null) {
                    discount = Math.min(discount, Number(voucher.maxDiscount));
                }
                discount = Math.min(discount, subtotal);
                const priorUse = await transaction.userVoucher.findUnique({
                    where: {
                        userId_voucherId: { userId, voucherId: voucher.id },
                    },
                });
                if (priorUse?.usedAt) {
                    throw new common_1.BadRequestException('Bạn đã sử dụng mã giảm giá này');
                }
                if (priorUse) {
                    await transaction.userVoucher.update({
                        where: { id: priorUse.id },
                        data: { usedAt: now },
                    });
                }
                else {
                    await transaction.userVoucher.create({
                        data: { userId, voucherId: voucher.id, usedAt: now },
                    });
                }
                await transaction.voucher.update({
                    where: { id: voucher.id },
                    data: { usedCount: { increment: 1 } },
                });
            }
            if ((dto.discount ?? 0) !== discount) {
                throw new common_1.BadRequestException('Mức giảm giá đã thay đổi. Vui lòng tải lại checkout');
            }
            const total = subtotal + shippingFee - discount;
            const paymentAmount = dto.paymentAmount ?? total;
            const isFullBankTransfer = dto.paymentMethod === 'BANK_TRANSFER' && paymentAmount === total;
            const simulateQrPayment = qrSimulationEnabled &&
                dto.simulateQrPayment === true &&
                isFullBankTransfer;
            if (total < 0) {
                throw new common_1.BadRequestException('Giảm giá không được lớn hơn tổng đơn hàng');
            }
            const order = await transaction.order.create({
                data: {
                    userId,
                    ...(idempotencyKey && idempotencyRequestHash
                        ? { idempotencyKey, idempotencyRequestHash }
                        : {}),
                    status: 'PENDING',
                    inventoryAllocationStatus: 'RESERVED',
                    subtotal: subtotal.toString(),
                    shippingFee: shippingFee.toString(),
                    discount: discount.toString(),
                    total: total.toString(),
                    voucherCode: dto.voucherCode,
                    shippingAddress: dto.shippingAddress,
                    note: dto.note,
                    paymentMethod: dto.paymentMethod,
                    paymentStatus: simulateQrPayment ? 'PAID' : 'PENDING',
                    payment: isFullBankTransfer
                        ? {
                            create: {
                                method: 'BANK_TRANSFER',
                                status: simulateQrPayment ? 'PAID' : 'PENDING',
                                amount: paymentAmount.toString(),
                                paidAt: simulateQrPayment ? new Date() : undefined,
                                gatewayData: simulateQrPayment
                                    ? { simulation: true }
                                    : undefined,
                            },
                        }
                        : undefined,
                    items: {
                        create: targetItems.map((item) => {
                            const unitPrice = Number(item.variant.price);
                            return {
                                productId: item.variant.productId,
                                variantId: item.variantId,
                                productName: item.variant.product.name,
                                color: item.variant.color,
                                storage: item.variant.storage,
                                imageUrl: item.variant.imageUrl,
                                quantity: item.quantity,
                                unitPrice: unitPrice.toString(),
                                unitCostSnapshot: item.variant.purchasePrice?.toString() ?? null,
                                total: (unitPrice * item.quantity).toString(),
                            };
                        }),
                    },
                },
                include: { items: { select: customerOrderItemSelect } },
            });
            const orderedVariantIds = targetItems.map((item) => item.variantId);
            await transaction.cartItem.deleteMany({
                where: {
                    cartId: cart.id,
                    variantId: { in: orderedVariantIds },
                },
            });
            return order;
        });
        if (replayedRequest)
            return order;
        try {
            const user = await this.prisma.user.findUnique({
                where: { id: userId },
                select: {
                    email: true,
                    profile: { select: { fullName: true } },
                },
            });
            if (!user?.email) {
                this.logger.warn(`Order confirmation email skipped: no email for order ${order.id}`);
                return order;
            }
            await this.sendOrderConfirmationEmail(user.email, user.profile?.fullName, order);
        }
        catch (error) {
            this.logger.error(`Order ${order.id} was created, but its confirmation email could not be sent`, error instanceof Error ? error.stack : undefined);
        }
        return order;
    }
    async sendOrderConfirmationEmail(email, profileName, order) {
        const serviceId = this.configService.get('emailjs.serviceId');
        const templateId = this.configService.get('emailjs.confirmTemplateId');
        const publicKey = this.configService.get('emailjs.publicKey');
        const privateKey = this.configService.get('emailjs.privateKey');
        if (!serviceId || !templateId || !publicKey || !privateKey) {
            throw new Error('EmailJS order confirmation configuration is incomplete');
        }
        const shippingAddress = typeof order.shippingAddress === 'object' &&
            order.shippingAddress !== null &&
            !Array.isArray(order.shippingAddress)
            ? order.shippingAddress
            : {};
        const getAddressValue = (key) => {
            const value = shippingAddress[key];
            return typeof value === 'string' ? value : '';
        };
        const currency = (value) => `${Number(value).toLocaleString('vi-VN')} đ`;
        const escapeHtml = (value) => value
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#39;');
        const orderItems = order.items
            .map((item, index) => {
            const variant = [item.storage, item.color].filter(Boolean).join(' / ');
            return `${index + 1}. ${item.productName}${variant ? ` (${variant})` : ''} x ${item.quantity} - ${currency(item.total)}`;
        })
            .join('\n');
        const orderItemsList = order.items.map((item) => {
            const variant = [item.storage, item.color].filter(Boolean).join(' / ');
            return {
                name: item.productName,
                productName: item.productName,
                product_name: item.productName,
                variant: variant || 'Mặc định',
                productVariant: variant || 'Mặc định',
                quantity: item.quantity,
                unit_price: currency(item.unitPrice),
                itemTotal: currency(item.total),
                line_total: currency(item.total),
                image_url: item.imageUrl ?? '',
            };
        });
        const orderItemsHtml = orderItemsList
            .map((item) => `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #eee">${escapeHtml(item.product_name)}</td>
            <td style="padding:10px;border-bottom:1px solid #eee">${escapeHtml(item.variant)}</td>
            <td style="padding:10px;border-bottom:1px solid #eee;text-align:center">${item.quantity}</td>
            <td style="padding:10px;border-bottom:1px solid #eee;text-align:right">${escapeHtml(item.line_total)}</td>
          </tr>`)
            .join('');
        const orderItemsTableHtml = `
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr>
            <th style="padding:10px;border-bottom:2px solid #ddd;text-align:left">Sản phẩm</th>
            <th style="padding:10px;border-bottom:2px solid #ddd;text-align:left">Phiên bản</th>
            <th style="padding:10px;border-bottom:2px solid #ddd;text-align:center">Số lượng</th>
            <th style="padding:10px;border-bottom:2px solid #ddd;text-align:right">Thành tiền</th>
          </tr>
        </thead>
        <tbody>${orderItemsHtml}</tbody>
      </table>`;
        const itemVariables = Object.fromEntries(orderItemsList.flatMap((item, index) => [
            [`item_${index + 1}_name`, item.product_name],
            [`item_${index + 1}_variant`, item.variant],
            [`item_${index + 1}_quantity`, item.quantity],
            [`item_${index + 1}_line_total`, item.line_total],
        ]));
        const variants = [
            ...new Set(order.items
                .map((item) => [item.storage, item.color].filter(Boolean).join(' / '))
                .filter(Boolean)),
        ].join(', ');
        const paymentMethods = {
            COD: 'Thanh toán khi nhận hàng',
            BANK_TRANSFER: 'Chuyển khoản ngân hàng',
            STRIPE: 'Thanh toán Stripe',
            VNPAY: 'VNPAY',
            MOMO: 'MoMo',
            INSTALLMENT: 'Trả góp',
        };
        const paymentStatuses = {
            PENDING: 'Chưa thanh toán',
            PAID: 'Đã thanh toán',
            FAILED: 'Thanh toán thất bại',
            REFUNDED: 'Đã hoàn tiền',
        };
        const customerName = getAddressValue('name') || profileName || 'Quý khách';
        const orderCode = `SOC-${String(order.id).padStart(4, '0')}`;
        const orderDate = order.createdAt.toLocaleString('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
        });
        const fulfillmentMode = getAddressValue('fulfillmentMode');
        const address = [getAddressValue('address'), getAddressValue('city')]
            .filter(Boolean)
            .join(', ');
        const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(10_000),
            body: JSON.stringify({
                service_id: serviceId,
                template_id: templateId,
                user_id: publicKey,
                accessToken: privateKey,
                template_params: {
                    email,
                    order_id: order.id,
                    orderCode,
                    customer_name: customerName,
                    customerName,
                    name: customerName,
                    order_date: orderDate,
                    orderDate,
                    year: order.createdAt.getFullYear(),
                    order_items: orderItems,
                    items: orderItems,
                    order_items_text: orderItems,
                    order_items_list: orderItemsList,
                    order_items_array: orderItemsList,
                    order_items_html: orderItemsTableHtml,
                    order_items_table: orderItemsTableHtml,
                    orderItemsList,
                    orderItemsHtml,
                    item_count: order.items.length,
                    item_quantity: order.items.reduce((sum, item) => sum + item.quantity, 0),
                    product_name: order.items
                        .map((item) => item.productName)
                        .join(', '),
                    productName: order.items[0]?.productName ?? '',
                    productVariant: orderItemsList[0]?.productVariant ?? '',
                    variant: variants,
                    category: variants,
                    quantity: order.items[0]?.quantity ?? 0,
                    itemTotal: orderItemsList[0]?.itemTotal ?? currency(order.total),
                    ...itemVariables,
                    subtotal: currency(order.subtotal),
                    shipping_fee: currency(order.shippingFee),
                    shippingFee: currency(order.shippingFee),
                    discount: currency(order.discount),
                    total: currency(order.total),
                    totalAmount: currency(order.total),
                    payment_method: paymentMethods[order.paymentMethod] ?? order.paymentMethod,
                    paymentMethod: paymentMethods[order.paymentMethod] ?? order.paymentMethod,
                    payment_status: paymentStatuses[order.paymentStatus] ?? order.paymentStatus,
                    paymentStatus: paymentStatuses[order.paymentStatus] ?? order.paymentStatus,
                    phone: getAddressValue('phone'),
                    customerPhone: getAddressValue('phone'),
                    address,
                    shipping_address: address,
                    shippingAddress: address,
                    fulfillment_mode: fulfillmentMode === 'STORE_PICKUP'
                        ? 'Nhận tại cửa hàng'
                        : fulfillmentMode === 'HOME_DELIVERY'
                            ? 'Giao hàng tận nơi'
                            : fulfillmentMode,
                    store_address: getAddressValue('storeAddress'),
                    appointment_time: getAddressValue('appointmentTime'),
                    voucher_code: order.voucherCode ?? '',
                    note: order.note ?? '',
                },
            }),
        });
        if (!response.ok) {
            const providerMessage = (await response.text())
                .replaceAll(privateKey, '[redacted]')
                .replaceAll(publicKey, '[redacted]')
                .replace(/[\r\n\t]+/g, ' ')
                .slice(0, 500);
            throw new Error(`EmailJS rejected order confirmation (HTTP ${response.status})${providerMessage ? `: ${providerMessage}` : ''}`);
        }
    }
};
exports.OrdersService = OrdersService;
exports.OrdersService = OrdersService = OrdersService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], OrdersService);
//# sourceMappingURL=orders.service.js.map