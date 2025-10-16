"use client";

import { type KeyboardEvent } from "react";
import { Button } from "../ui/button";
import { Sparkles } from "lucide-react";
import { useCopilotStore } from "@/stores/copilot-store";

export function CopilotButton() {
  const { toggleCopilot, isOpen } = useCopilotStore();

  if (isOpen) {
    return null;
  }

  const handleKeyDown = ({ key, preventDefault }: KeyboardEvent<HTMLButtonElement>) => {
    if (key === "Enter" || key === " ") {
      preventDefault();
      toggleCopilot();
    }
  };

  return (
    <Button
      onClick={toggleCopilot}
      onKeyDown={handleKeyDown}
      className="fixed right-4 bottom-4 h-14 w-14 rounded-full shadow-2xl z-40"
      size="icon"
      variant="primary"
      type="button"
      title="Abrir copiloto IA"
    >
      <Sparkles className="h-6 w-6" title="Abrir copiloto IA" />
    </Button>
  );
}
