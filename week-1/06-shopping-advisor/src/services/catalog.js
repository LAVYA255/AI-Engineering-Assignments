/**
 * Store facts are decided here, in JavaScript. The model may only report what
 * these functions return.
 */

export function normalizeName(value) {
  return String(value ?? "").toLowerCase().trim().replace(/\s+/g, " ");
}

/** "16GB" -> 16, undefined -> null */
export function parseRamGb(value) {
  if (typeof value !== "string") return null;
  const match = value.match(/(\d+)\s*gb/i);
  return match ? Number(match[1]) : null;
}

export function searchProduct(products, productName) {
  const query = normalizeName(productName);
  if (!query) return { found: false, message: "No product name was provided." };

  const exact = products.find((product) => normalizeName(product.name) === query);
  const product =
    exact ??
    products.find(
      (item) => normalizeName(item.name).includes(query) || query.includes(normalizeName(item.name)),
    );

  if (!product) {
    return { found: false, query, message: `No product named "${productName}" in the store catalogue. Do not invent one.` };
  }

  return {
    found: true,
    product: {
      name: product.name,
      category: product.category,
      price: product.price,
      currency: "INR",
      stock: product.stock,
      inStock: product.stock > 0,
      ram: product.ram ?? null,
    },
  };
}

/**
 * Filter by category, inclusive maxPrice and optional minimum RAM. Products
 * that do not match the RAM requirement are excluded; products that match but
 * are out of stock are returned with inStock: false so the model can say so.
 */
export function filterProducts(products, { category, maxPrice, minRamGB } = {}) {
  if (!category || !normalizeName(category)) {
    return { error: "category is required" };
  }
  if (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) {
    return { error: "maxPrice must be a non-negative number" };
  }
  if (minRamGB !== undefined && (!Number.isFinite(minRamGB) || minRamGB <= 0)) {
    return { error: "minRamGB must be a positive number" };
  }

  const wanted = normalizeName(category);
  const matches = products
    .filter((product) => normalizeName(product.category) === wanted)
    .filter((product) => (maxPrice === undefined ? true : product.price <= maxPrice))
    .filter((product) => {
      if (minRamGB === undefined) return true;
      const ram = parseRamGb(product.ram);
      return ram !== null && ram >= minRamGB;
    })
    .map((product) => ({
      name: product.name,
      price: product.price,
      currency: "INR",
      stock: product.stock,
      inStock: product.stock > 0,
      ram: product.ram ?? null,
    }));

  return { category: wanted, count: matches.length, products: matches };
}

export function checkStock(products, productName) {
  const result = searchProduct(products, productName);
  if (!result.found) return result;
  const { name, stock } = result.product;
  return {
    found: true,
    name,
    stock,
    inStock: stock > 0,
    message:
      stock > 0
        ? `${name} is in stock (${stock} units).`
        : `${name} is out of stock. Do not present it as immediately purchasable.`,
  };
}
