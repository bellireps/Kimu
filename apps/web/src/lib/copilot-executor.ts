"use client";

import { useTimelineStore } from "@/stores/timeline-store";
import { useMediaStore } from "@/stores/media-store";
import { usePlaybackStore } from "@/stores/playback-store";
import type { CopilotToolCall } from "@/types/copilot";

export function executeCopilotTools({
  toolCalls,
}: {
  toolCalls: Array<CopilotToolCall>;
}): { summary: string; toolCalls: Array<CopilotToolCall> } {
  const results: Array<string> = [];
  const executedCalls: Array<CopilotToolCall> = [];

  for (const call of toolCalls) {
    switch (call.name) {
      case "add_media_to_timeline": {
        const result = addMediaToTimeline(call.parameters);
        executedCalls.push({
          name: "add_media_to_timeline",
          parameters: call.parameters,
          result,
        });
        break;
      }

      case "trim_timeline_element": {
        const result = trimTimelineElement(call.parameters);
        executedCalls.push({
          name: "trim_timeline_element",
          parameters: call.parameters,
          result,
        });
        break;
      }

      case "split_timeline_element": {
        const result = splitTimelineElement(call.parameters);
        executedCalls.push({
          name: "split_timeline_element",
          parameters: call.parameters,
          result,
        });
        break;
      }

      case "delete_timeline_element": {
        const result = deleteTimelineElement(call.parameters);
        executedCalls.push({
          name: "delete_timeline_element",
          parameters: call.parameters,
          result,
        });
        break;
      }

      case "move_playhead": {
        const result = movePlayhead(call.parameters);
        executedCalls.push({
          name: "move_playhead",
          parameters: call.parameters,
          result,
        });
        break;
      }

      case "noop":
        executedCalls.push({ name: "noop", parameters: {}, result: "Sin cambios" });
        break;

      default:
        executedCalls.push({
          name: "noop",
          parameters: {},
          result: `Acción no reconocida: ${call.name}`,
        });
    }
  }

  for (const call of executedCalls) {
    if (call.result) {
      results.push(call.result);
    }
  }

  return {
    summary: results.join("\n"),
    toolCalls: executedCalls,
  };
}

function addMediaToTimeline({
  mediaId,
  mediaName,
  timelineStart,
  trimStart,
  trimEnd,
  trackType,
}: {
  mediaId?: string;
  mediaName?: string;
  timelineStart?: number;
  trimStart?: number;
  trimEnd?: number;
  trackType?: "media" | "audio" | "text";
}): string {
  const { mediaFiles } = useMediaStore.getState();
  const { addElementToTrack, findOrCreateTrack } = useTimelineStore.getState();

  let targetMedia = mediaId
    ? mediaFiles.find((media) => media.id === mediaId)
    : undefined;

  if (!targetMedia && mediaName) {
    const nameLower = mediaName.toLowerCase();
    targetMedia = mediaFiles.find((media) =>
      media.name.toLowerCase().includes(nameLower)
    );
  }

  if (!targetMedia && mediaFiles.length > 0) {
    targetMedia = mediaFiles[0];
  }

  if (!targetMedia) {
    return "❌ No se encontró ningún archivo multimedia.";
  }

  const resolvedTrackType =
    trackType ?? (targetMedia.type === "audio" ? "audio" : "media");
  const trackId = findOrCreateTrack(resolvedTrackType);

  const clampedStartTime = Math.max(0, timelineStart ?? 0);
  const clampedTrimStart = Math.max(0, trimStart ?? 0);
  const clampedTrimEnd = Math.max(0, trimEnd ?? 0);

  addElementToTrack(trackId, {
    type: "media",
    mediaId: targetMedia.id,
    name: targetMedia.name,
    duration: targetMedia.duration ?? 5,
    startTime: clampedStartTime,
    trimStart: clampedTrimStart,
    trimEnd: clampedTrimEnd,
    muted: false,
  });

  return `✅ Añadido "${targetMedia.name}" al timeline en ${clampedStartTime}s`;
}

