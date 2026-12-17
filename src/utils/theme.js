export const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const CATEGORY_STYLE = {
  "Pain Relief": {
    color: "#B45309",
    bg: "#FEF3C7",
    border: "#FDE68A",
    accentRing: "rgba(180, 83, 9, 0.16)",
  },
  "Vitamins": {
    color: "#15803D",
    bg: "#DCFCE7",
    border: "#BBF7D0",
    accentRing: "rgba(21, 128, 61, 0.16)",
  },
  "Antibiotics": {
    color: "#0369A1",
    bg: "#E0F2FE",
    border: "#BAE6FD",
    accentRing: "rgba(3, 105, 161, 0.16)",
  },
  "Digestive": {
    color: "#0F766E",
    bg: "#CCFBF1",
    border: "#99F6E4",
    accentRing: "rgba(15, 118, 110, 0.16)",
  },
  "Allergy": {
    color: "#6D28D9",
    bg: "#EDE9FE",
    border: "#DDD6FE",
    accentRing: "rgba(109, 40, 217, 0.16)",
  },
  "Diabetes": {
    color: "#BE123C",
    bg: "#FFE4E6",
    border: "#FECDD3",
    accentRing: "rgba(190, 18, 60, 0.16)",
  },
  "Cholesterol": {
    color: "#C2410C",
    bg: "#FFEDD5",
    border: "#FED7AA",
    accentRing: "rgba(194, 65, 12, 0.16)",
  },
};

export const DEFAULT_STYLE = {
  color: "#15803D",
  bg: "#DCFCE7",
  border: "#BBF7D0",
  accentRing: "rgba(21, 128, 61, 0.16)",
};
