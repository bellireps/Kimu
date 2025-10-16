import { NextRequest, NextResponse } from "next/server";
import { env } from "@/env";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type {
  CopilotResponsePayload,
  CopilotToolCall,
  CopilotConversationMessage,
} from "@/types/copilot";

const requestSchema = z.object({
  message: z.string().min(1),
  projectId: z.string().min(1),
  conversationHistory: z
    .array(
      z.object({
        role: z.union([z.literal("user"), z.literal("assistant")]),
        content: z.string(),
      })
    )
    .default([]),
});

const toolMetadata: Array<{
  name: CopilotToolCall["name"];
  description: string;
}> = [
  {
    name: "add_media_to_timeline",
    description:
      "Añade un archivo multimedia existente al timeline. Requiere mediaName o mediaId, y opcionalmente timelineStart, trimStart, trimEnd, trackType.",
  },
  {
    name: "trim_timeline_element",
    description:
      "Recorta un elemento existente del timeline. Se puede referenciar por elementId o mediaName.",
  },
  {
    name: "split_timeline_element",
    description:
      "Divide un elemento del timeline en un tiempo específico. Se puede referenciar por elementId o mediaName.",
  },
  {
    name: "delete_timeline_element",
    description:
      "Elimina un elemento del timeline. Se puede referenciar por elementId o mediaName.",
  },
  {
    name: "move_playhead",
    description: "Mueve la línea de tiempo a un momento específico.",
  },
];

const anthropicModel = "claude-3-5-sonnet-latest";

const anthropic =
  env.ANTHROPIC_API_KEY !== undefined
    ? new Anthropic({
        apiKey: env.ANTHROPIC_API_KEY,
      })
    : null;

const createFallbackResponse = ({
  message,
}: {
  message: string;
}): CopilotResponsePayload => {
  const normalized = message.toLowerCase();
  const toolCalls: Array<CopilotToolCall> = [];

  const parseTime = (match: string | undefined): number | undefined => {
    if (!match) return;
    return parseFloat(match.replace(",", "."));
  };

  const addMatch = /añad[eé]|agrega|inserta|pon|agregar/i.test(normalized);
  const splitMatch = /divid[eé]|cort[aá]|split/i.test(normalized);
  const deleteMatch = /elimin[aá]|borr[aá]|quita|remove|delete/i.test(
    normalized
  );
  const moveMatch = /ve a|mueve|coloca|navega|go to|seek/i.test(normalized);
  const trimMatch = /recort[aá]|trim/i.test(normalized);

  if (addMatch && !splitMatch && !deleteMatch) {
    const timelineStartMatch =
      /(?:en|al|sobre|at)\s+(?:el\s+)?segundo\s+(\d+(?:[.,]\d+)?)/i.exec(
        normalized
      );
    const trimStartMatch =
      /(?:desde|a partir de|from)\s+(?:el\s+)?segundo\s+(\d+(?:[.,]\d+)?)/i.exec(
        normalized
      );
    const trimEndMatch =
      /(?:hasta|recórtalo en|recortalo|corta en|to)\s+(?:el\s+)?segundo\s+(\d+(?:[.,]\d+)?)/i.exec(
        normalized
      );

    toolCalls.push({
      name: "add_media_to_timeline",
      parameters: {
        timelineStart: parseTime(timelineStartMatch?.[1]),
        trimStart: parseTime(trimStartMatch?.[1]),
        trimEnd: parseTime(trimEndMatch?.[1]),
      },
    });
  } else if (splitMatch && !addMatch) {
    const splitTimeMatch =
      /(?:en|at|sobre)\s+(?:el\s+)?segundo\s+(\d+(?:[.,]\d+)?)/i.exec(
        normalized
      );
    if (splitTimeMatch) {
      toolCalls.push({
        name: "split_timeline_element",
        parameters: {
          splitTime: parseFloat(splitTimeMatch[1].replace(",", ".")),
        },
      });
    }
  } else if (deleteMatch) {
    toolCalls.push({
      name: "delete_timeline_element",
      parameters: {},
    });
  } else if (moveMatch) {
    const timeMatch = /(?:segundo|second)\s+(\d+(?:[.,]\d+)?)/i.exec(
      normalized
    );
    if (timeMatch) {
      toolCalls.push({
        name: "move_playhead",
        parameters: {
          time: parseFloat(timeMatch[1].replace(",", ".")),
        },
      });
    }
  } else if (trimMatch && !addMatch) {
    const trimStartMatch =
      /(?:desde|a partir de|from)\s+(?:el\s+)?segundo\s+(\d+(?:[.,]\d+)?)/i.exec(
        normalized
      );
    const trimEndMatch =
      /(?:hasta|to)\s+(?:el\s+)?segundo\s+(\d+(?:[.,]\d+)?)/i.exec(normalized);

    toolCalls.push({
      name: "trim_timeline_element",
      parameters: {
        trimStart: parseTime(trimStartMatch?.[1]),
        trimEnd: parseTime(trimEndMatch?.[1]),
      },
    });
  }

  if (toolCalls.length === 0) {
    toolCalls.push({
      name: "noop",
      parameters: {},
    });
  }

  return {
    message:
      "He analizado tu petición y preparado las acciones. Si necesitas algo más específico, por favor detállalo.",
    toolCalls,
  };
};

