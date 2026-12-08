// badge recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const badge = {
  className: "tka-badge",
  description:
    "Short status or count label. Text carries the meaning; the tone only reinforces it. Never use a badge as the only signal of an error.",
  slots: ["root"],
  base: {
    root: {
      display: "inline-flex",
      alignItems: "center",
      gap: "1",
      paddingBlock: "1",
      paddingInline: "2",
      borderWidth: "hairline",
      borderStyle: "solid",
      borderColor: "transparent",
      borderRadius: "control",
      fontFamily: "body",
      fontSize: "caption",
      fontWeight: "semibold",
      lineHeight: "tight",
      whiteSpace: "nowrap",
    },
  },
  variants: {
    tone: {
      neutral: { root: { background: "badgeNeutralSurface", color: "onBadgeNeutral" } },
      brand: { root: { background: "badgeBrandSurface", color: "onBadgeBrand", borderColor: "badgeBrandBorder" } },
      success: { root: { background: "successSurface", color: "success" } },
      warning: { root: { background: "warningSurface", color: "warning" } },
      danger: { root: { background: "dangerSurface", color: "danger" } },
    },
    size: {
      sm: { root: { paddingBlock: "0", paddingInline: "1", fontSize: "caption" } },
      md: {},
    },
  },
  defaultVariants: { tone: "neutral", size: "md" },
};
