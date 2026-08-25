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

const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "google/gemini-2.0-flash-lite-preview-02-05:free";

const MODELS = {
  riskAnalyst: OPENROUTER_MODEL,
  decisionMaker: OPENROUTER_MODEL,
  inventoryAdvisor: OPENROUTER_MODEL,
  severityScorer: OPENROUTER_MODEL,
  cascadeSimulator: OPENROUTER_MODEL,
  fallback: OPENROUTER_MODEL,
};

export async function callLLM(
  messages: LLMMessage[],
  agentType: keyof typeof MODELS = "riskAnalyst",
  retries = 2
): Promise<LLMResponse> {
  const model = MODELS[agentType] || MODELS.fallback;

  // If no API key, return mock response
  if (!OPENROUTER_API_KEY) {
    throw new Error(`OPENROUTER_API_KEY is not configured in environment variables. Cannot run ${agentType}.`);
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

        throw new Error(`OpenRouter HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json() as any;

      if (data.error) {
        throw new Error(`OpenRouter API Error: ${data.error.message || JSON.stringify(data.error)}`);
      }

      if (!data.choices || data.choices.length === 0) {
        throw new Error("OpenRouter returned empty choices array");
      }

      console.log(`🤖 [${agentType}] Model: ${model} | Latency: ${elapsed}ms | Tokens: ${data.usage?.total_tokens || "N/A"}`);

      return {
        content: data.choices?.[0]?.message?.content || "",
        model: data.model || model,
        usage: data.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
      };
    } catch (err) {
      console.error(`OpenRouter call error (attempt ${attempt + 1}):`, err);
      if (attempt === retries) {
        throw new Error(`OpenRouter API failed after ${retries} retries. Last error: ${err instanceof Error ? err.message : String(err)}`);
      }
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }

  throw new Error("Unexpected end of callLLM loop");
}

// ==================== TOOL CALLING (Agentic Loop) ====================

export interface ToolCallMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: any[];
  tool_call_id?: string;
  name?: string;
}

export interface ToolCallResult {
  content: string;
  model: string;
  toolExecutions: Array<{ tool: string; args: any; result: any }>;
}

export async function callLLMWithTools(
  messages: ToolCallMessage[],
  tools: any[],
  toolHandler: (name: string, args: Record<string, any>) => Promise<any>,
  onToolCall?: (toolName: string, args: any, result: any) => void,
  agentType: keyof typeof MODELS = "decisionMaker",
  maxIterations = 5,
): Promise<ToolCallResult> {
  const model = MODELS[agentType] || MODELS.fallback;

  if (!OPENROUTER_API_KEY) {
    throw new Error(`OPENROUTER_API_KEY not configured. Cannot run ${agentType} with tools.`);
  }

  const conversationMessages = [...messages];
  const toolExecutions: Array<{ tool: string; args: any; result: any }> = [];

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const startTime = Date.now();

    const response = await fetch(OPENROUTER_BASE_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://nexus-app.com",
        "X-Title": "NEXUS Supply Chain AI",
      },
      body: JSON.stringify({
        model,
        messages: conversationMessages,
        tools,
        temperature: 0.4,
        max_tokens: 3000,
      }),
    });

    const elapsed = Date.now() - startTime;

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter HTTP ${response.status}: ${errorText}`);
    }

    const data = (await response.json()) as any;

    if (data.error) {
      throw new Error(`OpenRouter API Error: ${data.error.message || JSON.stringify(data.error)}`);
    }

    if (!data.choices || data.choices.length === 0) {
      throw new Error("OpenRouter returned empty choices array");
    }

    const choice = data.choices[0];
    const assistantMessage = choice.message;

    console.log(
      `🤖 [${agentType}] Iteration ${iteration + 1} | Model: ${model} | Latency: ${elapsed}ms | Finish: ${choice.finish_reason}`
    );

    // Push assistant message to conversation
    conversationMessages.push(assistantMessage);

    // Check if the model wants to call tools
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      for (const toolCall of assistantMessage.tool_calls) {
        const toolName = toolCall.function.name;
        let toolArgs: Record<string, any> = {};

        try {
          toolArgs = JSON.parse(toolCall.function.arguments);
        } catch {
          toolArgs = {};
        }

        // Execute the tool
        const toolResult = await toolHandler(toolName, toolArgs);

        // Notify caller
        if (onToolCall) {
          onToolCall(toolName, toolArgs, toolResult);
        }

        toolExecutions.push({ tool: toolName, args: toolArgs, result: toolResult });

        // Push tool result back to conversation
        conversationMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          name: toolName,
          content: JSON.stringify(toolResult),
        });
      }

      // Continue loop: let the model process tool results
      continue;
    }

    // No tool calls → model is done, return final response
    return {
      content: assistantMessage.content || "",
      model: data.model || model,
      toolExecutions,
    };
  }

  // Max iterations reached: return whatever we have
  const lastAssistant = conversationMessages.filter((m) => m.role === "assistant").pop();
  return {
    content: lastAssistant?.content || "AI reached max tool iterations.",
    model,
    toolExecutions,
  };
}


export { MODELS };
