// tooltip recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const tooltip = {
  className: "tka-tooltip",
  description:
    "Short supplementary hint attached with aria-describedby. It must appear on keyboard focus as well as hover, dismiss on Escape, and never hold information the user needs to complete the task.",
  slots: ["bubble"],
  base: {
    bubble: {
      position: "absolute",
      zIndex: "tooltip",
      maxWidth: "measure",
      paddingBlock: "1",
      paddingInline: "2",
      borderRadius: "control",
      background: "tooltipSurface",
      color: "onTooltip",
      fontFamily: "body",
      fontSize: "caption",
      lineHeight: "tight",
      boxShadow: "raised",
      pointerEvents: "none",
      whiteSpace: "nowrap",
    },
  },
  variants: {
    placement: {
      top: { bubble: { insetBlockEnd: "calc(100% + 6px)", insetInlineStart: "50%", transform: "translateX(-50%)" } },
      bottom: { bubble: { insetBlockStart: "calc(100% + 6px)", insetInlineStart: "50%", transform: "translateX(-50%)" } },
      inlineStart: { bubble: { insetInlineEnd: "calc(100% + 6px)", insetBlockStart: "50%", transform: "translateY(-50%)" } },
      inlineEnd: { bubble: { insetInlineStart: "calc(100% + 6px)", insetBlockStart: "50%", transform: "translateY(-50%)" } },
    },
  },
  defaultVariants: { placement: "top" },
};
