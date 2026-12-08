// tabs recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const tabs = {
  className: "tka-tabs",
  description:
    "Tab set. Arrow keys move between tabs (roving tabindex), Home/End jump to the ends, and the selected panel is the only one in the tab order.",
  slots: ["root", "list", "tab", "panel"],
  base: {
    root: { display: "flex", flexDirection: "column", gap: "3" },
    list: {
      display: "flex",
      gap: "1",
      borderBlockEndWidth: "hairline",
      borderBlockEndStyle: "solid",
      borderBlockEndColor: "border",
    },
    tab: {
      appearance: "none",
      display: "inline-flex",
      alignItems: "center",
      minHeight: "control",
      paddingBlock: "2",
      paddingInline: "3",
      border: "0",
      borderBlockEndWidth: "focus",
      borderBlockEndStyle: "solid",
      borderBlockEndColor: "transparent",
      background: "transparent",
      color: "foregroundMuted",
      fontFamily: "body",
      fontSize: "body",
      fontWeight: "semibold",
      cursor: "pointer",
      _hover: { color: "foreground" },
      "&[aria-selected=true]": { color: "link", borderBlockEndColor: "actionPrimary" },
      _focusVisible: {
        outlineWidth: "focus",
        outlineStyle: "solid",
        outlineColor: "focusRing",
        outlineOffset: "1",
      },
      _disabled: { color: "foregroundMuted", cursor: "not-allowed", opacity: "0.55" },
    },
    panel: { paddingBlock: "2", color: "foreground", fontFamily: "body", fontSize: "body" },
  },
  variants: {
    orientation: {
      horizontal: {},
      vertical: {
        root: { flexDirection: "row", alignItems: "start", gap: "4" },
        list: {
          flexDirection: "column",
          alignItems: "stretch",
          borderBlockEndWidth: "0",
          borderInlineEndWidth: "hairline",
          borderInlineEndStyle: "solid",
          borderInlineEndColor: "border",
        },
        tab: {
          justifyContent: "flex-start",
          textAlign: "start",
          borderBlockEndWidth: "0",
          borderInlineEndWidth: "focus",
          borderInlineEndStyle: "solid",
          borderInlineEndColor: "transparent",
          "&[aria-selected=true]": { borderInlineEndColor: "actionPrimary" },
        },
      },
    },
  },
  defaultVariants: { orientation: "horizontal" },
};
