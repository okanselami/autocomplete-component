# Browser AI Autocomplete

A React and TypeScript autocomplete demo that searches **10,000 real products**
by name or meaning. AI inference runs locally in a Web Worker using
Transformers.js and ONNX Runtime Web.

[Try the live demo](https://autocomplete-component-delta.vercel.app)

## Try it

1. Wait for the product catalog to load.
2. Select **Enable AI search** and wait for **Model ready in your browser**.
3. Describe what you need. Try `small wooden desk`, `ergonomic office chair`,
   or `cotton throw blanket`.
4. Switch between **Text** and **AI meaning** to compare results for the same query.

The initial model download is approximately **118 MB**, plus tokenizer and
runtime files. The browser can cache these assets. Text search works while AI
is disabled. Suggestions include product photos, descriptions and source links.

## Run locally

Requires **Node.js 22** and npm.

```sh
git clone https://github.com/okanselami/autocomplete-component.git
cd autocomplete-component
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). Build with `npm run build`.

## How search works

- **Text** filters product titles by the entered text.
- **AI meaning** encodes the query locally and compares it with a precomputed
  index. Ranking combines 65% embedding cosine similarity with 35% title word
  coverage, excluding common stopwords.
- The worker retains the best 20 candidates, and the component displays five.
  Rankings are approximate and may not satisfy every requested attribute.
- The component supports debouncing, mouse and keyboard selection, Escape,
  clearing, accessible option IDs, stale-response protection and error recovery.

The model is `Xenova/paraphrase-multilingual-MiniLM-L12-v2`, revision
`2c4055b12046f11709e9df2c122e59ffbdc2f900`, using q8 ONNX weights, mean pooling,
L2 normalization and a 128-token maximum. Transformers.js is pinned to 3.8.1.
The runtime uses single-threaded WASM and works without WebGPU.

Model assets download from Hugging Face and jsDelivr after AI is enabled.
Queries are processed on the device. Product images load on demand from
Amazon's image CDN. No inference API key is required.

## Product data

The catalog is a deterministic subset of
[Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html),
with 10,000 English listings sampled across 400 source product types.
Descriptions are shortened to 700 characters. Source categories can be noisy,
and historical listings do not establish current prices or availability.

| Asset                            | Purpose                                                 | Size     |
| -------------------------------- | ------------------------------------------------------- | -------- |
| `public/data/abo/products.json`  | Product names, descriptions, image links and source IDs | ~6.8 MB  |
| `public/data/abo/embeddings.f32` | 10,000 normalized 384-dimensional vectors               | 15.36 MB |
| `public/data/abo/manifest.json`  | Model settings, file sizes and SHA-256 checksums        | ~11 KB   |

Catalog and index checksums are verified before AI search starts.
Attribution, modifications and the **CC BY 4.0** license are included in
[NOTICE.md](public/data/abo/NOTICE.md) and
[LICENSE-CC-BY-4.0.txt](public/data/abo/LICENSE-CC-BY-4.0.txt).

To regenerate the catalog and vectors, create an isolated Python 3.13 environment
with `numpy==2.3.4`, `onnxruntime==1.23.2` and `tokenizers==0.22.1`, then run:

```sh
python scripts/build-product-catalog.py
```

The script caches source metadata and model files in `~/.cache/autocomplete-abo`.

## Reuse the component

Import `Autocomplete` from `src/components/autocomplete`. Supply an `onSearch`
callback returning `Promise<AutoCompleteOptionItem[]>` and an optional `onSelect`
callback. Options require `id` and `name`; optional `description`, `image` and
`category` fields enrich the dropdown.

| Prop             | Purpose                                              | Default      |
| ---------------- | ---------------------------------------------------- | ------------ |
| `onSearch`       | Asynchronous suggestion provider                     | Required     |
| `onSelect`       | Receives the selected option, or `null` when cleared | Optional     |
| `placeholder`    | Input prompt and accessible label                    | `Search...`  |
| `debounceTime`   | Delay before querying, in milliseconds               | `300`        |
| `maxSuggestions` | Maximum visible suggestions                          | `10`         |
| `defaultValue`   | Initial input value on mount                         | Empty string |

See [the product demo](src/pages/demonstration/Demonstration.tsx) for the
integration and [browserSearch.ts](src/semantic/browserSearch.ts) for the
worker client.
