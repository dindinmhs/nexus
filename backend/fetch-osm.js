import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";

const rawUrl = process.env.DATABASE_URL || "postgresql://postgres:password@localhost:5433/nexus?schema=public";
const adapter = new PrismaPg({ connectionString: rawUrl });
const prisma = new PrismaClient({ adapter });

const OVERPASS_URL = "https://overpass.kumi.systems/api/interpreter";

const query = `
[out:json][timeout:50];
area["ISO3166-1"="ID"][admin_level=2]->.searchArea;
(
  node["aeroway"="aerodrome"]["iata"](area.searchArea);
  way["aeroway"="aerodrome"]["iata"](area.searchArea);
  node["industrial"="port"](area.searchArea);
  way["industrial"="port"](area.searchArea);
  node["amenity"="ferry_terminal"](area.searchArea);
  way["amenity"="ferry_terminal"](area.searchArea);
  node["railway"="station"](area.searchArea);
  way["railway"="station"](area.searchArea);
);
out center;
`;

async function main() {
  console.log("Reading local OSM data...");
  const fs = await import('fs');
  const path = await import('path');
  
  let data;
  try {
    const filePath = path.join(process.cwd(), 'osm_data.json');
    const fileContent = fs.readFileSync(filePath, 'utf8');
    data = JSON.parse(fileContent);
  } catch (err) {
    throw new Error("Failed to read osm_data.json: " + err.message);
  }
  
  const elements = data.elements || [];
  
  const airports = [];
  const ports = [];
  const stations = [];
  
  for (const el of elements) {
    const isAirport = el.tags?.aeroway === "aerodrome";
    const isStation = el.tags?.railway === "station";
    const name = el.tags?.name || (isAirport ? "Unnamed Airport" : isStation ? "Unnamed Station" : "Unnamed Port");
    
    // Some OSM ways return center lat/lon
    const lat = el.lat || el.center?.lat;
    const lon = el.lon || el.center?.lon;
    
    if (!lat || !lon) continue;
    
    if (isAirport) {
      airports.push({ name, lat, lng: lon });
    } else if (isStation) {
      stations.push({ name, lat, lng: lon });
    } else {
      ports.push({ name, lat, lng: lon });
    }
  }
  
  // Clean duplicates by name (rough)
  const uniqueAirports = Array.from(new Map(airports.map(item => [item.name, item])).values()).slice(0, 30);
  const uniquePorts = Array.from(new Map(ports.map(item => [item.name, item])).values()).slice(0, 40);
  const uniqueStations = Array.from(new Map(stations.map(item => [item.name, item])).values()).slice(0, 30);
  
  console.log(`Found ${uniqueAirports.length} International Airports, ${uniquePorts.length} Ports, and ${uniqueStations.length} Stations`);
  
  let addedCount = 0;
  
  // Insert Airports
  for (const a of uniqueAirports) {
    const exists = await prisma.supplyNode.findFirst({ where: { name: a.name }});
    if (!exists) {
      await prisma.supplyNode.create({
        data: {
          name: a.name,
          type: "AIRPORT",
          lat: a.lat,
          lng: a.lng,
          status: "ACTIVE",
          capacity: 10000,
          currentLoad: 2000
        }
      });
      addedCount++;
    }
  }
  
  // Insert Ports
  for (const p of uniquePorts) {
    const exists = await prisma.supplyNode.findFirst({ where: { name: p.name }});
    if (!exists) {
      await prisma.supplyNode.create({
        data: {
          name: p.name,
          type: "PORT",
          lat: p.lat,
          lng: p.lng,
          status: "ACTIVE",
          capacity: 50000,
          currentLoad: 10000
        }
      });
      addedCount++;
    }
  }

  // Insert Stations
  for (const s of uniqueStations) {
    const exists = await prisma.supplyNode.findFirst({ where: { name: s.name }});
    if (!exists) {
      await prisma.supplyNode.create({
        data: {
          name: s.name,
          type: "STATION",
          lat: s.lat,
          lng: s.lng,
          status: "ACTIVE",
          capacity: 5000,
          currentLoad: 1000
        }
      });
      addedCount++;
    }
  }
  
  console.log(`Successfully inserted ${addedCount} new hubs into Database!`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(e => {
    console.error("⚠️ Overpass API Timeout/Error. Skipping external node fetch. Base nodes are still seeded.");
    console.error(e.message);
    prisma.$disconnect();
    process.exit(0);
  });
