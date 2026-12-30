import { SearchDocument } from "./catalog";

export interface ProductDocument extends SearchDocument {
  sourceId: string;
  category: string;
  image: string;
}

export interface ProductManifest {
  count: number;
  dimensions: number;
  dtype: string;
  model: string;
  revision: string;
  maxLength: number;
  files: Record<string, { bytes: number; sha256: string }>;
}

const base = `${process.env.PUBLIC_URL}/data/abo`;
export const productIndexUrl = `${base}/embeddings.f32`;

export async function loadProducts() {
  const [manifestResponse, catalogResponse] = await Promise.all([
    fetch(`${base}/manifest.json`),
    fetch(`${base}/products.json`),
  ]);
  if (!manifestResponse.ok || !catalogResponse.ok)
    throw new Error("Catalog could not be downloaded.");
  const manifest: ProductManifest = await manifestResponse.json();
  const bytes = await catalogResponse.arrayBuffer();
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
  )
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("");
  if (hash !== manifest.files["products.json"].sha256)
    throw new Error("Catalog integrity check failed. Refresh and try again.");
  const items: ProductDocument[] = JSON.parse(new TextDecoder().decode(bytes));
  if (items.length !== manifest.count)
    throw new Error("Catalog is incomplete.");
  return { items, manifest };
}
