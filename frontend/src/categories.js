// Colour and icon for each category, all picked to sit inside the
// muted red / oat / pumpkin palette.
export const CATEGORY_STYLE = {
  Food:          { color: "#D9822B", icon: "🍜" },
  Transport:     { color: "#A8514A", icon: "🚌" },
  Shopping:      { color: "#C98A7D", icon: "🛍️" },
  Bills:         { color: "#7A5C4E", icon: "🧾" },
  Entertainment: { color: "#E0B062", icon: "🎬" },
  Health:        { color: "#8E9A6E", icon: "🌿" },
  Education:     { color: "#6F7F86", icon: "📚" },
  Other:         { color: "#B8A48C", icon: "✨" },
};

export const styleFor = (category) => CATEGORY_STYLE[category] ?? CATEGORY_STYLE.Other;
