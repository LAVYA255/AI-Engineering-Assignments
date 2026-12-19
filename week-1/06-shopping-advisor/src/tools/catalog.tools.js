import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchProduct, filterProducts, checkStock } from "../services/catalog.js";
import { products } from "../data/products.data.js";

export function createCatalogTools({ logger = console, data = products } = {}) {
  const searchProductTool = tool(
    async ({ productName }) => {
      logger.log(`[tool] search_product productName="${productName}"`);
      return JSON.stringify(searchProduct(data, productName));
    },
    {
      name: "search_product",
      description:
        "Look up one product in the store catalogue by name. Returns store price, stock, RAM and category, or a not-found result.",
      schema: z.object({
        productName: z.string().describe("Product name as the customer said it, for example MacBook Air."),
      }),
    },
  );

  const filterProductsTool = tool(
    async ({ category, maxPrice, minRamGB }) => {
      logger.log(
        `[tool] filter_products category="${category}" maxPrice=${maxPrice ?? "none"} minRamGB=${minRamGB ?? "none"}`,
      );
      return JSON.stringify(filterProducts(data, { category, maxPrice, minRamGB }));
    },
    {
      name: "filter_products",
      description:
        "List store products in a category within an inclusive maximum price and an optional minimum RAM in GB. Returns every match with its stock so out-of-stock items can be disclosed.",
      schema: z.object({
        category: z.string().describe("Category such as laptop or accessories."),
        maxPrice: z.number().nonnegative().optional().describe("Inclusive maximum price in INR."),
        minRamGB: z.number().positive().optional().describe("Minimum RAM in GB, for example 16."),
      }),
    },
  );

  const checkStockTool = tool(
    async ({ productName }) => {
      logger.log(`[tool] check_stock productName="${productName}"`);
      return JSON.stringify(checkStock(data, productName));
    },
    {
      name: "check_stock",
      description: "Check whether a named product is in stock and how many units the store has.",
      schema: z.object({
        productName: z.string().describe("Product name to check availability for."),
      }),
    },
  );

  return { searchProduct: searchProductTool, filterProducts: filterProductsTool, checkStock: checkStockTool };
}
