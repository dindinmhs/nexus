import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";

const rawUrl = process.env.DATABASE_URL || "postgresql://postgres:password@localhost:5433/nexus?schema=public";
const adapter = new PrismaPg({ connectionString: rawUrl });
const prisma = new PrismaClient({ adapter });

const realAirports = [
  { name: "Bandara Juanda (SUB)", lat: -7.3798, lng: 112.7879 },
  { name: "Bandara Sultan Hasanuddin (UPG)", lat: -5.0616, lng: 119.5539 },
  { name: "Bandara Sepinggan (BPN)", lat: -1.2683, lng: 116.8943 },
  { name: "Bandara Hang Nadim (BTH)", lat: 1.1211, lng: 104.1189 },
  { name: "Bandara Sam Ratulangi (MDC)", lat: 1.5385, lng: 124.9272 },
  { name: "Bandara Syamsudin Noor (BDJ)", lat: -3.4406, lng: 114.7618 },
  { name: "Bandara Minangkabau (PDG)", lat: -0.7876, lng: 100.2798 },
];

const realPorts = [
  { name: "Pelabuhan Tanjung Perak (Surabaya)", lat: -7.1995, lng: 112.7335 },
  { name: "Pelabuhan Makassar", lat: -5.1272, lng: 119.4103 },
  { name: "Pelabuhan Batu Ampar (Batam)", lat: 1.1627, lng: 104.0041 },
  { name: "Pelabuhan Benoa (Bali)", lat: -8.7441, lng: 115.2117 },
  { name: "Pelabuhan Bitung (Manado)", lat: 1.4429, lng: 125.1856 },
  { name: "Pelabuhan Semayang (Balikpapan)", lat: -1.2828, lng: 116.8143 },
  { name: "Pelabuhan Panjang (Lampung)", lat: -5.4674, lng: 105.3182 },
];

const realStations = [
  { name: "Stasiun Jakarta Gudang", lat: -6.1362, lng: 106.8166 },
  { name: "Stasiun Kalimas (Surabaya)", lat: -7.2139, lng: 112.7383 },
  { name: "Stasiun Semarang Tawang", lat: -6.9644, lng: 110.4279 },
  { name: "Stasiun Gedebage (Bandung)", lat: -6.9427, lng: 107.6917 },
];
async function main() {
  console.log("Seeding real Indonesian Hubs...");
  
  let addedCount = 0;
  
  for (const a of realAirports) {
    const exists = await prisma.supplyNode.findFirst({ where: { name: a.name }});
    if (!exists) {
      await prisma.supplyNode.create({
        data: {
          name: a.name, type: "AIRPORT", lat: a.lat, lng: a.lng,
          status: "ACTIVE", capacity: 10000, currentLoad: Math.floor(Math.random() * 5000)
        }
      });
      addedCount++;
    }
  }
  
  for (const p of realPorts) {
    const exists = await prisma.supplyNode.findFirst({ where: { name: p.name }});
    if (!exists) {
      await prisma.supplyNode.create({
        data: {
          name: p.name, type: "PORT", lat: p.lat, lng: p.lng,
          status: "ACTIVE", capacity: 50000, currentLoad: Math.floor(Math.random() * 20000)
        }
      });
      addedCount++;
    }
  }
  
  for (const s of realStations) {
    const exists = await prisma.supplyNode.findFirst({ where: { name: s.name }});
    if (!exists) {
      await prisma.supplyNode.create({
        data: {
          name: s.name, type: "STATION", lat: s.lat, lng: s.lng,
          status: "ACTIVE", capacity: 5000, currentLoad: Math.floor(Math.random() * 2000)
        }
      });
      addedCount++;
    }
  }
  
  console.log(`Successfully inserted ${addedCount} new major hubs into Database!`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(e => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
