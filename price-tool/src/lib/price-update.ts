import "server-only";
import { adminGraphql } from "./shopify";

const BULK_UPDATE_MUTATION = /* GraphQL */ `
  mutation UpdateVariantPrices($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkUpdate(productId: $productId, variants: $variants) {
      productVariants {
        id
        price
      }
      userErrors {
        field
        message
      }
    }
  }
`;

type BulkUpdateResponse = {
  productVariantsBulkUpdate: {
    productVariants: { id: string; price: string }[] | null;
    userErrors: { field: string[] | null; message: string }[];
  };
};

// Uppdaterar priset på flera varianter av samma produkt i ett enda anrop.
// Returnerar Shopifys userErrors (tom lista = allt gick bra).
// Nätverks- och GraphQL-fel kastas av adminGraphql.
export async function updateVariantPrices(
  productId: string,
  variants: { id: string; price: number }[],
): Promise<string[]> {
  const data = await adminGraphql<BulkUpdateResponse>(BULK_UPDATE_MUTATION, {
    productId,
    // Shopify tar emot pris som text, t.ex. "219.00".
    variants: variants.map((v) => ({ id: v.id, price: v.price.toFixed(2) })),
  });
  return data.productVariantsBulkUpdate.userErrors.map((e) => e.message);
}
