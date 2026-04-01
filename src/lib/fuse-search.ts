/**
 * COOKHUB — Fuse.js Fuzzy Search Configuration
 *
 * Handles typo-tolerant, instant client-side search across recipes.
 * Example: "Pazta" → matches "Pasta" recipes.
 */

import Fuse, { IFuseOptions } from "fuse.js";
import type { Recipe } from "@/lib/types";

// Fuse.js search options
const FUSE_OPTIONS: IFuseOptions<Recipe> = {
  // Keys to search on (weighted by importance)
  keys: [
    { name: "title", weight: 0.4 },
    { name: "tags", weight: 0.2 },
    { name: "cuisine", weight: 0.15 },
    { name: "category", weight: 0.1 },
    { name: "description", weight: 0.1 },
    { name: "ingredients.name", weight: 0.05 },
  ],
  // Fuzzy matching threshold — 0.0 = exact, 1.0 = match anything
  // 0.4 handles common typos without too many false positives
  threshold: 0.4,
  // Include match score for ranking
  includeScore: true,
  // Min characters before search activates
  minMatchCharLength: 2,
  // Whether to sort by score
  shouldSort: true,
};

/**
 * Create a new Fuse instance from a list of recipes.
 * Call this once when recipes are loaded, then reuse the instance.
 */
export function createRecipeFuse(recipes: Recipe[]): Fuse<Recipe> {
  return new Fuse(recipes, FUSE_OPTIONS);
}

/**
 * Search recipes using a pre-built Fuse instance.
 * Returns matched recipes sorted by relevance.
 */
export function fuseSearch(fuse: Fuse<Recipe>, query: string): Recipe[] {
  if (!query || query.trim().length < 2) return [];

  const results = fuse.search(query.trim());
  return results.map((result) => result.item);
}
