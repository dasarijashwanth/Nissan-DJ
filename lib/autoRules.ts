export interface AutoRule {
  id: string;
  keyword: string;
  category: string;
  scope: "life" | "vehicle";
  type?: "income" | "expense";
  builtin?: boolean;
}

const STORAGE_KEY = "dj-auto-rules-v1";

export const DEFAULT_AUTO_RULES: AutoRule[] = [
  { id: "r-fuel-1", keyword: "shell", category: "Fuel", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-fuel-2", keyword: "costco gas", category: "Fuel", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-fuel-3", keyword: "exxon", category: "Fuel", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-fuel-4", keyword: "chevron", category: "Fuel", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-fuel-5", keyword: "fuel", category: "Fuel", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-fuel-6", keyword: "gas", category: "Fuel", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-ins-1", keyword: "geico", category: "Insurance", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-ins-2", keyword: "state farm", category: "Insurance", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-ins-3", keyword: "progressive", category: "Insurance", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-mnt-1", keyword: "oil change", category: "Maintenance", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-mnt-2", keyword: "tire", category: "Maintenance", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-mnt-3", keyword: "autozone", category: "Maintenance", scope: "vehicle", type: "expense", builtin: true },
  { id: "r-rides-1", keyword: "rides", category: "Rideshare", scope: "vehicle", type: "income", builtin: true },
  { id: "r-rides-2", keyword: "uber", category: "Rideshare", scope: "vehicle", type: "income", builtin: true },
  { id: "r-rides-3", keyword: "lyft", category: "Rideshare", scope: "vehicle", type: "income", builtin: true },
  { id: "r-food-1", keyword: "chipotle", category: "Food", scope: "life", type: "expense", builtin: true },
  { id: "r-food-2", keyword: "grocery", category: "Food", scope: "life", type: "expense", builtin: true },
  { id: "r-food-3", keyword: "walmart", category: "Food", scope: "life", type: "expense", builtin: true },
  { id: "r-food-4", keyword: "target", category: "Shopping", scope: "life", type: "expense", builtin: true },
  { id: "r-food-5", keyword: "amazon", category: "Shopping", scope: "life", type: "expense", builtin: true },
  { id: "r-rent-1", keyword: "rent", category: "Housing", scope: "life", type: "expense", builtin: true },
];

export function loadAutoRules(): AutoRule[] {
  if (typeof window === "undefined") return DEFAULT_AUTO_RULES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AUTO_RULES;
    const custom = JSON.parse(raw) as AutoRule[];
    return Array.isArray(custom) ? [...custom, ...DEFAULT_AUTO_RULES] : DEFAULT_AUTO_RULES;
  } catch {
    return DEFAULT_AUTO_RULES;
  }
}

export function saveCustomAutoRule(rule: Omit<AutoRule, "id" | "builtin">): AutoRule[] {
  const nextCustom: AutoRule[] = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const existing = raw ? (JSON.parse(raw) as AutoRule[]) : [];
    if (Array.isArray(existing)) nextCustom.push(...existing);
  } catch {
    // ignore
  }
  const created: AutoRule = {
    id: `custom-${Date.now()}`,
    keyword: rule.keyword.trim().toLowerCase(),
    category: rule.category.trim(),
    scope: rule.scope,
    type: rule.type,
  };
  const updated = [created, ...nextCustom.filter((r) => r.keyword !== created.keyword)];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return [...updated, ...DEFAULT_AUTO_RULES];
}

export function matchAutoRule(title: string, rules: AutoRule[]): AutoRule | null {
  const lower = title.trim().toLowerCase();
  if (lower.length < 2) return null;
  // Prefer longest keyword match so "costco gas" beats "gas"
  const sorted = [...rules].sort((a, b) => b.keyword.length - a.keyword.length);
  return sorted.find((r) => r.keyword && lower.includes(r.keyword.toLowerCase())) ?? null;
}