const buildAnthropicMessages = ({
  history,
  userMessage,
}: {
  history: Array<CopilotConversationMessage>;
  userMessage: string;
}) => {
  const systemPrompt = `Eres un asistente de IA especializado en edición de video en OpenCut, un editor de video web.

Tienes acceso a las siguientes herramientas:
- add_media_to_timeline: Añadir archivos multimedia al timeline
- trim_timeline_element: Recortar elementos (trimStart/trimEnd)
- split_timeline_element: Dividir elementos en un tiempo específico
- delete_timeline_element: Eliminar elementos del timeline
- move_playhead: Mover la línea de reproducción a un tiempo específico

Cuando el usuario pide añadir un video o archivo:
1. Si no especifica nombre, usa el primer archivo disponible
2. Si menciona "desde el segundo X", usa trimStart
3. Si menciona "hasta el segundo Y" o "recórtalo en Y", usa trimEnd
4. Si menciona "en el segundo Z" o "al segundo Z", usa timelineStart

Responde siempre en español de forma amable y concisa. Usa las herramientas disponibles para ejecutar las acciones solicitadas.`;

  const messages: Array<{ role: "user" | "assistant"; content: string }> = [
    {
      role: "user" as const,
      content: systemPrompt,
    },
    {
      role: "assistant" as const,
      content:
        "Entendido. Estoy listo para ayudarte con la edición de video. ¿Qué necesitas?",
    },
  ];

  messages.push(
    ...history.slice(-8).map((entry) => ({
      role: entry.role,
      content: entry.content,
    }))
  );

  messages.push({
    role: "user" as const,
    content: userMessage,
  });

  return messages;
};

const anthropicToolDefinitions = toolMetadata.map((tool) => ({
  name: tool.name,
  description: tool.description,
  input_schema: {
    type: "object",
    properties: {
      mediaId: { type: "string" },
      mediaName: { type: "string" },
      timelineStart: { type: "number" },
      trimStart: { type: "number" },
      trimEnd: { type: "number" },
      trackId: { type: "string" },
      trackType: {
        type: "string",
        enum: ["media", "audio", "text"],
      },
      elementId: { type: "string" },
      splitTime: { type: "number" },
      keepSide: {
        type: "string",
        enum: ["left", "right", "both"],
      },
      time: { type: "number" },
      ripple: { type: "boolean" },
    },
    additionalProperties: true,
  },
}));

const parseAnthropicToolCalls = ({
  content,
}: {
  content: Array<{
    type: string;
    text?: string;
    name?: string;
    input?: Record<string, unknown>;
  }>;
}): Array<CopilotToolCall> => {
  const toolCalls: Array<CopilotToolCall> = [];

  for (const block of content) {
    if (block.type === "tool_use" && block.name) {
      toolCalls.push({
        name: block.name as CopilotToolCall["name"],
        parameters: block.input ?? {},
      });
    }
  }

  return toolCalls;
};

export async function POST(request: NextRequest) {
  const json = await request.json();
  const parsed = requestSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Solicitud inválida",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { message, conversationHistory } = parsed.data;

  if (!anthropic) {
    const response = createFallbackResponse({ message });
    return NextResponse.json(response);
  }

  const messages = buildAnthropicMessages({
    history: conversationHistory,
    userMessage: message,
  });

  try {
    const completion = await anthropic.messages.create({
      model: anthropicModel,
      max_tokens: 1024,
      temperature: 0.5,
      messages,
      // @ts-expect-error - Anthropic types are complex and this is valid
      tools: anthropicToolDefinitions,
    });

    // @ts-expect-error - Content types are complex but work at runtime
    const toolCalls = parseAnthropicToolCalls({ content: completion.content });

    // @ts-expect-error - Content iteration works at runtime
    const composedMessage = completion.content
      .filter((block) => block.type === "text")
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("\n\n")
      .trim();

    const response: CopilotResponsePayload = {
      message: composedMessage || "Aquí tienes las acciones sugeridas.",
      toolCalls,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Anthropic error", error);
    const response = createFallbackResponse({ message });
    return NextResponse.json(response, { status: 200 });
  }
}
