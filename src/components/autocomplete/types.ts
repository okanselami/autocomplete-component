export interface AutocompleteProps {
  onSelect?: (item: AutoCompleteOptionItem | null) => void;
  onSearch: (searchTerm: string) => Promise<AutoCompleteOptionItem[]>;
  debounceTime?: number;
  maxSuggestions?: number;
  placeholder?: string;
  defaultValue?: string;
}

export interface AutocompleteOptionProps {
  id?: string;
  item: AutoCompleteOptionItem;
  isActive: boolean;
  isSelected: boolean;
  onSelect: (item: AutoCompleteOptionItem) => void;
  searchValue: string;
}

export interface AutoCompleteOptionItem {
  id: number;
  name: string;
  description?: string;
  image?: string;
  category?: string;
}
