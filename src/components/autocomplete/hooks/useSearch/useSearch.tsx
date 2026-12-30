import { useState, useEffect } from "react";
import { useDebounce } from "../../../../hooks/useDebounce";
import {
  UseSearchProps,
  UseSearchReturn,
  AutoCompleteOptionItem,
} from "./types";

export function useSearch({
  onSearch,
  maxSuggestions,
  debounceTime,
  defaultValue = "",
}: UseSearchProps): UseSearchReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [options, setOptions] = useState<AutoCompleteOptionItem[]>([]);
  const [searchQuery, setSearchQuery] = useState(defaultValue);
  const debounced = useDebounce(searchQuery, debounceTime);
  useEffect(() => {
    let current = true;
    setError(false);
    // Hide previous suggestions while a new query is being debounced.
    setOptions([]);
    if (debounced !== searchQuery) {
      setLoading(true);
      return;
    }
    setLoading(true);
    Promise.resolve()
      .then(() => onSearch(debounced))
      .then((results) => {
        if (current) setOptions(results.slice(0, maxSuggestions));
      })
      .catch(() => {
        if (current) setError(true);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [debounced, searchQuery, maxSuggestions, onSearch]);
  return {
    loading,
    error,
    options,
    searchQuery,
    setSearchQuery,
    handleInputChange: (event) => setSearchQuery(event.target.value),
  };
}
