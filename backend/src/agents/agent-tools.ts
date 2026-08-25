// Agent Tools - Functions that the AI can call autonomously
// These are the "hands" of the AI agent

import { prisma } from "../../lib/prisma.js";

// ==================== TOOL DEFINITIONS (sent to OpenRouter) ====================

export const AGENT_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "search_nearby_nodes",
      description:
        "Cari node supply chain (pelabuhan, bandara, gudang, pabrik) terdekat berdasarkan koordinat dan tipe. Gunakan ini untuk mencari alternatif rute atau fasilitas pengganti.",
      parameters: {
        type: "object",
        properties: {
          lat: { type: "number", description: "Latitude titik referensi" },
          lng: { type: "number", description: "Longitude titik referensi" },
          type: {
            type: "string",
            enum: ["PORT", "AIRPORT", "STATION", "DISTRIBUTION_CENTER", "MANUFACTURER", "SUPPLIER", "CUSTOMER"],
            description: "Tipe node yang dicari",
          },
          excludeNodeId: {
            type: "string",
            description: "ID node yang harus dikecualikan dari hasil (misal: node yang sedang bermasalah)",
          },
        },
        required: ["lat", "lng", "type"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_shipments_by_node",
      description:
        "Ambil daftar semua shipment (pengiriman) yang terhubung ke sebuah node, baik sebagai asal maupun tujuan. Gunakan untuk mencari shipment yang terdampak gangguan.",
      parameters: {
        type: "object",
        properties: {
          nodeId: { type: "string", description: "ID node yang ingin dicek shipment-nya" },
        },
        required: ["nodeId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "reroute_shipment",
      description:
        "Usulkan perpindahan tujuan sebuah shipment ke node baru. HANYA gunakan setelah search_nearby_nodes untuk mendapatkan ID node tujuan yang valid.",
      parameters: {
        type: "object",
        properties: {
          shipmentId: { type: "string", description: "ID shipment yang akan di-reroute" },
          newDestNodeId: { type: "string", description: "ID node tujuan baru (HARUS dari hasil search_nearby_nodes)" },
        },
        required: ["shipmentId", "newDestNodeId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_node_status",
      description:
        "Usulkan perubahan status operasional sebuah node supply chain. Gunakan untuk menonaktifkan node yang terkena bencana atau mengaktifkan kembali node yang sudah pulih.",
      parameters: {
        type: "object",
        properties: {
          nodeId: { type: "string", description: "ID node yang statusnya akan diubah" },
          status: {
            type: "string",
            enum: ["ACTIVE", "AT_RISK", "DISRUPTED", "OFFLINE"],
            description: "Status baru untuk node",
          },
        },
        required: ["nodeId", "status"],
      },
    },
  }
];

// ==================== TOOL HANDLERS (executed locally) ====================

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function executeToolCall(
  toolName: string,
  args: Record<string, any>
): Promise<{ success: boolean; data: any; summary: string }> {
  console.log(`🔧 [Tool Call] ${toolName}(${JSON.stringify(args)})`);

  switch (toolName) {
    case "search_nearby_nodes": {
      const { lat, lng, type, excludeNodeId } = args;
      const allNodes = await prisma.supplyNode.findMany({
        where: {
          type: type,
          status: "ACTIVE",
          ...(excludeNodeId ? { id: { not: excludeNodeId } } : {}),
        },
        select: { id: true, name: true, lat: true, lng: true, type: true, status: true, capacity: true },
      });

      const withDistance = allNodes
        .map((n) => ({
          ...n,
          distance_km: Math.round(haversineDistance(lat, lng, n.lat, n.lng)),
        }))
        .sort((a, b) => a.distance_km - b.distance_km)
        .slice(0, 5);

      const summary = withDistance.length > 0
        ? `Ditemukan ${withDistance.length} ${type} terdekat: ${withDistance.map((n) => `${n.name} (${n.distance_km}km)`).join(", ")}`
        : `Tidak ditemukan ${type} aktif di sekitar lokasi.`;

      return { success: true, data: withDistance, summary };
    }

    case "get_shipments_by_node": {
      const { nodeId } = args;
      const shipments = await prisma.shipment.findMany({
        where: {
          OR: [{ originNodeId: nodeId }, { destNodeId: nodeId }],
          status: { not: "DELIVERED" },
        },
        select: {
          id: true,
          code: true,
          status: true,
          commodity: true,
          cargoValue: true,
          originNode: { select: { id: true, name: true } },
          destNode: { select: { id: true, name: true } },
        },
      });

      const simplified = shipments.map((s) => ({
        id: s.id,
        code: s.code,
        status: s.status,
        commodity: s.commodity,
        cargoValue: Number(s.cargoValue),
        origin: s.originNode.name,
        originId: s.originNode.id,
        dest: s.destNode.name,
        destId: s.destNode.id,
      }));

      const summary = `Ditemukan ${simplified.length} shipment aktif terhubung ke node ini.`;
      return { success: true, data: simplified, summary };
    }

    case "reroute_shipment": {
      const { shipmentId, newDestNodeId } = args;

      const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
      const destNode = await prisma.supplyNode.findUnique({ where: { id: newDestNodeId } });

      if (!shipment) {
        return { success: false, data: null, summary: `Shipment ${shipmentId} tidak ditemukan di database.` };
      }
      if (!destNode) {
        return { success: false, data: null, summary: `Node tujuan ${newDestNodeId} tidak ditemukan di database.` };
      }

      // DO NOT ACTUALLY UPDATE DB! Just simulate it for the AI to include in the JSON options.
      const summary = `Usulan: Alihkan Shipment ${shipment.code} ke ${destNode.name}. Menunggu persetujuan user.`;
      console.log(`🚀 [Agent Action Proposed] ${summary}`);
      return { success: true, data: { shipmentCode: shipment.code, newDest: destNode.name }, summary };
    }

    case "update_node_status": {
      const { nodeId, status } = args;

      const node = await prisma.supplyNode.findUnique({ where: { id: nodeId } });
      if (!node) {
        return { success: false, data: null, summary: `Node ${nodeId} tidak ditemukan di database.` };
      }

      // DO NOT ACTUALLY UPDATE DB! Just simulate it.
      const summary = `Usulan: Ubah status ${node.name} menjadi ${status}. Menunggu persetujuan user.`;
      console.log(`🚀 [Agent Action Proposed] ${summary}`);
      return { success: true, data: { nodeName: node.name, newStatus: status }, summary };
    }

    default:
      return { success: false, data: null, summary: `Tool '${toolName}' tidak dikenal.` };
  }
}
