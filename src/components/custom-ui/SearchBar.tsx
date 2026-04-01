"use client";

import { useState, useCallback, useEffect } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SearchBarProps {
  onSearch: (query: string) => void;
  /** Called on every keystroke (debounced by parent) */
  onQueryChange?: (query: string) => void;
  /** Where the current results came from */
  searchSource?: "local" | "server" | "ai" | "idle";
  /** Whether search is in progress */
  isSearching?: boolean;
  placeholder?: string;
  className?: string;
  /** Initial value for the search bar */
  initialValue?: string;
}

const SOURCE_LABELS: Record<string, { label: string; color: string }> = {
  local: {
    label: "⚡ Instant Match",
    color: "bg-emerald-100 text-emerald-700",
  },
  server: { label: "🌐 Web Results", color: "bg-blue-100 text-blue-700" },
  ai: { label: "🤖 AI Created", color: "bg-purple-100 text-purple-700" },
};

export default function SearchBar({
  onSearch,
  onQueryChange,
  searchSource = "idle",
  isSearching = false,
  placeholder = "Search recipes...",
  className = "",
  initialValue = "",
}: SearchBarProps) {
  const [query, setQuery] = useState(initialValue);

  // Sync with external initialValue changes
  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setQuery(val);
      onQueryChange?.(val);
    },
    [onQueryChange],
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const handleClear = () => {
    setQuery("");
    onQueryChange?.("");
  };

  const sourceInfo = SOURCE_LABELS[searchSource];

  return (
    <form
      onSubmit={handleSearch}
      className={`relative flex items-center gap-2 ${className}`}
    >
      <div className="relative flex-1">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          value={query}
          onChange={handleChange}
          placeholder={placeholder}
          className="pl-12 pr-10 py-6 text-base rounded-2xl border-2 border-orange-100 focus-visible:ring-primary bg-white shadow-sm"
        />

        {/* Clear button */}
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Source badge — shows where results came from */}
      {sourceInfo && searchSource !== "idle" && (
        <Badge
          className={`${sourceInfo.color} border-0 text-xs font-bold px-3 py-1.5 rounded-xl whitespace-nowrap animate-in fade-in duration-300`}
        >
          {sourceInfo.label}
        </Badge>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={isSearching}
        className="rounded-2xl px-6 py-6 font-bold shadow-md hover:shadow-lg transition-all"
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
    </form>
  );
}
