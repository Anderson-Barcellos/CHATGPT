import { NextRequest, NextResponse } from "next/server";
import {
  getConversation,
  updateConversation,
  archiveConversation,
  permanentlyDeleteConversation,
} from "../data";
import { jsonError } from "@/lib/api/errors";
import { readJsonWithLimit } from "@/lib/server/readJsonWithLimit";
import { requireAppAuth } from "@/lib/server/routeAuth";
import { deserializeMessage, serializeConversation } from "@/lib/storage/serializers";
import { ConversationWorkspace } from "@/types";

export const dynamic = "force-dynamic";

// O snapshot é da conversa inteira e pode incluir várias imagens PNG 4K em base64.
const CONVERSATION_UPDATE_BODY_LIMIT_BYTES = 128 * 1024 * 1024;

function normalizeWorkspace(
  value: unknown
): ConversationWorkspace | undefined {
  if (!value || typeof value !== "object") return undefined;

  const rawWorkspace = value as { notes?: unknown };
  if (!rawWorkspace.notes || typeof rawWorkspace.notes !== "object") return undefined;

  const rawNotes = rawWorkspace.notes as {
    objective?: unknown;
    body?: unknown;
    nextSteps?: unknown;
  };

  if (
    rawNotes.objective !== undefined &&
    typeof rawNotes.objective !== "string"
  ) {
    return undefined;
  }

  if (rawNotes.body !== undefined && typeof rawNotes.body !== "string") {
    return undefined;
  }

  if (
    rawNotes.nextSteps !== undefined &&
    !Array.isArray(rawNotes.nextSteps)
  ) {
    return undefined;
  }

  const nextSteps = Array.isArray(rawNotes.nextSteps)
    ? rawNotes.nextSteps
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    : [];

  return {
    notes: {
      objective: (rawNotes.objective ?? "").trim(),
      body: (rawNotes.body ?? "").trim(),
      nextSteps,
      updatedAt: new Date(),
    },
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const conversation = await getConversation(id);
  if (!conversation) {
    return jsonError(404, "Not found", {
      message: "Conversa nao encontrada.",
      code: "conversation_not_found",
    });
  }
  return NextResponse.json(serializeConversation(conversation));
}

async function handleConversationUpdate(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { id } = await params;
    const body = await readJsonWithLimit<Record<string, unknown>>(request, {
      limitBytes: CONVERSATION_UPDATE_BODY_LIMIT_BYTES,
    });
    if (!body.ok && body.reason === "too_large") {
      return jsonError(413, "Conversation update too large", {
        message: "A conversa ficou grande demais para salvar (limite de 128 MiB por atualização).",
        code: "conversation_update_too_large",
      });
    }
    if (!body.ok || !body.value || typeof body.value !== "object" || Array.isArray(body.value)) {
      return jsonError(400, "Invalid conversation update", {
        message: "Não consegui ler os dados da conversa para salvar.",
        code: "invalid_conversation_update",
      });
    }
    const payload = body.value;
    const hasWorkspace = Object.prototype.hasOwnProperty.call(
      payload,
      "workspace"
    );
    const parsedWorkspace = hasWorkspace
      ? normalizeWorkspace(payload.workspace)
      : undefined;
    const titleUpdate =
      typeof payload.title === "string" ? payload.title : undefined;
    const messagesUpdate = Array.isArray(payload.messages)
      ? payload.messages.map((message) =>
          deserializeMessage(message as Parameters<typeof deserializeMessage>[0])
        )
      : undefined;

    if (hasWorkspace && !parsedWorkspace) {
      return jsonError(400, "Invalid workspace payload", {
        message: "Formato inválido para workspace da conversa.",
        code: "invalid_workspace_payload",
      });
    }

    const updates = {
      ...(titleUpdate !== undefined && { title: titleUpdate }),
      ...(Array.isArray(payload.messages) && { messages: messagesUpdate }),
      ...(hasWorkspace && { workspace: parsedWorkspace }),
    };
    const updated = await updateConversation(id, updates);
    if (!updated) {
      return jsonError(404, "Not found", {
        message: "Conversa nao encontrada.",
        code: "conversation_not_found",
      });
    }
    return NextResponse.json(serializeConversation(updated));
  } catch (err) {
    console.error("[conversations] update error", err);
    return jsonError(500, "Failed to update conversation", {
      message: "Nao consegui salvar essa conversa agora.",
      code: "conversation_update_failed",
    });
  }
}

export const PUT = handleConversationUpdate;
export const POST = handleConversationUpdate;

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { id } = await params;
    const conversation = await getConversation(id);
    if (!conversation) {
      return jsonError(404, "Not found", {
        message: "Conversa nao encontrada.",
        code: "conversation_not_found",
      });
    }

    if (request.nextUrl.searchParams.get("permanent") === "true") {
      const report = await permanentlyDeleteConversation(id);
      return NextResponse.json({ success: true, permanent: true, report });
    }

    const archived = await archiveConversation(id);
    if (!archived) {
      return jsonError(404, "Not found", {
        message: "Conversa nao encontrada.",
        code: "conversation_not_found",
      });
    }
    return NextResponse.json({ success: true, archived: true });
  } catch (err) {
    console.error("[conversations] DELETE error", err);
    return jsonError(500, "Failed to delete conversation", {
      message: "Nao consegui excluir essa conversa agora.",
      code: "conversation_delete_failed",
    });
  }
}
