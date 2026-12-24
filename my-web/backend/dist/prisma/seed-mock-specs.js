"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const pg_1 = require("pg");
const adapter_pg_1 = require("@prisma/adapter-pg");
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error('DATABASE_URL is required to seed mock product specifications.');
}
const databaseUrl = new URL(connectionString);
if (!['localhost', '127.0.0.1', '::1'].includes(databaseUrl.hostname)) {
    throw new Error('Mock specifications may only be seeded into a local database.');
}
const pool = new pg_1.Pool({ connectionString });
const prisma = new client_1.PrismaClient({ adapter: new adapter_pg_1.PrismaPg(pool) });
function hasExistingSpecs(specs) {
    if (specs === null)
        return false;
    if (typeof specs !== 'object')
        return true;
    if (Array.isArray(specs))
        return specs.length > 0;
    return Object.values(specs).some((value) => typeof value === 'string' ? value.trim().length > 0 : value !== null);
}
function mockSpecsForProduct(name, price) {
    const normalizedName = name.toLowerCase();
    if (price < 1_500_000) {
        return {
            screen: 'LCD 2.4 inch',
            chip: 'Nền tảng điện thoại phổ thông',
            ram: '48MB',
            camera: 'Camera cơ bản 0.3MP',
            battery: '1,000mAh',
            operatingSystem: 'Hệ điều hành điện thoại phổ thông',
            specSource: 'MOCK',
        };
    }
    if (normalizedName.includes('iphone')) {
        return {
            screen: 'OLED 6.1 inch',
            chip: 'Apple A-series',
            ram: '8GB',
            camera: 'Camera chính 48MP',
            battery: '4,000mAh',
            operatingSystem: 'iOS',
            specSource: 'MOCK',
        };
    }
    if (price >= 15_000_000) {
        return {
            screen: 'AMOLED 6.7 inch 120Hz',
            chip: 'Snapdragon 8-series',
            ram: '12GB',
            camera: 'Camera chính 50MP',
            battery: '5,000mAh, sạc nhanh',
            operatingSystem: 'Android',
            specSource: 'MOCK',
        };
    }
    if (price >= 6_000_000) {
        return {
            screen: 'AMOLED 6.7 inch 120Hz',
            chip: 'Snapdragon 7-series',
            ram: '8GB',
            camera: 'Camera chính 50MP',
            battery: '5,000mAh, sạc nhanh',
            operatingSystem: 'Android',
            specSource: 'MOCK',
        };
    }
    return {
        screen: 'LCD 6.6 inch',
        chip: 'MediaTek Helio G-series',
        ram: '6GB',
        camera: 'Camera chính 50MP',
        battery: '5,000mAh',
        operatingSystem: 'Android',
        specSource: 'MOCK',
    };
}
async function main() {
    const phoneCategory = await prisma.category.findUnique({
        where: { slug: 'dien-thoai' },
        select: { id: true },
    });
    if (!phoneCategory) {
        throw new Error('Phone category (dien-thoai) was not found.');
    }
    const products = await prisma.product.findMany({
        where: { categoryId: phoneCategory.id },
        select: { id: true, name: true, salePrice: true, basePrice: true, specs: true },
    });
    const pending = products
        .filter((product) => !hasExistingSpecs(product.specs))
        .map((product) => ({
        id: product.id,
        specs: mockSpecsForProduct(product.name, Number(product.salePrice ?? product.basePrice ?? 0)),
    }));
    if (pending.length) {
        await prisma.$transaction(pending.map(({ id, specs }) => prisma.product.update({
            where: { id },
            data: { specs },
        })));
    }
    console.log(`Added or normalized mock specifications for ${pending.length} of ${products.length} phone products. Existing non-mock specifications were left unchanged.`);
}
main()
    .catch((error) => {
    console.error('Mock specification seed failed:', error);
    process.exitCode = 1;
})
    .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
});
//# sourceMappingURL=seed-mock-specs.js.map