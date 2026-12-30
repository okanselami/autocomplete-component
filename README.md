# Autocomplete Component

This is a simple autocomplete component built using React and Typescript. It allows the user to enter a search term and suggests matches based on data provided through a mock data.

## Browser AI product search

The demo searches **10,000 real products** sampled from Amazon Berkeley Objects,
plus the original people demo and the small AI tools catalog. Product suggestions
show images, historical catalog descriptions and source product types. English queries run in the browser with multilingual MiniLM.

### Running locally

```sh
npm ci
npm start
```

Select Products, wait for the catalog to load, then enable AI search. Name-based
text search is also available. Try `small wooden desk`, `ergonomic office chair`, or `cotton throw blanket`. Suggestions are nearest neighbors,
not a guarantee that every requested attribute is satisfied.

### Data and index

- Source: [Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html).
- 10,000 English records with images, deduplicated by product ID and sampled
  round-robin across 400 source product types. These types are sometimes noisy.
- `public/data/abo/products.json` contains about 6.8 MB of names, source IDs,
  descriptions (shortened to 700 characters), image links and product links.
- `public/data/abo/embeddings.f32` contains 10,000 normalized 384-dimensional
  float32 little-endian vectors (15.36 MB). The worker loads this file instead
  of embedding 10,000 documents on the user's device.
- `manifest.json` records checksums, row count, model revision, normalization
  and tokenizer settings. Both catalog and index hashes are checked at runtime.
  A mismatched, corrupted or incomplete index is rejected.
- Product data and images are CC BY 4.0. Attribution and modifications are in
  `public/data/abo/NOTICE.md`, and the license is included alongside it.
  Historical listings do not establish current availability or price.
- Images load on demand from Amazon's image CDN. Broken images keep text usable.

### Browser inference

The existing React 18 / Create React App setup and `onSearch` callback remain.
Optional `description`, `image` and `category` fields enrich results; `defaultValue`
sets the query when the component mounts.

Transformers.js 3.8.1 is loaded in a Web Worker from jsDelivr only when AI is
enabled. The model is `Xenova/paraphrase-multilingual-MiniLM-L12-v2` at revision
`2c4055b12046f11709e9df2c122e59ffbdc2f900`, with q8 weights and single-threaded
WASM. First load downloads about 118 MB of model weights plus tokenizer/runtime
files from Hugging Face and jsDelivr. The browser may cache those assets.
The search query is encoded locally, then compared against the precomputed
index in the worker. Ranking blends 65% embedding cosine similarity with 35%
query-word coverage in product titles (common stopwords excluded). This is a
heuristic rather than calibrated relevance. Results are approximate and may not satisfy every requested product attribute. No API key or paid inference endpoint is used.

The index and browser use the same quantized model, masked mean pooling,
L2 normalization and maximum sequence length of 128 tokens. Search retains
only the best 20 candidates before the component applies `maxSuggestions`.
Queries are limited to 512 characters. Loading failures show a retry action;
text search remains available. CSP deployments must permit the same-origin
worker, jsDelivr module/runtime, Hugging Face model assets and Amazon images.

### Rebuilding the dataset

In an isolated Python 3.13 environment install `numpy==2.3.4`,
`onnxruntime==1.23.2` and `tokenizers==0.22.1`, then run:

```sh
python scripts/build-product-catalog.py
```

The script downloads the official metadata archive and pinned model into
`~/.cache/autocomplete-abo`, selects the same subset, and regenerates the catalog,
index and manifest. Raw metadata and model weights are not committed.

Requests are debounced, stale responses are ignored, and failed searches can
recover. Keyboard navigation, Enter, Escape and literal regex characters are
supported. The 12-tool demo remains available as a smaller example.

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
