import { AutocompleteOptionProps } from "./types";
import styles from "./Autocomplete.module.css";

function AutocompleteOption({
  id,
  item,
  isActive,
  isSelected,
  searchValue,
  onSelect,
}: AutocompleteOptionProps): JSX.Element {
  // Treat the query as literal text, including brackets and other regex syntax.
  const index = searchValue
    ? item.name.toLocaleLowerCase().indexOf(searchValue.toLocaleLowerCase())
    : -1;
  return (
    <li
      id={id}
      className={`${styles.autocomplete__suggestion} ${isActive ? styles["autocomplete__suggestion--active"] : ""}`}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onSelect(item)}
      aria-selected={isSelected}
      role="option"
    >
      {item.image && (
        <img
          className={styles.autocomplete__image}
          src={item.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(event) => {
            event.currentTarget.style.visibility = "hidden";
          }}
        />
      )}
      <div className={styles.autocomplete__content}>
        <span className={styles.autocomplete__name}>
          {index < 0 ? (
            item.name
          ) : (
            <>
              {item.name.slice(0, index)}
              <mark>{item.name.slice(index, index + searchValue.length)}</mark>
              {item.name.slice(index + searchValue.length)}
            </>
          )}
        </span>
        {item.category && (
          <span className={styles.autocomplete__category}>{item.category}</span>
        )}
        {item.description && (
          <span className={styles.autocomplete__description}>
            {item.description}
          </span>
        )}
      </div>
    </li>
  );
}
export default AutocompleteOption;
