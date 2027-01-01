export async function readCategories(client, userId) {
  const categories = [];
  const ids = new Set();
  while (true) {
    const { data, error } = await client.from("categories")
      .select("id, name, type, user_id")
      .or("user_id.is.null,user_id.eq." + userId)
      .order("name").order("id")
      .range(categories.length, categories.length + 499);
    if (error) throw error;
    if (!data.length) return categories;
    for (const item of data) {
      if (ids.has(item.id)) throw new Error("Categories changed during loading. Retry.");
      ids.add(item.id);
      categories.push(item);
    }
  }
}

export function canEditCategory(category, userId, counts) {
  return Boolean(userId && category.user_id === userId && counts && !counts[category.id]);
}
