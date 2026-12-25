import { useSyncExternalStore } from "react";

const COLUMN_WIDTH = 250;

const subscribe = (callback) => {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
};

const getColumnCount = () =>
  Math.min(7, Math.max(2, Math.floor(document.documentElement.clientWidth / COLUMN_WIDTH)));

export const useColumnCount = () => useSyncExternalStore(subscribe, getColumnCount);
