import React, { useState, useEffect, useRef, useCallback, useId } from "react";
import AutocompleteOption from "./AutoCompleteOption";
import { useOutsideClick } from "../../hooks/useOutsideClick";
import { useSearch } from "./hooks/useSearch/useSearch";
import { AutocompleteProps, AutoCompleteOptionItem } from "./types";
import styles from "./Autocomplete.module.css";

const Autocomplete = React.memo(
  ({
    onSelect,
    onSearch,
    placeholder = "Search...",
    debounceTime = 300,
    maxSuggestions = 10,
    defaultValue = "",
  }: AutocompleteProps): JSX.Element => {
    const wrapper = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const id = useId();
    const [selectedItem, setSelectedItem] =
      useState<AutoCompleteOptionItem | null>(null);
    const [active, setActive] = useState(0);
    const [open, setOpen] = useState(Boolean(defaultValue));
    const { error, options, loading, searchQuery, setSearchQuery } = useSearch({
      onSearch,
      maxSuggestions,
      debounceTime,
      defaultValue,
    });
    useOutsideClick(wrapper, () => setOpen(false));
    useEffect(() => {
      if (defaultValue) input.current?.focus();
    }, [defaultValue]);
    useEffect(() => {
      setActive(0);
    }, [options]);
    useEffect(() => {
      if (open)
        document
          .getElementById(`${id}-option-${active}`)
          ?.scrollIntoView({ block: "nearest" });
    }, [active, id, open]);
    const select = useCallback(
      (item: AutoCompleteOptionItem) => {
        setSelectedItem(item);
        setSearchQuery(item.name);
        setOpen(false);
        onSelect?.(item);
      },
      [onSelect, setSearchQuery],
    );
    function clear() {
      setSelectedItem(null);
      setSearchQuery("");
      onSelect?.(null);
      input.current?.focus();
    }
    function keyDown(event: React.KeyboardEvent<HTMLInputElement>) {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key === "Tab") {
        setOpen(false);
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
      if (event.key === "Enter") {
        if (open && options[active] && !loading) {
          event.preventDefault();
          select(options[active]);
        }
        return;
      }
      event.preventDefault();
      setOpen(true);
      if (!options.length) return;
      setActive((value) =>
        !open
          ? 0
          : (value + (event.key === "ArrowDown" ? 1 : -1) + options.length) %
            options.length,
      );
    }
    return (
      <div className={styles.autocomplete} ref={wrapper}>
        <div className={styles.autocomplete__field}>
          <span className={styles.autocomplete__search} aria-hidden="true">
            ⌕
          </span>
          <input
            ref={input}
            id={id}
            className={styles.autocomplete__input}
            type="text"
            autoComplete="off"
            value={searchQuery}
            placeholder={placeholder}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setOpen(true);
              if (selectedItem) {
                setSelectedItem(null);
                onSelect?.(null);
              }
            }}
            onKeyDown={keyDown}
            onFocus={() => setOpen(true)}
            role="combobox"
            aria-label={placeholder}
            aria-autocomplete="list"
            aria-controls={`${id}-suggestions`}
            aria-expanded={open}
            aria-activedescendant={
              open && !loading && options[active]
                ? `${id}-option-${active}`
                : undefined
            }
            aria-describedby={open ? `${id}-status` : undefined}
            aria-busy={loading}
          />
          {searchQuery && (
            <button
              type="button"
              className={styles.autocomplete__clear}
              onClick={clear}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
        {open && (
          <div className={styles.autocomplete__dropdown}>
            <div
              id={`${id}-status`}
              className={styles.autocomplete__status}
              role="status"
            >
              {loading
                ? "Searching…"
                : error
                  ? "Search unavailable. Try again or switch search mode."
                  : `${options.length} suggestions`}
            </div>
            <ul
              id={`${id}-suggestions`}
              className={styles.autocomplete__suggestions}
              role="listbox"
              aria-label="Suggestions"
            >
              {!loading &&
                !error &&
                options.map((item, index) => (
                  <AutocompleteOption
                    key={item.id}
                    id={`${id}-option-${index}`}
                    item={item}
                    isActive={index === active}
                    isSelected={selectedItem?.id === item.id}
                    onSelect={select}
                    searchValue={searchQuery}
                  />
                ))}
            </ul>
            {!loading && !error && !options.length && (
              <p className={styles.autocomplete__empty}>
                No matches. Try a different phrase.
              </p>
            )}
          </div>
        )}
      </div>
    );
  },
);
export default Autocomplete;
