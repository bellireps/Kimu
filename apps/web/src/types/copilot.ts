export type CopilotRole = "user" | "assistant";

export interface CopilotConversationMessage {
  id?: string;
  role: CopilotRole;
  content: string;
  timestamp?: number;
}

export interface CopilotBaseToolCall<Name extends string, Params> {
  name: Name;
  parameters: Params;
  result?: string;
}

export type AddMediaToolCall = CopilotBaseToolCall<
  "add_media_to_timeline",
  {
    mediaId?: string;
    mediaName?: string;
    timelineStart?: number;
    trimStart?: number;
    trimEnd?: number;
    trackId?: string;
    trackType?: "media" | "audio" | "text";
    ripple?: boolean;
  }
>;

export type TrimElementToolCall = CopilotBaseToolCall<
  "trim_timeline_element",
  {
    elementId?: string;
    trackId?: string;
    mediaName?: string;
    trimStart?: number;
    trimEnd?: number;
  }
>;

export type SplitElementToolCall = CopilotBaseToolCall<
  "split_timeline_element",
  {
    elementId?: string;
    trackId?: string;
    mediaName?: string;
    splitTime: number;
    keepSide?: "left" | "right" | "both";
  }
>;

export type MovePlayheadToolCall = CopilotBaseToolCall<
  "move_playhead",
  {
    time: number;
  }
>;

export type DeleteElementToolCall = CopilotBaseToolCall<
  "delete_timeline_element",
  {
    elementId?: string;
    trackId?: string;
    mediaName?: string;
    ripple?: boolean;
  }
>;

export type CopilotToolCall =
  | AddMediaToolCall
  | TrimElementToolCall
  | SplitElementToolCall
  | MovePlayheadToolCall
  | DeleteElementToolCall
  | CopilotBaseToolCall<"noop", Record<string, never>>;

export interface CopilotResponsePayload {
  message: string;
  toolCalls: Array<CopilotToolCall>;
}
