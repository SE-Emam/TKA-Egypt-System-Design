// select recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const select = {
  className: "tka-select",
  description:
    "Native select. The list itself is the platform's; the chevron is the pinned icon set placed by the caller, never a drawn or background-image glyph.",
  slots: ["root", "select", "icon"],
  base: {
    root: { position: "relative", display: "inline-flex", alignItems: "center", width: "100%" },
    select: {
      appearance: "none",
      width: "100%",
      minHeight: "control",
      paddingInlineStart: "3",
      paddingInlineEnd: "7",
      borderWidth: "hairline",
      borderStyle: "solid",
      borderColor: "borderStrong",
      borderRadius: "control",
      background: "surface",
      color: "foreground",
      fontFamily: "body",
      fontSize: "body",
      cursor: "pointer",
      _focusVisible: {
        outlineWidth: "focus",
        outlineStyle: "solid",
        outlineColor: "focusRing",
        outlineOffset: "1",
        borderColor: "actionPrimaryBorder",
      },
      _disabled: { background: "surfaceSubtle", cursor: "not-allowed", opacity: "0.65" },
      _invalid: { borderColor: "danger" },
    },
    icon: {
      position: "absolute",
      insetInlineEnd: "3",
      width: "icon",
      height: "icon",
      color: "foregroundMuted",
      pointerEvents: "none",
    },
  },
  variants: {
    size: {
      sm: { select: { minHeight: "controlSm", fontSize: "caption" } },
      md: {},
      lg: { select: { minHeight: "controlLg", fontSize: "lead" } },
    },
  },
  defaultVariants: { size: "md" },
};
