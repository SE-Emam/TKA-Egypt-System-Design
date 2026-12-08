// icon recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const icon = {
  className: "tka-icon",
  description:
    "Sizing wrapper for the pinned icon set (lucide-static, ISC). Icons are decorative unless they carry meaning; an icon-only control needs an accessible name on the control, not on the svg.",
  base: {
    display: "inline-block",
    flexShrink: "0",
    width: "icon",
    height: "icon",
    verticalAlign: "middle",
    color: "currentColor",
  },
  variants: {
    size: {
      sm: { width: "iconSm", height: "iconSm" },
      md: {},
      lg: { width: "iconLg", height: "iconLg" },
    },
  },
  defaultVariants: { size: "md" },
};
