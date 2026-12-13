"use client";
import {
  collection, doc, onSnapshot, query, type DocumentData, type Query, type QueryConstraint,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/client";

export interface Live<T> {
  data: T;
  loading: boolean;
  error: Error | null;
}

/** Live document. Pass null to skip. */
export function useDoc<T extends { id: string }>(path: string | null): Live<T | null> {
  const [state, setState] = useState<Live<T | null>>({ data: null, loading: !!path, error: null });
  useEffect(() => {
    if (!path) {
      setState({ data: null, loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    return onSnapshot(
      doc(db, path),
      (snap) => setState({ data: snap.exists() ? ({ id: snap.id, ...snap.data() } as T) : null, loading: false, error: null }),
      (error) => setState({ data: null, loading: false, error }),
    );
  }, [path]);
  return state;
}

/** Live collection query. `key` must change whenever path or constraints change. Pass null path to skip. */
export function useCollection<T extends { id: string }>(
  path: string | null,
  constraints: QueryConstraint[] = [],
  key = "",
): Live<T[]> {
  const [state, setState] = useState<Live<T[]>>({ data: [], loading: !!path, error: null });
  useEffect(() => {
    if (!path) {
      setState({ data: [], loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    const q: Query<DocumentData> = query(collection(db, path), ...constraints);
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T), loading: false, error: null }),
      (error) => {
        console.error(path, error);
        setState({ data: [], loading: false, error });
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key]);
  return state;
}

export const toMillis = (t: { toMillis(): number } | null | undefined) => (t ? t.toMillis() : 0);

export function formatDay(t: { toMillis(): number } | null | undefined, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  return t ? new Date(t.toMillis()).toLocaleDateString(undefined, opts) : "";
}
