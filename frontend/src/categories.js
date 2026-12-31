// Built-in categories, coloured to sit inside the muted red / oat / pumpkin palette.
const BUILT_IN = {
  Food:          { color: "#D9822B", icon: "🍜" },
  Transport:     { color: "#A8514A", icon: "🚌" },
  Shopping:      { color: "#C98A7D", icon: "🛍️" },
  Bills:         { color: "#7A5C4E", icon: "🧾" },
  Entertainment: { color: "#E0B062", icon: "🎬" },
  Health:        { color: "#8E9A6E", icon: "🌿" },
  Education:     { color: "#6F7F86", icon: "📚" },
  Other:         { color: "#B8A48C", icon: "✨" },
};

// The user's own categories: [{ name, icon, color }]. api.js keeps this in step with the saved data.
let custom = [];
export const setCustomCategories = (list) => {
  custom = list;
};

export const isBuiltIn = (name) => Object.hasOwn(BUILT_IN, name);

// Every category as [name, { icon, color }]. "Other" stays last.
export function categoryEntries() {
  const { Other, ...rest } = BUILT_IN;
  return [...Object.entries(rest), ...custom.map((c) => [c.name, c]), ["Other", Other]];
}

export const categoryNames = () => categoryEntries().map(([name]) => name);

export const styleFor = (category) =>
  (isBuiltIn(category) ? BUILT_IN[category] : custom.find((c) => c.name === category)) ?? BUILT_IN.Other;

export const CATEGORY_ICONS = [
  "⛽", "☕", "🍔", "🍎", "🛒", "🏠", "💡", "📱", "🌐", "🚕", "✈️", "🏍️",
  "👕", "💇", "💊", "🏋️", "🎮", "🎵", "🎁", "🐾", "👶", "👨‍👩‍👧", "🙏", "🔧",
  "💻", "💳", "🏦", "📦", "🎂", "⚽", "🌱", "⭐",
];

export const CATEGORY_COLORS = [
  "#C4473A", "#E07B39", "#D9A62E", "#7C9A4B", "#3E8E7E", "#3F7CAC", "#5B62A8", "#8A5A9E", "#C2608A", "#6B5B53",
];
