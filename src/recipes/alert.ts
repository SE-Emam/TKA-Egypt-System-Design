// alert recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const alert = {
  className: "tka-alert",
  description:
    "Inline message for a state the page is in (info, success, warning, danger). The tone is carried by an icon plus text, never by colour alone.",
  slots: ["root", "icon", "content", "title", "description"],
  base: {
    root: {
      display: "flex",
      alignItems: "start",
      gap: "2",
      paddingBlock: "3",
      paddingInline: "4",
      borderWidth: "hairline",
      borderStyle: "solid",
      borderColor: "info",
      borderRadius: "surface",
      background: "infoSurface",
      color: "info",
      fontFamily: "body",
    },
    icon: { flexShrink: "0", width: "icon", height: "icon", color: "inherit" },
    content: { display: "grid", gap: "1", minWidth: "0" },
    title: { fontFamily: "heading", fontSize: "body", fontWeight: "semibold", color: "inherit" },
    description: { fontSize: "body", color: "inherit", lineHeight: "normal" },
  },
  variants: {
    tone: {
      info: {},
      success: {
        root: { background: "successSurface", color: "success", borderColor: "success" },
      },
      warning: {
        root: { background: "warningSurface", color: "warning", borderColor: "warning" },
      },
      danger: {
        root: { background: "dangerSurface", color: "danger", borderColor: "danger" },
      },
    },
  },
  defaultVariants: { tone: "info" },
};