function trimTimelineElement({
  elementId,
  trackId,
  mediaName,
  trimStart,
  trimEnd,
}: {
  elementId?: string;
  trackId?: string;
  mediaName?: string;
  trimStart?: number;
  trimEnd?: number;
}): string {
  const { tracks, updateElementTrim } = useTimelineStore.getState();
  const { mediaFiles } = useMediaStore.getState();

  let targetTrackId = trackId;
  let targetElementId = elementId;

  if (!targetTrackId || !targetElementId) {
    if (mediaName) {
      const nameLower = mediaName.toLowerCase();
      const media = mediaFiles.find((item) =>
        item.name.toLowerCase().includes(nameLower)
      );

      if (media) {
        for (const track of tracks) {
          const element = track.elements.find(
            (item) => item.type === "media" && item.mediaId === media.id
          );
          if (element) {
            targetTrackId = track.id;
            targetElementId = element.id;
            break;
          }
        }
      }
    }
  }

  if (!targetTrackId || !targetElementId) {
    const firstTrack = tracks.find((track) => track.elements.length > 0);
    if (firstTrack && firstTrack.elements.length > 0) {
      targetTrackId = firstTrack.id;
      targetElementId = firstTrack.elements[0].id;
    }
  }

  if (!targetTrackId || !targetElementId) {
    return "❌ No se encontró ningún elemento para recortar.";
  }

  const track = tracks.find((item) => item.id === targetTrackId);
  const element = track?.elements.find((item) => item.id === targetElementId);

  if (!element) {
    return "❌ Elemento no encontrado.";
  }

  const newTrimStart = trimStart ?? element.trimStart;
  const newTrimEnd = trimEnd ?? element.trimEnd;

  const clampedTrimStart = Math.max(0, newTrimStart);
  const clampedTrimEnd = Math.max(0, newTrimEnd);

  updateElementTrim(
    targetTrackId,
    targetElementId,
    clampedTrimStart,
    clampedTrimEnd
  );

  return `✅ Recortado elemento (inicio: ${clampedTrimStart}s, fin: ${clampedTrimEnd}s)`;
}

function splitTimelineElement({
  elementId,
  trackId,
  mediaName,
  splitTime,
}: {
  elementId?: string;
  trackId?: string;
  mediaName?: string;
  splitTime: number;
  keepSide?: "left" | "right" | "both";
}): string {
  const { tracks, splitSelected, selectElement } = useTimelineStore.getState();
  const { mediaFiles } = useMediaStore.getState();

  let targetTrackId = trackId;
  let targetElementId = elementId;

  if (!targetTrackId || !targetElementId) {
    if (mediaName) {
      const nameLower = mediaName.toLowerCase();
      const media = mediaFiles.find((item) =>
        item.name.toLowerCase().includes(nameLower)
      );

      if (media) {
        for (const track of tracks) {
          const element = track.elements.find(
            (item) => item.type === "media" && item.mediaId === media.id
          );
          if (element) {
            targetTrackId = track.id;
            targetElementId = element.id;
            break;
          }
        }
      }
    }
  }

  if (!targetTrackId || !targetElementId) {
    const firstTrack = tracks.find((track) => track.elements.length > 0);
    if (firstTrack && firstTrack.elements.length > 0) {
      targetTrackId = firstTrack.id;
      targetElementId = firstTrack.elements[0].id;
    }
  }

  if (!targetTrackId || !targetElementId) {
    return "❌ No se encontró ningún elemento para dividir.";
  }

  selectElement(targetTrackId, targetElementId);
  splitSelected(splitTime, targetTrackId, targetElementId);

  return `✅ Elemento dividido en ${splitTime}s`;
}

function deleteTimelineElement({
  elementId,
  trackId,
  mediaName,
}: {
  elementId?: string;
  trackId?: string;
  mediaName?: string;
  ripple?: boolean;
}): string {
  const { tracks, deleteSelected, setSelectedElements } =
    useTimelineStore.getState();
  const { mediaFiles } = useMediaStore.getState();

  let targetTrackId = trackId;
  let targetElementId = elementId;

  if (!targetTrackId || !targetElementId) {
    if (mediaName) {
      const nameLower = mediaName.toLowerCase();
      const media = mediaFiles.find((item) =>
        item.name.toLowerCase().includes(nameLower)
      );

      if (media) {
        for (const track of tracks) {
          const element = track.elements.find(
            (item) => item.type === "media" && item.mediaId === media.id
          );
          if (element) {
            targetTrackId = track.id;
            targetElementId = element.id;
            break;
          }
        }
      }
    }
  }

  if (!targetTrackId || !targetElementId) {
    const firstTrack = tracks.find((track) => track.elements.length > 0);
    if (firstTrack && firstTrack.elements.length > 0) {
      targetTrackId = firstTrack.id;
      targetElementId = firstTrack.elements[0].id;
    }
  }

  if (!targetTrackId || !targetElementId) {
    return "❌ No se encontró ningún elemento para eliminar.";
  }

  setSelectedElements([{ trackId: targetTrackId, elementId: targetElementId }]);
  deleteSelected();

  return "✅ Elemento eliminado del timeline";
}

function movePlayhead({ time }: { time: number }): string {
  const { seek } = usePlaybackStore.getState();
  seek(time);
  return `✅ Línea de tiempo movida a ${time}s`;
}
