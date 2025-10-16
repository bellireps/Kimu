"use client";

import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from "react";
import { useCopilotStore } from "@/stores/copilot-store";
import { Button } from "../ui/button";
import { X, Send, Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProjectStore } from "@/stores/project-store";
import { executeCopilotTools } from "@/lib/copilot-executor";
import type { CopilotResponsePayload } from "@/types/copilot";

export function CopilotPanel() {
  const {
    isOpen,
    closeCopilot,
    messages,
    isProcessing,
    addMessage,
    setProcessing,
  } = useCopilotStore();
  const { activeProject } = useProjectStore();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const handleClose = () => {
    closeCopilot();
  };

  const handleCloseKeyDown = ({ key, preventDefault }: KeyboardEvent<HTMLButtonElement>) => {
    if (key === "Enter" || key === " ") {
      preventDefault();
      handleClose();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSubmit = async ({ preventDefault }: FormEvent<HTMLFormElement>) => {
    preventDefault();

    if (!input.trim() || isProcessing || !activeProject) {
      return;
    }

    const userMessage = input.trim();
    setInput("");

    addMessage({
      role: "user",
      content: userMessage,
    });

    setProcessing({ isProcessing: true });

    try {
      const response = await fetch("/api/copilot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          projectId: activeProject.id,
          conversationHistory: messages.slice(-10),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response from copilot");
      }

      const data: CopilotResponsePayload = await response.json();

      let executedToolCalls = data.toolCalls ?? [];

      if (executedToolCalls.length > 0) {
        const executionResult = executeCopilotTools({
          toolCalls: executedToolCalls,
        });
        executedToolCalls = executionResult.toolCalls;
        console.log("Execution result:", executionResult.summary);
      }

      addMessage({
        role: "assistant",
        content: data.message,
        toolCalls: executedToolCalls,
      });
    } catch (error) {
      console.error("Copilot error:", error);
      addMessage({
        role: "assistant",
        content: "Lo siento, ha ocurrido un error. Por favor intenta de nuevo.",
      });
    } finally {
      setProcessing({ isProcessing: false });
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed right-4 bottom-4 w-[400px] h-[600px] bg-background border border-border rounded-lg shadow-2xl flex flex-col z-50">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" title="Copiloto IA" />
          <h3 className="font-semibold text-sm">Copiloto IA</h3>
        </div>
        <Button
          variant="secondary"
          size="icon"
          onClick={handleClose}
          onKeyDown={handleCloseKeyDown}
          className="h-8 w-8"
          type="button"
          title="Cerrar copiloto"
        >
          <X className="h-4 w-4" title="Cerrar copiloto" />
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <Sparkles className="w-12 h-12 mb-4 opacity-50" title="Copiloto IA" />
            <p className="text-sm mb-2">¡Hola! Soy tu copiloto de IA</p>
            <p className="text-xs">
              Puedo ayudarte a editar videos con comandos como:
            </p>
            <ul className="text-xs mt-2 space-y-1 text-left">
              <li>• "Añade este video al timeline"</li>
              <li>• "Recorta el video desde 5 segundos"</li>
              <li>• "Corta el clip en el segundo 10"</li>
              <li>• "Duplica el elemento seleccionado"</li>
            </ul>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex gap-3",
              message.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "rounded-lg px-4 py-2 max-w-[85%]",
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              )}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              {message.toolCalls && message.toolCalls.length > 0 && (
                <div className="mt-2 pt-2 border-t border-border/50 space-y-1">
                  {message.toolCalls.map((call, idx) => (
                    <div key={idx} className="text-xs opacity-75">
                      ✓ {call.result ?? call.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isProcessing && (
          <div className="flex gap-3 justify-start">
            <div className="rounded-lg px-4 py-2 bg-muted">
              <Loader2 className="w-4 h-4 animate-spin" title="Procesando" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form ref={formRef} onSubmit={handleSubmit} className="border-t border-border p-4">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                formRef.current?.requestSubmit();
              }
            }}
            placeholder="Escribe un comando..."
            className="flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 min-h-[60px] max-h-[120px]"
            disabled={isProcessing}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isProcessing}
            className="h-[60px] w-[60px] shrink-0"
            title="Enviar comando"
          >
            <Send className="h-4 w-4" title="Enviar comando" />
          </Button>
        </div>
      </form>
    </div>
  );
}
