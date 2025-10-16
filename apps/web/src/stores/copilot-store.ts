import { create } from "zustand";
import type { CopilotToolCall } from "@/types/copilot";

export interface CopilotMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  toolCalls?: Array<CopilotToolCall>;
}

interface CopilotStore {
  messages: Array<CopilotMessage>;
  isOpen: boolean;
  isProcessing: boolean;

  toggleCopilot: () => void;
  openCopilot: () => void;
  closeCopilot: () => void;
  addMessage: (message: Omit<CopilotMessage, "id" | "timestamp">) => string;
  updateMessage: (message: {
    id: string;
    updates: Partial<CopilotMessage>;
  }) => void;
  clearMessages: () => void;
  setProcessing: (config: { isProcessing: boolean }) => void;
}

export const useCopilotStore = create<CopilotStore>((set) => ({
  messages: [],
  isOpen: false,
  isProcessing: false,

  toggleCopilot: () => set((state) => ({ isOpen: !state.isOpen })),

  openCopilot: () => set({ isOpen: true }),

  closeCopilot: () => set({ isOpen: false }),

  addMessage: (message) => {
    const id = `${Date.now()}-${Math.random()}`;
    const timestamp = Date.now();

    set((state) => ({
      messages: [
        ...state.messages,
        {
          ...message,
          id,
          timestamp,
        },
      ],
    }));

    return id;
  },

  updateMessage: ({ id, updates }) =>
    set((state) => ({
      messages: state.messages.map((message) =>
        message.id === id ? { ...message, ...updates } : message
      ),
    })),

  clearMessages: () => set({ messages: [] }),

  setProcessing: ({ isProcessing }) => set({ isProcessing }),
}));
