import "server-only";
import { adminGraphql } from "./shopify";

export type CollectionSummary = {
  id: string;
  title: string;
  productsCount: number;
};

export type CollectionVariant = { id: string; title: string; price: string };

export type CollectionProduct = {
  id: string;
  title: string;
  variants: CollectionVariant[];
};

// Godkänner bara riktiga kollektions-id:n från Shopify, t.ex. gid://shopify/Collection/123.
// Värdet kommer från URL:en och ska inte skickas vidare okontrollerat.
export function isCollectionId(value: unknown): value is string {
  return typeof value === "string" && /^gid:\/\/shopify\/Collection\/\d+$/.test(value);
}

// Kollektioner som inte ska gå att välja i prisverktyget. "frontpage" är Shopifys
// standardkollektion "Home page" för startsidan, inte en riktig produktkategori.
const HIDDEN_COLLECTION_HANDLES = new Set(["frontpage"]);

const COLLECTIONS_QUERY = /* GraphQL */ `
  query Collections {
    collections(first: 100, sortKey: TITLE) {
      nodes {
        id
        title
        handle
        productsCount {
          count
        }
      }
    }
  }
`;

type CollectionsResponse = {
  collections: {
    nodes: {
      id: string;
      title: string;
      handle: string;
      productsCount: { count: number } | null;
    }[];
  };
};

// Hämtar butikens kollektioner till listan i formuläret (utom de dolda).
export async function getCollections(): Promise<CollectionSummary[]> {
  const data = await adminGraphql<CollectionsResponse>(COLLECTIONS_QUERY);
  return data.collections.nodes
    .filter((c) => !HIDDEN_COLLECTION_HANDLES.has(c.handle))
    .map((c) => ({
      id: c.id,
      title: c.title,
      productsCount: c.productsCount?.count ?? 0,
    }));
}

const COLLECTION_PRODUCTS_QUERY = /* GraphQL */ `
  query CollectionProducts($id: ID!, $cursor: String) {
    shop {
      currencyCode
    }
    collection(id: $id) {
      title
      products(first: 50, after: $cursor, sortKey: TITLE) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          id
          title
          variants(first: 100) {
            nodes {
              id
              title
              price
            }
          }
        }
      }
    }
  }
`;

type CollectionProductsResponse = {
  shop: { currencyCode: string };
  collection: {
    title: string;
    products: {
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      nodes: { id: string; title: string; variants: { nodes: CollectionVariant[] } }[];
    };
  } | null;
};

// Hämtar alla produkter (med varianter och priser) i en kollektion, 50 åt gången.
// Returnerar null om kollektionen inte finns.
export async function getCollectionProducts(collectionId: string): Promise<{
  title: string;
  currencyCode: string;
  products: CollectionProduct[];
} | null> {
  const products: CollectionProduct[] = [];
  let title = "";
  let currencyCode = "SEK";
  let cursor: string | null = null;

  do {
    const data: CollectionProductsResponse = await adminGraphql<CollectionProductsResponse>(
      COLLECTION_PRODUCTS_QUERY,
      { id: collectionId, cursor },
    );
    if (!data.collection) return null;

    title = data.collection.title;
    currencyCode = data.shop.currencyCode;
    for (const p of data.collection.products.nodes) {
      products.push({ id: p.id, title: p.title, variants: p.variants.nodes });
    }

    const { pageInfo } = data.collection.products;
    cursor = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  } while (cursor);

  return { title, currencyCode, products };
}
