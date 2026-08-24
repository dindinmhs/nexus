const { PrismaClient } = require('./generated/prisma');
const prisma = new PrismaClient();

const OVERPASS_URL = "http://overpass-api.de/api/interpreter";

const query = `
[out:json][timeout:25];
area["ISO3166-1"="ID"][admin_level=2]->.searchArea;
(
  node["aeroway"="aerodrome"]["aerodrome"="international"](area.searchArea);
  way["aeroway"="aerodrome"]["aerodrome"="international"](area.searchArea);
  node["landuse"="port"](area.searchArea);
  way["landuse"="port"](area.searchArea);
);
out center;
`;

async function main() {
  console.log("Fetching OSM data...");
  const res = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "data=" + encodeURIComponent(query)
  });
  
  if (!res.ok) {
    throw new Error("Overpass API failed: " + res.statusText);
  }
  
  const data = await res.json();
  const elements = data.elements || [];
  
  const airports = [];
  const ports = [];
  
  for (const el of elements) {
    const isAirport = el.tags?.aeroway === "aerodrome";
    const name = el.tags?.name || (isAirport ? "Unnamed Airport" : "Unnamed Port");
    
    // Some OSM ways return center lat/lon
    const lat = el.lat || el.center?.lat;
    const lon = el.lon || el.center?.lon;
    
    if (!lat || !lon) continue;
    
    if (isAirport) {
      airports.push({ name, lat, lng: lon });
    } else {
      ports.push({ name, lat, lng: lon });
    }
  }
  
  // Clean duplicates by name (rough)
  const uniqueAirports = Array.from(new Map(airports.map(item => [item.name, item])).values()).slice(0, 30);
  const uniquePorts = Array.from(new Map(ports.map(item => [item.name, item])).values()).slice(0, 40);
  
  console.log(`Found ${uniqueAirports.length} International Airports & ${uniquePorts.length} Ports`);
  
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
  
  console.log(`Successfully inserted ${addedCount} new hubs into Database!`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(e => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
