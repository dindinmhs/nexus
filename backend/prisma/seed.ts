import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { hashSync } from "bcryptjs";

// For seeding, use the same URL as the backend
const rawUrl = process.env.DATABASE_URL || "postgresql://postgres:password@localhost:5433/nexus?schema=public";
const adapter = new PrismaPg({ connectionString: rawUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding NEXUS database...\n");

  // Clean existing data in proper dependency order
  await prisma.notification.deleteMany();
  await prisma.decision.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.shipment.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.user.deleteMany();
  await prisma.carrier.deleteMany();
  await prisma.supplyNode.deleteMany();

  console.log("✅ Cleaned existing data");

  // ============== 1. SUPPLY NODES ==============
  const nodes = await Promise.all([
    // Suppliers (5)
    prisma.supplyNode.create({
      data: {
        name: "Supplier Medan",
        type: "SUPPLIER",
        lat: 3.5952,
        lng: 98.6722,
        address: "Jl. Industri KIM Medan, Sumatera Utara",
        capacity: 5000,
        currentLoad: 3200,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Supplier Karawang",
        type: "SUPPLIER",
        lat: -6.3067,
        lng: 107.2975,
        address: "Kawasan Industri KIIC Karawang, Jawa Barat",
        capacity: 8000,
        currentLoad: 6100,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Supplier Semarang",
        type: "SUPPLIER",
        lat: -6.9666,
        lng: 110.4196,
        address: "Kawasan Industri Wijayakusuma, Semarang",
        capacity: 4000,
        currentLoad: 2800,
        status: "AT_RISK",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Supplier Surabaya",
        type: "SUPPLIER",
        lat: -7.2504,
        lng: 112.7688,
        address: "Kawasan Industri SIER Surabaya, Jawa Timur",
        capacity: 6000,
        currentLoad: 4500,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Supplier Makassar",
        type: "SUPPLIER",
        lat: -5.1477,
        lng: 119.4327,
        address: "Kawasan Industri Makassar (KIMA), Sulawesi Selatan",
        capacity: 3000,
        currentLoad: 1200,
        status: "ACTIVE",
      },
    }),
    // Manufacturers (2)
    prisma.supplyNode.create({
      data: {
        name: "Pabrik Perakitan Cikarang",
        type: "MANUFACTURER",
        lat: -6.2913,
        lng: 107.1518,
        address: "Kawasan Industri Delta Silicon, Cikarang",
        capacity: 25000,
        currentLoad: 18000,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Pabrik Sepatu Sidoarjo",
        type: "MANUFACTURER",
        lat: -7.4208,
        lng: 112.7214,
        address: "Kawasan Industri Sidoarjo, Jawa Timur",
        capacity: 12000,
        currentLoad: 9000,
        status: "ACTIVE",
      },
    }),
    // Distribution Centers / Gudang (8)
    prisma.supplyNode.create({
      data: {
        name: "Gudang Jakarta",
        type: "DISTRIBUTION_CENTER",
        lat: -6.2088,
        lng: 106.8456,
        address: "Jl. Pergudangan Sunter, Jakarta Utara",
        capacity: 15000,
        currentLoad: 10800,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Gudang Cikarang",
        type: "DISTRIBUTION_CENTER",
        lat: -6.3197,
        lng: 107.1736,
        address: "Kawasan MM2100 Cikarang, Bekasi",
        capacity: 20000,
        currentLoad: 14400,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Gudang Bandung",
        type: "DISTRIBUTION_CENTER",
        lat: -6.9175,
        lng: 107.6191,
        address: "Jl. Soekarno Hatta, Bandung",
        capacity: 10000,
        currentLoad: 7200,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Gudang Surabaya",
        type: "DISTRIBUTION_CENTER",
        lat: -7.2756,
        lng: 112.7526,
        address: "Margomulyo Industri, Surabaya",
        capacity: 12000,
        currentLoad: 9600,
        status: "AT_RISK",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Gudang Bali",
        type: "DISTRIBUTION_CENTER",
        lat: -8.6705,
        lng: 115.2126,
        address: "Jl. Bypass Ngurah Rai, Denpasar",
        capacity: 5000,
        currentLoad: 2100,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Gudang Makassar",
        type: "DISTRIBUTION_CENTER",
        lat: -5.1354,
        lng: 119.4238,
        address: "Jl. Perintis Kemerdekaan, Makassar",
        capacity: 8000,
        currentLoad: 3200,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Gudang Balikpapan",
        type: "DISTRIBUTION_CENTER",
        lat: -1.2379,
        lng: 116.8529,
        address: "Kariangau Industrial Estate, Balikpapan",
        capacity: 6000,
        currentLoad: 4800,
        status: "DISRUPTED",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Gudang Palembang",
        type: "DISTRIBUTION_CENTER",
        lat: -2.9761,
        lng: 104.7754,
        address: "Jl. Demang Lebar Daun, Palembang",
        capacity: 7000,
        currentLoad: 5600,
        status: "ACTIVE",
      },
    }),
    // Ports (2)
    prisma.supplyNode.create({
      data: {
        name: "Pelabuhan Tanjung Priok",
        type: "PORT",
        lat: -6.1,
        lng: 106.8825,
        address: "Tanjung Priok, Jakarta Utara",
        capacity: 50000,
        currentLoad: 38000,
        status: "AT_RISK",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Pelabuhan Belawan",
        type: "PORT",
        lat: 3.7858,
        lng: 98.6842,
        address: "Belawan, Medan, Sumatera Utara",
        capacity: 30000,
        currentLoad: 12000,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Pelabuhan Makassar",
        type: "PORT",
        lat: -5.1272,
        lng: 119.4103,
        address: "Makassar, Sulawesi Selatan",
        capacity: 40000,
        currentLoad: 15000,
        status: "ACTIVE",
      },
    }),
    // Airports (3)
    prisma.supplyNode.create({
      data: {
        name: "Bandara Soekarno-Hatta (CGK)",
        type: "AIRPORT",
        lat: -6.1256,
        lng: 106.6558,
        address: "Tangerang, Banten",
        capacity: 10000,
        currentLoad: 5000,
        status: "ACTIVE",
      }
    }),
    prisma.supplyNode.create({
      data: {
        name: "Bandara Ngurah Rai (DPS)",
        type: "AIRPORT",
        lat: -8.7482,
        lng: 115.1668,
        address: "Badung, Bali",
        capacity: 5000,
        currentLoad: 3000,
        status: "ACTIVE",
      }
    }),
    prisma.supplyNode.create({
      data: {
        name: "Bandara Kualanamu (KNO)",
        type: "AIRPORT",
        lat: 3.6422,
        lng: 98.8778,
        address: "Deli Serdang, Sumatera Utara",
        capacity: 7000,
        currentLoad: 4000,
        status: "ACTIVE",
      }
    }),
    // Customers (2)
    prisma.supplyNode.create({
      data: {
        name: "Toko Elektronik Pusat Jakarta",
        type: "CUSTOMER",
        lat: -6.1914,
        lng: 106.8228,
        address: "Thamrin, Jakarta Pusat",
        capacity: 2000,
        currentLoad: 1800,
        status: "ACTIVE",
      },
    }),
    prisma.supplyNode.create({
      data: {
        name: "Distributor Sepatu Bali",
        type: "CUSTOMER",
        lat: -8.6750,
        lng: 115.2250,
        address: "Denpasar Selatan, Bali",
        capacity: 1500,
        currentLoad: 1200,
        status: "ACTIVE",
      },
    }),
  ]);
  console.log(`✅ Seeded ${nodes.length} supply nodes`);

  const [
    supplierMedan, supplierKarawang, supplierSemarang, supplierSurabaya, supplierMakassar,
    manufakturCikarang, manufakturSidoarjo,
    gudangJakarta, gudangCikarang, gudangBandung, gudangSurabaya, gudangBali,
    gudangMakassar, gudangBalikpapan, gudangPalembang,
    portPriok, portBelawan, portMakassar,
    airportCGK, airportDPS, airportKNO,
    customerJakarta, customerBali
  ] = nodes;

  // ============== 2. SUPPLIERS ==============
  const suppliers = await Promise.all([
    prisma.supplier.create({
      data: { name: "PT Komponen Nusantara", contact: "komponen@nusantara.co.id", location: "Medan", reliabilityPct: 92, nodeId: supplierMedan!.id },
    }),
    prisma.supplier.create({
      data: { name: "PT Bahan Jaya", contact: "info@bahanjaya.co.id", location: "Karawang", reliabilityPct: 88, nodeId: supplierKarawang!.id },
    }),
    prisma.supplier.create({
      data: { name: "PT Sumber Makmur", contact: "sumber@makmur.co.id", location: "Semarang", reliabilityPct: 78, nodeId: supplierSemarang!.id },
    }),
    prisma.supplier.create({
      data: { name: "PT Logistik Timur", contact: "logistik@timur.co.id", location: "Surabaya", reliabilityPct: 95, nodeId: supplierSurabaya!.id },
    }),
    prisma.supplier.create({
      data: { name: "PT Sulawesi Material", contact: "material@sulawesi.co.id", location: "Makassar", reliabilityPct: 85, nodeId: supplierMakassar!.id },
    }),
  ]);
  console.log(`✅ Seeded ${suppliers.length} suppliers`);

  // ============== 3. CARRIERS ==============
  const carriers = await Promise.all([
    prisma.carrier.create({
      data: { name: "PT Maju Bersama Logistics", contact: "ops@majulogistics.co.id", onTimeRatePct: 91, vehicleCount: 45 },
    }),
    prisma.carrier.create({
      data: { name: "PT Cepat Kirim", contact: "dispatch@cepatkirim.co.id", onTimeRatePct: 87, vehicleCount: 30 },
    }),
    prisma.carrier.create({
      data: { name: "PT Antar Nusantara Express", contact: "cs@antarnusantara.co.id", onTimeRatePct: 94, vehicleCount: 60 },
    }),
  ]);
  console.log(`✅ Seeded ${carriers.length} carriers`);

  const [carrierMaju, carrierCepat, carrierAntar] = carriers;

  // ============== 4. USERS (With Role Scoping) ==============
  const users = await Promise.all([
    // ADMIN: VP Supply Chain (Global access, no scope limits)
    prisma.user.create({
      data: {
        name: "Budi Santoso",
        email: "admin@nexus.co.id",
        passwordHash: hashSync("admin123", 10),
        role: "ADMIN",
      },
    }),

    // OPS_MANAGER: Operations Manager (Global tactical access)
    prisma.user.create({
      data: {
        name: "Rini Wulandari",
        email: "rini@nexus.co.id",
        passwordHash: hashSync("ops123", 10),
        role: "OPS_MANAGER",
      },
    }),

    // WAREHOUSE_SUPERVISOR: Scoped to Gudang Jakarta
    prisma.user.create({
      data: {
        name: "Agus Prasetyo",
        email: "agus@nexus.co.id",
        passwordHash: hashSync("warehouse123", 10),
        role: "WAREHOUSE_SUPERVISOR",
        nodeId: gudangJakarta!.id,
      },
    }),

    // CARRIER: Scoped to PT Maju Bersama Logistics
    prisma.user.create({
      data: {
        name: "Joko Widodo",
        email: "joko@carrier.co.id",
        passwordHash: hashSync("carrier123", 10),
        role: "CARRIER",
        carrierId: carrierMaju!.id,
      },
    }),
  ]);
  console.log(`✅ Seeded ${users.length} users (with carrier & node scoping relations)`);

  const [admin, opsManager, warehouseSupervisor, carrierUser] = users;
  if (!admin || !opsManager || !warehouseSupervisor || !carrierUser) throw new Error("Users not created");

  // ============== 5. SHIPMENTS (20) ==============
  const now = new Date();
  const day = 86400000;

  const shipments = await Promise.all([
    prisma.shipment.create({
      data: {
        code: "SHP-0001", transportType: "SHIP", originNodeId: supplierMedan!.id, destNodeId: gudangJakarta!.id, carrierId: carrierMaju!.id,
        currentLat: 2.5, currentLng: 101.5, status: "ON_TRACK", cargoValue: BigInt(450000000),
        commodity: "Komponen Elektronik", weightKg: 2500, etaOriginal: new Date(now.getTime() + 3 * day),
        etaPredicted: new Date(now.getTime() + 3 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0002", transportType: "TRUCK", originNodeId: supplierKarawang!.id, destNodeId: gudangCikarang!.id, carrierId: carrierCepat!.id,
        currentLat: -6.31, currentLng: 107.2, status: "ON_TRACK", cargoValue: BigInt(120000000),
        commodity: "Bahan Baku Plastik", weightKg: 5000, etaOriginal: new Date(now.getTime() + 1 * day),
        etaPredicted: new Date(now.getTime() + 1 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0003", transportType: "TRUCK", originNodeId: supplierSurabaya!.id, destNodeId: gudangBali!.id, carrierId: carrierAntar!.id,
        currentLat: -7.8, currentLng: 114.0, status: "AT_RISK", cargoValue: BigInt(340000000),
        commodity: "Peralatan Mesin", weightKg: 8000, etaOriginal: new Date(now.getTime() + 2 * day),
        etaPredicted: new Date(now.getTime() + 6 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0004", transportType: "TRUCK", originNodeId: gudangJakarta!.id, destNodeId: gudangBandung!.id, carrierId: carrierMaju!.id,
        currentLat: -6.6, currentLng: 107.0, status: "ON_TRACK", cargoValue: BigInt(85000000),
        commodity: "Consumer Goods", weightKg: 3000, etaOriginal: new Date(now.getTime() + 1 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0005", transportType: "TRUCK", originNodeId: portPriok!.id, destNodeId: gudangCikarang!.id, carrierId: carrierCepat!.id,
        currentLat: -6.15, currentLng: 106.9, status: "DELAYED", cargoValue: BigInt(780000000),
        commodity: "Suku Cadang Otomotif", weightKg: 12000, etaOriginal: new Date(now.getTime() - 1 * day),
        etaPredicted: new Date(now.getTime() + 3 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0006", transportType: "TRUCK", originNodeId: supplierSemarang!.id, destNodeId: gudangSurabaya!.id, carrierId: carrierAntar!.id,
        currentLat: -7.1, currentLng: 111.5, status: "ON_TRACK", cargoValue: BigInt(200000000),
        commodity: "Tekstil", weightKg: 4000, etaOriginal: new Date(now.getTime() + 2 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0007", transportType: "SHIP", originNodeId: gudangSurabaya!.id, destNodeId: gudangMakassar!.id, carrierId: carrierMaju!.id,
        currentLat: -6.5, currentLng: 115.0, status: "AT_RISK", cargoValue: BigInt(520000000),
        commodity: "Elektronik Konsumer", weightKg: 6000, etaOriginal: new Date(now.getTime() + 4 * day),
        etaPredicted: new Date(now.getTime() + 7 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0008", transportType: "TRUCK", originNodeId: supplierMedan!.id, destNodeId: portBelawan!.id, carrierId: carrierCepat!.id,
        currentLat: 3.7, currentLng: 98.68, status: "ON_TRACK", cargoValue: BigInt(95000000),
        commodity: "Karet Alam", weightKg: 10000, etaOriginal: new Date(now.getTime() + 1 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0009", transportType: "TRUCK", originNodeId: gudangCikarang!.id, destNodeId: gudangPalembang!.id, carrierId: carrierAntar!.id,
        currentLat: -4.5, currentLng: 105.5, status: "ON_TRACK", cargoValue: BigInt(310000000),
        commodity: "FMCG Products", weightKg: 7000, etaOriginal: new Date(now.getTime() + 3 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0010", transportType: "SHIP", originNodeId: portPriok!.id, destNodeId: gudangBalikpapan!.id, carrierId: carrierMaju!.id,
        currentLat: -3.0, currentLng: 112.0, status: "DISRUPTED", cargoValue: BigInt(650000000),
        commodity: "Alat Berat", weightKg: 20000, etaOriginal: new Date(now.getTime() - 2 * day),
        etaPredicted: new Date(now.getTime() + 5 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0011", transportType: "TRUCK", originNodeId: supplierKarawang!.id, destNodeId: gudangJakarta!.id, carrierId: carrierCepat!.id,
        currentLat: -6.25, currentLng: 107.0, status: "ON_TRACK", cargoValue: BigInt(175000000),
        commodity: "Kemasan Produk", weightKg: 3500, etaOriginal: new Date(now.getTime() + 1 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0012", transportType: "TRUCK", originNodeId: gudangBandung!.id, destNodeId: gudangSurabaya!.id, carrierId: carrierAntar!.id,
        currentLat: -7.0, currentLng: 109.5, status: "ON_TRACK", cargoValue: BigInt(290000000),
        commodity: "Farmasi", weightKg: 1500, etaOriginal: new Date(now.getTime() + 2 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0013", transportType: "TRUCK", originNodeId: supplierMakassar!.id, destNodeId: gudangMakassar!.id, carrierId: carrierMaju!.id,
        currentLat: -5.14, currentLng: 119.43, status: "DELIVERED", cargoValue: BigInt(60000000),
        commodity: "Bahan Bangunan", weightKg: 15000, etaOriginal: new Date(now.getTime() - 3 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0014", transportType: "FLIGHT", originNodeId: gudangJakarta!.id, destNodeId: gudangBali!.id, carrierId: carrierCepat!.id,
        currentLat: -7.5, currentLng: 112.5, status: "AT_RISK", cargoValue: BigInt(410000000),
        commodity: "Produk Kosmetik", weightKg: 2000, etaOriginal: new Date(now.getTime() + 3 * day),
        etaPredicted: new Date(now.getTime() + 5 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0015", transportType: "SHIP", originNodeId: portBelawan!.id, destNodeId: gudangPalembang!.id, carrierId: carrierAntar!.id,
        currentLat: 1.0, currentLng: 103.0, status: "ON_TRACK", cargoValue: BigInt(230000000),
        commodity: "Minyak Kelapa Sawit", weightKg: 25000, etaOriginal: new Date(now.getTime() + 4 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0016", transportType: "SHIP", originNodeId: supplierSurabaya!.id, destNodeId: gudangBalikpapan!.id, carrierId: carrierMaju!.id,
        currentLat: -4.0, currentLng: 115.0, status: "DELAYED", cargoValue: BigInt(380000000),
        commodity: "Komponen Otomotif", weightKg: 9000, etaOriginal: new Date(now.getTime() - 1 * day),
        etaPredicted: new Date(now.getTime() + 2 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0017", transportType: "TRUCK", originNodeId: gudangPalembang!.id, destNodeId: gudangJakarta!.id, carrierId: carrierCepat!.id,
        currentLat: -4.5, currentLng: 105.8, status: "ON_TRACK", cargoValue: BigInt(140000000),
        commodity: "Pupuk", weightKg: 18000, etaOriginal: new Date(now.getTime() + 2 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0018", transportType: "SHIP", originNodeId: gudangMakassar!.id, destNodeId: gudangBali!.id, carrierId: carrierAntar!.id,
        currentLat: -7.0, currentLng: 117.0, status: "ON_TRACK", cargoValue: BigInt(195000000),
        commodity: "Makanan Olahan", weightKg: 5500, etaOriginal: new Date(now.getTime() + 3 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0019", transportType: "TRUCK", originNodeId: supplierSemarang!.id, destNodeId: gudangBandung!.id, carrierId: carrierMaju!.id,
        currentLat: -6.95, currentLng: 109.0, status: "DELIVERED", cargoValue: BigInt(75000000),
        commodity: "Kertas & Packaging", weightKg: 8000, etaOriginal: new Date(now.getTime() - 2 * day),
      },
    }),
    prisma.shipment.create({
      data: {
        code: "SHP-0020", transportType: "TRAIN", originNodeId: gudangCikarang!.id, destNodeId: gudangSurabaya!.id, carrierId: carrierCepat!.id,
        currentLat: -6.8, currentLng: 110.0, status: "ON_TRACK", cargoValue: BigInt(260000000),
        commodity: "Peralatan Listrik", weightKg: 4500, etaOriginal: new Date(now.getTime() + 2 * day),
      },
    }),
  ]);
  console.log(`✅ Seeded ${shipments.length} shipments`);

  // ============== 6. INVENTORY (40 items: 5 SKU × 8 gudang) ==============
  const skus = [
    { sku: "SKU-0291", productName: "Resistor 100Ω Pack-1000" },
    { sku: "SKU-0112", productName: "LCD Panel 15-inch" },
    { sku: "SKU-0445", productName: "Capacitor 47μF Bundle" },
    { sku: "SKU-0783", productName: "PCB Board Type-A" },
    { sku: "SKU-0556", productName: "Kabel USB-C 1m (100pcs)" },
  ];

  const warehouses = [gudangJakarta!, gudangCikarang!, gudangBandung!, gudangSurabaya!, gudangBali!, gudangMakassar!, gudangBalikpapan!, gudangPalembang!];

  const inventoryData: Array<{
    sku: string; productName: string; nodeId: string;
    currentStock: number; safetyStock: number; status: "CRITICAL" | "NORMAL" | "OVERSTOCK";
    lastMovement: Date;
  }> = [];

  for (const sku of skus) {
    for (const wh of warehouses) {
      const safetyStock = 50;
      let currentStock: number;
      let status: "CRITICAL" | "NORMAL" | "OVERSTOCK";

      // Create realistic variety
      const rand = Math.random();
      if (rand < 0.15) {
        currentStock = Math.floor(Math.random() * 30) + 5;
        status = "CRITICAL";
      } else if (rand < 0.85) {
        currentStock = Math.floor(Math.random() * 200) + 60;
        status = "NORMAL";
      } else {
        currentStock = Math.floor(Math.random() * 300) + 300;
        status = "OVERSTOCK";
      }

      inventoryData.push({
        sku: sku.sku,
        productName: sku.productName,
        nodeId: wh.id,
        currentStock,
        safetyStock,
        status,
        lastMovement: new Date(now.getTime() - Math.floor(Math.random() * 30) * day),
      });
    }
  }

  for (const inv of inventoryData) {
    await prisma.inventory.create({ data: inv });
  }
  console.log(`✅ Seeded ${inventoryData.length} inventory items`);

  // ============== 7. INCIDENTS (5) ==============
  const incidents = await Promise.all([
    prisma.incident.create({
      data: {
        shipmentId: shipments[4]!.id, // SHP-0005 (DELAYED)
        nodeId: portPriok!.id,
        type: "SIGNIFICANT_DELAY",
        description: "Kapal kargo tertahan di Pelabuhan Tanjung Priok akibat congestion tinggi. Antrian kapal mencapai 48 jam. Suku cadang otomotif senilai Rp 780jt tertunda.",
        severity: "HIGH",
        severityReason: "Financial impact Rp 780jt (range Rp 100-500jt+). SLA breach imminent. Pelanggan otomotif membutuhkan suku cadang untuk lini produksi.",
        status: "IN_PROGRESS",
        reportedById: opsManager.id,
      },
    }),
    prisma.incident.create({
      data: {
        shipmentId: shipments[9]!.id, // SHP-0010 (DISRUPTED)
        type: "NATURAL_DISASTER",
        description: "Badai tropis di Selat Makassar menyebabkan kapal pengangkut alat berat terhenti. Cuaca buruk diprediksi berlangsung 3-5 hari. Kargo senilai Rp 650jt.",
        severity: "CRITICAL",
        severityReason: "Badai tropis + kargo Rp 650jt + safety hazard (alat berat). Recovery time 5+ hari. Multiple downstream impact.",
        status: "REPORTED",
        reportedById: opsManager.id,
      },
    }),
    prisma.incident.create({
      data: {
        shipmentId: shipments[2]!.id, // SHP-0003 (AT_RISK)
        type: "CARGO_DAMAGE",
        description: "Sebagian peralatan mesin mengalami kerusakan kemasan akibat handling yang kurang baik saat loading di Surabaya. Estimasi 15% kargo terdampak.",
        severity: "MEDIUM",
        severityReason: "Kerusakan parsial (15%). Financial impact ~Rp 51jt (15% dari Rp 340jt). Barang masih bisa di-salvage sebagian.",
        status: "ACKNOWLEDGED",
        reportedById: warehouseSupervisor.id,
      },
    }),
    prisma.incident.create({
      data: {
        shipmentId: shipments[15]!.id, // SHP-0016 (DELAYED)
        type: "VEHICLE_ACCIDENT",
        description: "Truk pengangkut komponen otomotif mengalami kecelakaan ringan di Tol Trans Kalimantan. Driver selamat, kondisi kargo sedang diperiksa.",
        severity: "HIGH",
        severityReason: "Kecelakaan kendaraan + kargo Rp 380jt. Potensi kerusakan barang. SLA terancam breach karena sudah terlambat 1 hari.",
        status: "IN_PROGRESS",
        reportedById: carrierUser.id,
      },
    }),
    prisma.incident.create({
      data: {
        nodeId: gudangBalikpapan!.id,
        type: "SYSTEM_FAILURE",
        description: "Sistem WMS Gudang Balikpapan mengalami downtime sejak pagi. Tidak bisa proses inbound/outbound. Sudah 12 jam offline.",
        severity: "MEDIUM",
        severityReason: "System downtime 12 jam. Mempengaruhi operasional 1 gudang. Financial impact dari delayed processing ~Rp 45jt.",
        status: "REPORTED",
        reportedById: warehouseSupervisor.id,
      },
    }),
  ]);
  console.log(`✅ Seeded ${incidents.length} incidents`);

  // ============== 8. DECISIONS ==============
  const decisions = await Promise.all([
    prisma.decision.create({
      data: {
        incidentId: incidents[0]!.id,
        optionsJson: [
          {
            id: "A",
            title: "Reroute via Pelabuhan Belawan",
            description: "Alihkan rute ke Pelabuhan Belawan yang saat ini low congestion",
            additional_cost: 18500000,
            delay_reduction: "4 hari → 1 hari",
            risk_level: "LOW",
            downstream_impact: "Minimal — hanya 1 carrier adjustment",
            confidence: 82,
          },
          {
            id: "B",
            title: "Tunggu Antrian Normal",
            description: "Tetap di Tanjung Priok, estimasi selesai 2 hari",
            additional_cost: 0,
            delay_reduction: "Tidak ada",
            risk_level: "MEDIUM",
            downstream_impact: "2 gudang terdampak keterlambatan stok",
            confidence: 65,
          },
          {
            id: "C",
            title: "Split Cargo via Darat",
            description: "Pindahkan 50% kargo ke truk darat jalur Pantura",
            additional_cost: 35000000,
            delay_reduction: "4 hari → 0 hari (partial)",
            risk_level: "MEDIUM",
            downstream_impact: "Operasional kompleks, butuh 3 truk tambahan",
            confidence: 71,
          },
        ],
        selectedOption: "A",
        status: "ACCEPTED",
        decidedById: opsManager.id,
      },
    }),
  ]);
  console.log(`✅ Seeded ${decisions.length} decisions`);

  // ============== 9. NOTIFICATIONS (10) ==============
  const notifications = await Promise.all([
    prisma.notification.create({ data: { userId: opsManager.id, type: "CRITICAL_ALERT", title: "🔴 Badai Tropis Terdeteksi", message: "Badai tropis di Selat Makassar mengancam SHP-0010. Kargo Rp 650jt at-risk.", relatedId: incidents[1]!.id } }),
    prisma.notification.create({ data: { userId: opsManager.id, type: "DECISION_REQUIRED", title: "⚠️ Keputusan Diperlukan", message: "Insiden SHP-0005 di Tanjung Priok membutuhkan keputusan segera. 3 opsi tersedia.", relatedId: incidents[0]!.id } }),
    prisma.notification.create({ data: { userId: opsManager.id, type: "INCIDENT_UPDATE", title: "Kecelakaan Truk SHP-0016", message: "Truk SHP-0016 kecelakaan di Tol Trans Kalimantan. Kargo sedang diperiksa.", relatedId: incidents[3]!.id, isRead: true } }),
    prisma.notification.create({ data: { userId: warehouseSupervisor.id, type: "INVENTORY_ALERT", title: "🔴 Stok Kritis: SKU-0291", message: "SKU-0291 di Gudang Jakarta tersisa 12 unit (safety stock: 50). Segera reorder.", relatedId: gudangJakarta!.id } }),
    prisma.notification.create({ data: { userId: warehouseSupervisor.id, type: "CRITICAL_ALERT", title: "WMS Balikpapan Down", message: "Sistem WMS Gudang Balikpapan offline 12 jam. Operasional terganggu.", relatedId: incidents[4]!.id } }),
    prisma.notification.create({ data: { userId: admin.id, type: "ACTION_COMPLETED", title: "✅ Keputusan Diterima", message: "Rini menerima opsi A (Reroute via Belawan) untuk insiden SHP-0005.", relatedId: decisions[0]!.id, isRead: true } }),
    prisma.notification.create({ data: { userId: opsManager.id, type: "INCIDENT_UPDATE", title: "Cargo Damage SHP-0003", message: "Kerusakan kemasan SHP-0003 dikonfirmasi 15%. Inspeksi lanjutan diperlukan.", relatedId: incidents[2]!.id } }),
    prisma.notification.create({ data: { userId: admin.id, type: "DECISION_REQUIRED", title: "⚠️ Badai — Butuh Keputusan", message: "Insiden badai tropis untuk SHP-0010 membutuhkan keputusan dari management.", relatedId: incidents[1]!.id } }),
    prisma.notification.create({ data: { userId: carrierUser.id, type: "INCIDENT_UPDATE", title: "Laporan Kecelakaan Diterima", message: "Laporan kecelakaan truk SHP-0016 telah diterima dan sedang ditangani.", relatedId: incidents[3]!.id, isRead: true } }),
    prisma.notification.create({ data: { userId: warehouseSupervisor.id, type: "INVENTORY_ALERT", title: "Overstock SKU-0112 Surabaya", message: "SKU-0112 di Gudang Surabaya overstock (350 unit). Pertimbangkan transfer ke Bali.", relatedId: gudangSurabaya!.id } }),
  ]);
  console.log(`✅ Seeded ${notifications.length} notifications`);

  console.log("\n🎉 Seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
