# Autocomplete Component

This is a simple autocomplete component built using React and Typescript. It allows the user to enter a search term and suggests matches based on data provided through a mock data.

## Browser AI search

The demo now has a multilingual semantic-search mode alongside the original
people example and name-based filtering. Enable **AI search**, then describe
what you need in English or Turkish. All suggestions come from a fixed catalog
of tools, ranked by embedding similarity.

- `kişisel verileri maskele` → Presidio
- `run a language model in my browser` → WebLLM
- `compress prompts` → LLMLingua
- `arayüz tasarımını iyileştir` → Impeccable

These four queries were checked in Chromium with the actual model. They are
examples, not a benchmark or a guarantee for other data.

### Running locally

```sh
npm ci
npm start
```

The existing React 18 / Create React App setup and `onSearch` interface are
retained. The demo supplies an asynchronous search callback backed by a Web
Worker. Optional `description` on an option lets the dropdown show context.
Optional `defaultValue` sets the initial query when the component mounts.

### Model and network behavior

- Transformers.js **3.8.1** is loaded in the worker from jsDelivr only after
  the user enables AI. No inference API or API key is used.
- Model: `Xenova/paraphrase-multilingual-MiniLM-L12-v2`, revision
  `2c4055b12046f11709e9df2c122e59ffbdc2f900`, quantized `q8` ONNX weights.
- Initial loading downloads roughly **118 MB of model weights**, plus tokenizer
  and ONNX runtime files. The browser can cache those assets. First indexing
  also takes time. Network access is needed for the first load.
- Model assets are fetched from Hugging Face (including its asset CDN) and
  jsDelivr. Search text is processed in a local WASM worker.
- The model compares descriptions and returns a ranking. It does not generate
  new options. The demo shows five nearest options even for an unrelated query,
  so a suggestion is not a confidence or relevance guarantee.
- The engine uses single-threaded WASM so it works without WebGPU or
  cross-origin isolation. Worker or download failures are displayed, with a
  retry action for initialization and text search available throughout.
- Hosts using Content Security Policy need to allow the same-origin worker,
  the jsDelivr module/runtime and Hugging Face asset downloads.

The original people dataset remains available in its own demo tab. Requests
are debounced and stale results are ignored. Brackets and other regex characters
are handled literally. Arrow keys, Enter, Escape and clearing are supported.

## Installation

To use this component in your own project, follow these steps:

- Clone this repository to your local machine.
- Navigate to the root directory of the project in your terminal.
- Run npm install to install all dependencies. (react, react-dom and react-script)
- Run npm start and navigate to localhost:3000

## Component Features

The Autocomplete component has the following features:

- Real-time suggestions as the user types
- Keyboard navigation using arrow keys
- Selection of items using keyboard or mouse click
- Debouncing to limit API requests
- Optional maximum number of suggestions to display

## Usage

- onSearch: A function that is called every time the user types in the input field. It receives a string parameter representing the current value of the input field and should return a Promise that resolves to an array of AutoCompleteOptionItem objects. These objects represent the suggestions to be displayed in the dropdown list.

- onSelect: A function that is called when the user selects an item from the dropdown list. It receives an AutoCompleteOptionItem object representing the selected item.

- placeholder: A string representing the placeholder text to be displayed in the input field.

- debounceTime: A number representing the debounce time in milliseconds for the onSearch function. This means that the onSearch function will be called only after this amount of time has passed since the user's last keystroke.

- maxSuggestions: A number representing the maximum number of suggestions to be displayed in the dropdown list.

To use the autocomplete component in your project, simply import the `Autocomplete` component from `src/components/autocomplete` and use it in your own React component. Here's an example:

```
import { useState } from "react";
import Autocomplete, { AutoCompleteOptionItem } from "./components/autocomplete";
import db from "./db/db.json";

function App() {
  const [selectedItem, setSelectedItem] = useState<AutoCompleteOptionItem | null>();

  const _onSearch = (value: string): Promise<AutoCompleteOptionItem[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const filterResults = db.filter((result) =>
          result.name.toLowerCase().includes(value.toLowerCase())
        );
        resolve(filterResults);
      }, 1000);
    });
  };

  const _onSelect = (item: AutoCompleteOptionItem | null) => {
    setSelectedItem(item);
  };

  return (
    <div>
      <Autocomplete
        onSearch={_onSearch}
        onSelect={_onSelect}
        placeholder="Search for a users..."
        debounceTime={300}
        maxSuggestions={10}
      />
    </div>
  );
}
```
