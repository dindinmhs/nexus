// OpenRouter API Client
// Uses free-tier models for AI inference

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";

export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMResponse {
  content: string;
  model: string;
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

const MODELS = {
  riskAnalyst: "meta-llama/llama-3.1-8b-instruct:free",
  decisionMaker: "mistralai/mistral-7b-instruct:free",
  inventoryAdvisor: "meta-llama/llama-3.1-8b-instruct:free",
  severityScorer: "meta-llama/llama-3.1-8b-instruct:free",
  cascadeSimulator: "meta-llama/llama-3.1-8b-instruct:free",
  fallback: "nousresearch/hermes-3-llama-3.1-405b:free",
};

export async function callLLM(
  messages: LLMMessage[],
  agentType: keyof typeof MODELS = "riskAnalyst",
  retries = 2
): Promise<LLMResponse> {
  const model = MODELS[agentType] || MODELS.fallback;

  // If no API key, return mock response
  if (!OPENROUTER_API_KEY) {
    console.warn(`⚠️ No OPENROUTER_API_KEY set. Using mock response for ${agentType}`);
    return getMockResponse(agentType, messages);
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const startTime = Date.now();

      const response = await fetch(OPENROUTER_BASE_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://nexus-app.com",
          "X-Title": "NEXUS Supply Chain AI",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.7,
          max_tokens: 2000,
        }),
      });

      const elapsed = Date.now() - startTime;

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`OpenRouter error (attempt ${attempt + 1}):`, response.status, errorText);

        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }

        // Fallback to mock on final failure
        return getMockResponse(agentType, messages);
      }

      const data = await response.json() as { choices: Array<{ message: { content: string } }>; model: string; usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number } };

      console.log(`🤖 [${agentType}] Model: ${model} | Latency: ${elapsed}ms | Tokens: ${data.usage?.total_tokens || "N/A"}`);

      return {
        content: data.choices[0]?.message?.content || "",
        model: data.model,
        usage: data.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
      };
    } catch (err) {
      console.error(`OpenRouter call error (attempt ${attempt + 1}):`, err);
      if (attempt === retries) {
        return getMockResponse(agentType, messages);
      }
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }

  return getMockResponse(agentType, messages);
}

function getMockResponse(agentType: string, _messages: LLMMessage[]): LLMResponse {
  const mockResponses: Record<string, string> = {
    riskAnalyst: JSON.stringify({
      severity: "HIGH",
      estimated_delay_days: 4,
      financial_exposure: 25000000,
      confidence: 87,
      reasoning: "Berdasarkan analisis data, terdapat risiko keterlambatan 4 hari akibat kondisi cuaca dan congestion pelabuhan. Kargo berisiko mengalami SLA breach dengan potensi penalty finansial.",
    }),
    decisionMaker: JSON.stringify({
      options: [
        {
          id: "A",
          title: "Reroute via Jalur Alternatif",
          description: "Alihkan pengiriman melalui jalur alternatif yang lebih aman",
          additional_cost: 18500000,
          delay_reduction: "4 hari → 1 hari",
          risk_level: "LOW",
          downstream_impact: "Minimal — hanya perlu adjustment 1 carrier",
          confidence: 82,
        },
        {
          id: "B",
          title: "Tunggu Kondisi Normal",
          description: "Tetap di jalur saat ini, estimasi delay 2-3 hari",
          additional_cost: 0,
          delay_reduction: "Tidak ada pengurangan",
          risk_level: "MEDIUM",
          downstream_impact: "2 gudang terdampak keterlambatan stok",
          confidence: 65,
        },
        {
          id: "C",
          title: "Split Cargo & Parallel Delivery",
          description: "Bagi kargo menjadi 2 batch, kirim via jalur darat dan laut",
          additional_cost: 35000000,
          delay_reduction: "4 hari → 0 hari (partial)",
          risk_level: "MEDIUM",
          downstream_impact: "Kompleksitas operasional meningkat, butuh koordinasi ekstra",
          confidence: 71,
        },
      ],
    }),
    inventoryAdvisor: JSON.stringify({
      recommendations: [
        {
          type: "REORDER",
          sku: "SKU-0291",
          warehouse: "Gudang Jakarta",
          current_stock: 20,
          safety_stock: 50,
          recommendation: "Reorder 200 unit dari Supplier Karawang",
          urgency: "HIGH",
        },
        {
          type: "TRANSFER",
          from: "Gudang Surabaya (surplus 300 unit)",
          to: "Gudang Bali (shortage 150 unit)",
          recommendation: "Transfer 150 unit SKU-0112",
          urgency: "MEDIUM",
        },
        {
          type: "DEAD_STOCK",
          sku: "SKU-0445",
          warehouse: "Gudang Palembang",
          recommendation: "Tidak ada pergerakan 60 hari. Review disposal atau diskon.",
          urgency: "LOW",
        },
      ],
    }),
    severityScorer: JSON.stringify({
      severity: "HIGH",
      reasoning: "Insiden melibatkan aset bernilai tinggi dengan potensi kerugian signifikan. SLA delivery terancam breach. Diperlukan tindakan segera untuk mitigasi.",
      recommended_action: "Segera lakukan assessment kondisi dan koordinasi dengan tim terkait untuk contingency plan.",
    }),
    cascadeSimulator: JSON.stringify({
      affected_shipments: 12,
      affected_downstream_nodes: ["Gudang Jakarta", "Gudang Bandung", "Gudang Surabaya"],
      total_financial_exposure: 2500000000,
      estimated_recovery_days: 7,
      mitigation_plan: [
        "Reroute 5 shipment ke Gudang Cikarang (kapasitas 72%)",
        "Transfer stok darurat dari Gudang Palembang",
        "Hold 3 shipment non-urgent dan notifikasi customer",
      ],
    }),
  };

  return {
    content: mockResponses[agentType] || '{"message": "Mock response"}',
    model: "mock",
    usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
  };
}

export { MODELS };
