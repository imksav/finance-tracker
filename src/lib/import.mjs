import { cents } from "./finance.mjs";

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function key(row) {
  return JSON.stringify([row.date, cents(row.amount), row.category1_id,
    row.category2_id, normalize(row.note)]);
}

function categoryId(categories, value) {
  const matches = categories.filter(category => normalize(category.name) === normalize(value));
  if (matches.length !== 1) throw new Error("Unknown or ambiguous category");
  return matches[0].id;
}

export function previewImport(rows, types, categories, existing) {
  const seen = new Set(existing.map(key));
  return rows.map((source, index) => {
    const fields = Object.fromEntries(Object.entries(source).map(([name, value]) => [normalize(name), value]));
    const result = { line: index + 2, fields };
    try {
      const date = String(fields.date ?? "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date) {
        throw new Error("Use a valid YYYY-MM-DD date");
      }
      if (!/^\d+(\.\d{1,2})?$/.test(String(fields.amount).trim()) || cents(fields.amount) <= 0) {
        throw new Error("Enter a positive amount with up to two decimals");
      }
      const row = {
        date,
        amount: cents(fields.amount) / 100,
        category1_id: categoryId(types, fields.type),
        category2_id: categoryId(categories, fields.category),
        note: String(fields.note ?? "").trim(),
      };
      const fingerprint = key(row);
      if (seen.has(fingerprint)) return { ...result, issue: "Possible duplicate" };
      seen.add(fingerprint);
      return { ...result, row };
    } catch (error) {
      return { ...result, issue: error.message };
    }
  });
}
