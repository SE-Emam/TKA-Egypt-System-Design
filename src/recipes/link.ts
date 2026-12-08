// link recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const link = {
  className: "tka-link",
  description:
    "Text navigation. Underlined by default so a link is distinguishable without relying on colour; tone=neutral matches surrounding copy and only colours on hover.",
  base: {
    color: "link",
    textDecoration: "underline",
    textUnderlineOffset: "0.18em",
    textDecorationThickness: "1px",
    borderRadius: "control",
    transitionProperty: "color",
    transitionDuration: "fast",
    _hover: { color: "actionPrimaryHover" },
    _focusVisible: {
      outlineWidth: "focus",
      outlineStyle: "solid",
      outlineColor: "focusRing",
      outlineOffset: "1",
    },
    _motionReduce: { transitionDuration: "instant" },
  },
  variants: {
    variant: {
      inline: {},
      standalone: { display: "inline-flex", alignItems: "center", gap: "1", fontWeight: "semibold" },
      quiet: { textDecoration: "none", _hover: { textDecoration: "underline" } },
    },
    tone: {
      brand: {},
      neutral: { color: "foreground", _hover: { color: "link" } },
    },
  },
  defaultVariants: { variant: "inline", tone: "brand" },
};
