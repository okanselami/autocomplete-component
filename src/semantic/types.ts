import { AutoCompleteOptionItem } from "../components/autocomplete";

export interface SearchDocument extends AutoCompleteOptionItem {
  description: string;
  url: string;
}
