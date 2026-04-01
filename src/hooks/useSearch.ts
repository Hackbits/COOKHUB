"use client";

/**
 * COOKHUB — Unified Cascading Search Hook
 *
 * Implements the 3-layer search strategy:
 *   Layer 1: Fuse.js (instant, client-side, handles typos)
 *   Layer 2: Spoonacular via /api/recipes/search (external web recipes)
 *   Layer 3: Gemini AI via /api/ai/search (generates a recipe from scratch)
 */

import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import Fuse from "fuse.js";
import type { Recipe } from "@/lib/types";

export type SearchSource = "local" | "server" | "ai" | "idle";

interface UseSearchOptions {
  /** Local recipes to build the Fuse.js index from */
  localRecipes: Recipe[];
  /** Minimum Fuse.js results before triggering server search (default: 3) */
  minLocalResults?: number;
  /** Debounce delay for instant search (ms, default: 300) */
  debounceMs?: number;
}

interface UseSearchReturn {
  /** Current search query */
  query: string;
  /** Update search query (triggers debounced instant search) */
  setQuery: (q: string) => void;
  /** Trigger a full cascading search (all layers) */
  search: (q?: string) => Promise<void>;
  /** Matched recipes */
  results: Recipe[];
  /** Where results came from */
  source: SearchSource;
  /** True while a server or AI search is loading */
  isLoading: boolean;
  /** Error message if any */
  error: string | null;
  /** Clear search state */
  clear: () => void;
}

export function useSearch({
  localRecipes,
  debounceMs = 300,
}: UseSearchOptions): UseSearchReturn {
  const [query, setQueryState] = useState("");
  const [results, setResults] = useState<Recipe[]>([]);
  const [source, setSource] = useState<SearchSource>("idle");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Build the Fuse.js index (memoized — only re-created when recipes change)
  const fuse = useMemo(() => {
    return new Fuse(localRecipes, {
      keys: [
        { name: "title", weight: 0.4 },
        { name: "tags", weight: 0.2 },
        { name: "cuisine", weight: 0.15 },
        { name: "category", weight: 0.1 },
        { name: "description", weight: 0.1 },
        { name: "ingredients.name", weight: 0.05 },
      ],
      threshold: 0.4,
      includeScore: true,
      minMatchCharLength: 2,
      shouldSort: true,
    });
  }, [localRecipes]);

  // --- Layer 1: Fuse.js instant search ---
  const fuseSearch = useCallback(
    (q: string): Recipe[] => {
      if (!q || q.trim().length < 2) return [];
      return fuse.search(q.trim()).map((r) => r.item);
    },
    [fuse],
  );

  // --- Layer 2: Server search (Firestore + Spoonacular) ---
  const serverSearch = useCallback(async (q: string): Promise<Recipe[]> => {
    const params = new URLSearchParams({ q, source: "all" });
    const res = await fetch(`/api/recipes/search?${params}`);
    if (!res.ok) throw new Error("Server search failed");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  }, []);

  // --- Layer 3: Gemini AI deep search ---
  const aiSearch = useCallback(async (q: string): Promise<Recipe | null> => {
    const res = await fetch("/api/ai/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: q }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.recipe || null;
  }, []);

  // --- Full cascading search (triggered by Enter or Search button) ---
  const search = useCallback(
    async (q?: string) => {
      const searchQuery = (q ?? query).trim();
      if (!searchQuery) return;

      setError(null);
      setIsLoading(true);

      // Get instant local results first (show immediately)
      const fuseResults = fuseSearch(searchQuery);
      if (fuseResults.length > 0) {
        setResults(fuseResults);
        setSource("local");
      } else {
        // Clear stale results immediately to show loading skeleton
        setResults([]);
        setSource("idle");
      }

      try {
        // Always hit the server for comprehensive results
        const serverResults = await serverSearch(searchQuery);

        // Merge Fuse + server results (deduplicate by id)
        const seenIds = new Set(fuseResults.map((r) => r.id));
        const merged = [
          ...fuseResults,
          ...serverResults.filter((r) => !seenIds.has(r.id)),
        ];

        if (merged.length > 0) {
          setResults(merged);
          setSource(merged.length > fuseResults.length ? "server" : "local");
          setIsLoading(false);
          return;
        }

        // Layer 3: No results from local or server — ask AI
        const aiRecipe = await aiSearch(searchQuery);
        if (aiRecipe) {
          setResults([aiRecipe]);
          setSource("ai");
        } else {
          setResults([]);
          setSource("idle");
        }
      } catch (err) {
        console.error("Search error:", err);
        setError("Something went wrong. Please try again.");
        if (fuseResults.length > 0) {
          setResults(fuseResults);
          setSource("local");
        }
      } finally {
        setIsLoading(false);
      }
    },
    [query, fuseSearch, serverSearch, aiSearch],
  );

  // --- Debounced instant search on query change ---
  const setQuery = useCallback(
    (q: string) => {
      setQueryState(q);

      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (!q.trim()) {
        setResults([]);
        setSource("idle");
        return;
      }

      debounceRef.current = setTimeout(() => {
        // Only do Fuse.js for instant results while typing
        const instant = fuseSearch(q);
        if (instant.length > 0) {
          setResults(instant);
          setSource("local");
        } else {
          setResults([]);
          setSource("idle");
        }
      }, debounceMs);
    },
    [fuseSearch, debounceMs],
  );

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const clear = useCallback(() => {
    setQueryState("");
    setResults([]);
    setSource("idle");
    setError(null);
    setIsLoading(false);
  }, []);

  return { query, setQuery, search, results, source, isLoading, error, clear };
}
