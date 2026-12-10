"use client";

import { useSyncExternalStore } from "react";
import { defaultChatModel, isChatModel, type ChatModelId } from "./models";

const KEY = "chat:model";
const EVENT = "chat:modelchange";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(): ChatModelId {
  try {
    const saved = localStorage.getItem(KEY);
    return isChatModel(saved) ? saved : defaultChatModel;
  } catch {
    return defaultChatModel;
  }
}

/** The selected model, remembered across visits (hydration-safe). */
export function useChatModel(): [ChatModelId, (id: ChatModelId) => void] {
  const model = useSyncExternalStore(subscribe, read, () => defaultChatModel);
  const set = (id: ChatModelId) => {
    try {
      localStorage.setItem(KEY, id);
    } catch {
      // Storage disabled: the choice just won't persist.
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [model, set];
}
