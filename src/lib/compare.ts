import { useEffect, useState } from "react";

const KEY = "ab_compare_v1";
const EV = "ab:compare-change";
export const MAX_COMPARE = 3;

export function getCompareIds(): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((n) => typeof n === "number").slice(0, MAX_COMPARE);
  } catch {
    return [];
  }
}

function write(ids: number[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX_COMPARE)));
  } catch {
    /* stockage indisponible */
  }
  window.dispatchEvent(new Event(EV));
}

/** Returns true when the vehicle was added, false when removed or when the list is full. */
export function toggleCompare(id: number): boolean {
  const ids = getCompareIds();
  if (ids.includes(id)) {
    write(ids.filter((x) => x !== id));
    return false;
  }
  if (ids.length >= MAX_COMPARE) return false;
  write([...ids, id]);
  return true;
}

export function removeCompare(id: number) {
  write(getCompareIds().filter((x) => x !== id));
}

export function clearCompare() {
  write([]);
}

export function useCompare() {
  const [ids, setIds] = useState<number[]>(getCompareIds);

  useEffect(() => {
    const sync = () => setIds(getCompareIds());
    window.addEventListener(EV, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EV, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    ids,
    full: ids.length >= MAX_COMPARE,
    has: (id: number) => ids.includes(id),
    toggle: (id: number) => {
      toggleCompare(id);
      setIds(getCompareIds());
    },
    remove: (id: number) => {
      removeCompare(id);
      setIds(getCompareIds());
    },
    clear: () => {
      clearCompare();
      setIds([]);
    },
  };
}
