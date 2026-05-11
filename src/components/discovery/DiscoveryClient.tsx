"use client";

import { useState, useMemo } from "react";
import RecipeGrid from "@/components/recipes/RecipeGrid";
import type { Recipe } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Search, X, SearchX, Globe, Sparkles, Save } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useSearch } from "@/hooks/useSearch";

const cuisines = [
  "All",
  "Japanese",
  "Mediterranean",
  "Italian",
  "Thai",
  "Mexican",
  "Korean",
  "American",
];
const difficulties = ["All", "Easy", "Medium", "Hard"];

interface DiscoveryClientProps {
  initialRecipes: Recipe[];
  initialQuery?: string;
  initialFilter?: string;
}

export default function DiscoveryClient({
  initialRecipes,
  initialQuery = "",
  initialFilter = "",
}: DiscoveryClientProps) {
  const [selectedCuisine, setSelectedCuisine] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [sortBy, setSortBy] = useState<"rating" | "time" | "reviews">("rating");
  const [savingId, setSavingId] = useState<string | null>(null);

  // Deduplicate initialRecipes by title (case-insensitive).
  // Firestore duplicates each get a unique auto-ID, so deduping by ID alone
  // won't catch them — we must key on the canonical title instead.
  const uniqueInitialRecipes = useMemo(() => {
    const seen = new Map<string, Recipe>();
    for (const r of initialRecipes) {
      const key = r.title.trim().toLowerCase();
      if (!seen.has(key)) seen.set(key, r);
    }
    return Array.from(seen.values());
  }, [initialRecipes]);

  // **Fuse.js + Cascading Search Hook**
  const {
    query: searchQuery,
    setQuery: setSearchQuery,
    search,
    results: searchResults,
    source: searchSource,
    isLoading: isSearching,
    error: searchError,
    clear: clearSearch,
  } = useSearch({
    localRecipes: uniqueInitialRecipes,
    minLocalResults: 3,
    debounceMs: 300,
  });

  // Set the initial query if provided via URL params
  useState(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
      // Trigger a full cascading search for URL queries
      search(initialQuery);
    }
  });

  // Apply cuisine/difficulty/sort filters on top of search results
  const filteredRecipes = useMemo(() => {
    // If searching, use search results; otherwise use all recipes
    let results =
      searchQuery && searchResults.length > 0
        ? [...searchResults]
        : searchQuery
          ? [] // If searching but no results, show empty
          : [...uniqueInitialRecipes];

    // Deduplicate by title (safety net — Firestore duplicates have unique IDs)
    const seenTitles = new Map<string, Recipe>();
    for (const r of results) {
      const key = r.title.trim().toLowerCase();
      if (!seenTitles.has(key)) seenTitles.set(key, r);
    }
    results = Array.from(seenTitles.values());

    // Apply preset filter (from URL)
    if (initialFilter && !searchQuery) {
      switch (initialFilter) {
        case "quick":
          results = results.filter((r) => parseInt(r.time) <= 30);
          break;
        case "healthy":
          results = results.filter((r) =>
            r.tags.some((t) =>
              ["Healthy", "Vegan", "Gluten-Free", "Low Carb"].includes(t),
            ),
          );
          break;
        case "vegetarian":
          results = results.filter((r) =>
            r.tags.some((t) => ["Vegetarian", "Vegan"].includes(t)),
          );
          break;
        case "spicy":
          results = results.filter((r) => r.tags.some((t) => t === "Spicy"));
          break;
        case "date":
          results = results.filter(
            (r) =>
              r.tags.some((t) => ["Date Night", "Comfort Food"].includes(t)) ||
              r.rating >= 4.8,
          );
          break;
      }
    }

    if (selectedCuisine !== "All") {
      results = results.filter((r) => r.cuisine === selectedCuisine);
    }

    if (selectedDifficulty !== "All") {
      results = results.filter((r) => r.difficulty === selectedDifficulty);
    }

    results = [...results].sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "reviews") return b.reviews - a.reviews;
      if (sortBy === "time") return parseInt(a.time) - parseInt(b.time);
      return 0;
    });

    return results;
  }, [
    searchQuery,
    searchResults,
    selectedCuisine,
    selectedDifficulty,
    sortBy,
    initialFilter,
    uniqueInitialRecipes,
  ]);

  const clearAllFilters = () => {
    clearSearch();
    setSelectedCuisine("All");
    setSelectedDifficulty("All");
    setSortBy("rating");
  };

  const handleSaveRecipe = async (recipe: Recipe) => {
    setSavingId(recipe.id);
    try {
      const res = await fetch("/api/recipes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipe }),
      });
      if (res.ok) {
        // Could add toast notification here
        alert("Recipe saved to your collection! 🎉");
      }
    } catch (err) {
      console.error("Failed to save recipe:", err);
    } finally {
      setSavingId(null);
    }
  };

  const hasActiveFilters =
    searchQuery || selectedCuisine !== "All" || selectedDifficulty !== "All";

  // Is this an external/AI recipe that can be saved?
  const isExternalRecipe = (id: string) =>
    id.startsWith("sp-") || id.startsWith("ai-");

  return (
    <div className="min-h-screen">
      <section className="py-12 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="max-w-[1440px] mx-auto px-6">
          <h1 className="text-4xl font-extrabold tracking-tight mb-2">
            🔍 Discover Recipes
          </h1>
          <p className="text-gray-500 text-lg mb-8">
            Explore cuisines from around the world
          </p>

          {/* Search Bar with Source Badge */}
          <div className="relative max-w-2xl group mb-4">
            <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
              <Search className="text-gray-400 group-focus-within:text-primary transition-colors" />
            </div>
            <input
              className="w-full bg-white h-14 pl-14 pr-32 rounded-2xl border-2 border-gray-100 text-base focus:ring-4 focus:ring-primary/10 focus:border-primary shadow-sm placeholder:text-gray-400 outline-none transition-all"
              placeholder="Search recipes, try 'Pazta' for fuzzy matching..."
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && search()}
            />
            <div className="absolute inset-y-0 right-2 flex items-center gap-2">
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={18} />
                </button>
              )}
              <Button
                onClick={() => search()}
                disabled={isSearching}
                className="h-10 rounded-xl px-6"
              >
                {isSearching ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Searching...
                  </span>
                ) : (
                  "Search"
                )}
              </Button>
            </div>
          </div>

          {/* Search Source Indicator */}
          {searchSource !== "idle" && searchQuery && (
            <div className="flex items-center gap-2 mb-6 animate-in fade-in slide-in-from-top-2 duration-300">
              {searchSource === "local" && (
                <Badge className="bg-emerald-100 text-emerald-700 border-0 text-xs font-bold px-3 py-1.5">
                  ⚡ Instant Match
                </Badge>
              )}
              {searchSource === "server" && (
                <Badge className="bg-blue-100 text-blue-700 border-0 text-xs font-bold px-3 py-1.5">
                  <Globe size={12} className="mr-1" />
                  Web Results
                </Badge>
              )}
              {searchSource === "ai" && (
                <Badge className="bg-purple-100 text-purple-700 border-0 text-xs font-bold px-3 py-1.5">
                  <Sparkles size={12} className="mr-1" />
                  AI Created
                </Badge>
              )}
              <span className="text-xs text-gray-400">
                {searchSource === "local" && "Matched from your saved recipes"}
                {searchSource === "server" && "Found across the web"}
                {searchSource === "ai" && "Recipe crafted by AI just for you"}
              </span>
            </div>
          )}

          {/* Error display */}
          {searchError && (
            <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-xl text-sm font-medium">
              {searchError}
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-6">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">
                Cuisine
              </label>
              <div className="flex flex-wrap gap-2">
                {cuisines.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSelectedCuisine(c)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      selectedCuisine === c
                        ? "bg-primary text-white shadow-lg shadow-primary/20"
                        : "bg-white text-gray-600 border border-gray-200 hover:border-primary hover:text-primary"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">
                Difficulty
              </label>
              <div className="flex flex-wrap gap-2">
                {difficulties.map((d) => (
                  <button
                    key={d}
                    onClick={() => setSelectedDifficulty(d)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      selectedDifficulty === d
                        ? "bg-primary text-white shadow-lg shadow-primary/20"
                        : "bg-white text-gray-600 border border-gray-200 hover:border-primary hover:text-primary"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">
                Sort By
              </label>
              <Select
                value={sortBy}
                onValueChange={(value) =>
                  setSortBy(value as "rating" | "time" | "reviews")
                }
              >
                <SelectTrigger className="w-[180px] rounded-xl h-9 bg-white border border-gray-200 text-xs font-bold text-gray-600 focus:ring-primary/10 hover:border-primary/50 transition-all">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating" className="font-bold text-xs">
                    Highest Rated
                  </SelectItem>
                  <SelectItem value="reviews" className="font-bold text-xs">
                    Most Reviewed
                  </SelectItem>
                  <SelectItem value="time" className="font-bold text-xs">
                    Quickest
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="mt-4 text-sm text-primary font-bold hover:underline flex items-center gap-1"
            >
              <X size={16} />
              Clear all filters
            </button>
          )}
        </div>
      </section>

      <section className="py-8">
        <div className="max-w-[1440px] mx-auto px-6">
          <p className="text-sm text-gray-500 mb-6 font-medium">
            {filteredRecipes.length} recipe
            {filteredRecipes.length !== 1 ? "s" : ""} found
          </p>

          {filteredRecipes.length > 0 ? (
            <>
              <RecipeGrid recipes={filteredRecipes} />

              {/* Save buttons for external/AI recipes */}
              {(searchSource === "server" || searchSource === "ai") && (
                <div className="mt-8 p-6 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl">
                  <div className="flex items-center gap-3 mb-4">
                    <Save size={20} className="text-primary" />
                    <h3 className="font-bold text-slate-800">
                      {searchSource === "ai"
                        ? "Love this AI recipe? Save it!"
                        : "Found something delicious? Save it to your collection!"}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {filteredRecipes
                      .filter((r) => isExternalRecipe(r.id))
                      .map((recipe) => (
                        <Button
                          key={recipe.id}
                          variant="outline"
                          size="sm"
                          disabled={savingId === recipe.id}
                          onClick={() => handleSaveRecipe(recipe)}
                          className="rounded-xl border-primary/30 hover:bg-primary hover:text-white transition-all"
                        >
                          {savingId === recipe.id ? (
                            <span className="flex items-center gap-2">
                              <span className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                              Saving...
                            </span>
                          ) : (
                            <>
                              <Save size={14} className="mr-1" />
                              Save &quot;{recipe.title.slice(0, 30)}
                              {recipe.title.length > 30 ? "..." : ""}&quot;
                            </>
                          )}
                        </Button>
                      ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-20">
              <SearchX size={64} className="text-gray-300 mb-4 mx-auto" />
              <h3 className="text-xl font-bold text-gray-400 mb-2">
                No recipes found
              </h3>
              <p className="text-gray-400 mb-6">
                {isSearching
                  ? "Searching across all sources..."
                  : "Try a different search or let our AI create one for you!"}
              </p>
              <div className="flex justify-center gap-3">
                <Button variant="default" onClick={clearAllFilters}>
                  Clear Filters
                </Button>
                {searchQuery && !isSearching && searchSource !== "ai" && (
                  <Button
                    variant="outline"
                    onClick={() => search()}
                    className="border-purple-200 text-purple-600 hover:bg-purple-50"
                  >
                    <Sparkles size={16} className="mr-2" />
                    Ask AI to create a recipe
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
