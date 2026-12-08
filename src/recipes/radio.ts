// radio recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const radio = {
  className: "tka-radio",
  description:
    "Native radio tinted with accent-color, in a fieldset with a legend when the group is a question. The dot stays the platform's own glyph.",
  slots: ["root", "control", "label", "help"],
  base: {
    root: { display: "grid", gridTemplateColumns: "auto 1fr", columnGap: "2", rowGap: "1", alignItems: "start" },
    control: {
      width: "iconLg",
      height: "iconLg",
      margin: "0",
      marginBlockStart: "1",
      accentColor: "actionPrimary",
      cursor: "pointer",
      _focusVisible: {
        outlineWidth: "focus",
        outlineStyle: "solid",
        outlineColor: "focusRing",
        outlineOffset: "1",
      },
      _disabled: { cursor: "not-allowed", opacity: "0.65" },
    },
    label: { color: "foreground", fontFamily: "body", fontSize: "body", fontWeight: "medium", cursor: "pointer" },
    help: { gridColumnStart: "2", color: "foregroundMuted", fontSize: "caption" },
  },
};
