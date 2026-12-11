import "server-only";
import { adminGraphql } from "./shopify";

export type Variant = {
  id: string;
  title: string;
  price: string;
  compareAtPrice: string | null;
};

export type Product = {
  id: string;
  title: string;
  productType: string;
  imageUrl: string | null;
  imageAlt: string;
  collections: string[];
  variants: Variant[];
};

const PRODUCTS_QUERY = /* GraphQL */ `
  query Products($cursor: String) {
    shop {
      currencyCode
    }
    products(first: 50, after: $cursor, sortKey: TITLE) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        title
        productType
        featuredMedia {
          preview {
            image {
              url(transform: { maxWidth: 120, maxHeight: 120 })
              altText
            }
          }
        }
        collections(first: 20) {
          nodes {
            title
          }
        }
        variants(first: 100) {
          nodes {
            id
            title
            price
            compareAtPrice
          }
        }
      }
    }
  }
`;

type ProductsResponse = {
  shop: { currencyCode: string };
  products: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: {
      id: string;
      title: string;
      productType: string;
      featuredMedia: {
        preview: { image: { url: string; altText: string | null } | null } | null;
      } | null;
      collections: { nodes: { title: string }[] };
      variants: { nodes: Variant[] };
    }[];
  };
};

// Hämtar alla produkter, 50 åt gången, tills det inte finns fler sidor.
export async function getAllProducts(): Promise<{ currencyCode: string; products: Product[] }> {
  const products: Product[] = [];
  let currencyCode = "SEK";
  let cursor: string | null = null;

  do {
    const data: ProductsResponse = await adminGraphql<ProductsResponse>(PRODUCTS_QUERY, { cursor });
    currencyCode = data.shop.currencyCode;

    for (const p of data.products.nodes) {
      const image = p.featuredMedia?.preview?.image ?? null;
      products.push({
        id: p.id,
        title: p.title,
        productType: p.productType,
        imageUrl: image?.url ?? null,
        imageAlt: image?.altText || p.title,
        collections: p.collections.nodes.map((c) => c.title),
        variants: p.variants.nodes,
      });
    }

    cursor = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
  } while (cursor);

  return { currencyCode, products };
}
