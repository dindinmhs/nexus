const https = require('https');
const fs = require('fs');

const query = `[out:json][timeout:90];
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
out center;`;

const body = 'data=' + encodeURIComponent(query);

const endpoints = [
  { host: 'overpass-api.de', path: '/api/interpreter' },
  { host: 'overpass.kumi.systems', path: '/api/interpreter' },
  { host: 'maps.mail.ru', path: '/osm/tools/overpass/api/interpreter' },
];

function tryEndpoint(index) {
  if (index >= endpoints.length) {
    console.error('All endpoints failed!');
    process.exit(1);
  }
  
  const ep = endpoints[index];
  console.log(`Trying ${ep.host}...`);
  
  const options = {
    host: ep.host,
    path: ep.path,
    method: 'POST',
    timeout: 60000,
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(body),
      'User-Agent': 'NexusLogisticsApp/1.0'
    }
  };
  
  const req = https.request(options, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      if (data.startsWith('<')) {
        console.log(`${ep.host} returned XML (error page), trying next...`);
        tryEndpoint(index + 1);
        return;
      }
      try {
        const parsed = JSON.parse(data);
        fs.writeFileSync('osm_data.json', JSON.stringify(parsed, null, 2));
        console.log(`✅ Success! Got ${parsed.elements?.length || 0} elements from ${ep.host}`);
      } catch (e) {
        console.log(`${ep.host} returned invalid JSON, trying next...`);
        tryEndpoint(index + 1);
      }
    });
  });
  
  req.on('timeout', () => {
    console.log(`${ep.host} timed out, trying next...`);
    req.destroy();
    tryEndpoint(index + 1);
  });
  
  req.on('error', (e) => {
    console.log(`${ep.host} error: ${e.message}, trying next...`);
    tryEndpoint(index + 1);
  });
  
  req.write(body);
  req.end();
}

tryEndpoint(0);
