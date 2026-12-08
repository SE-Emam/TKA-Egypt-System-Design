// table recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const table = {
  className: "tka-table",
  description:
    "Data table. Use a caption or a preceding heading so the table is named, scope=\"col\" on header cells, and the numeric variant for tabular figures.",
  slots: ["wrapper", "table", "caption", "head", "row", "headerCell", "cell"],
  base: {
    wrapper: {
      width: "100%",
      overflowX: "auto",
      borderWidth: "hairline",
      borderStyle: "solid",
      borderColor: "border",
      borderRadius: "surface",
    },
    table: {
      borderCollapse: "collapse",
      width: "100%",
      fontFamily: "body",
      fontSize: "body",
      color: "foreground",
      textAlign: "start",
    },
    caption: {
      captionSide: "top",
      textAlign: "start",
      color: "foregroundMuted",
      fontSize: "caption",
      paddingBlock: "2",
      paddingInline: "4",
    },
    head: { background: "surfaceSubtle" },
    row: {
      borderBlockEndWidth: "hairline",
      borderBlockEndStyle: "solid",
      borderBlockEndColor: "border",
      _hover: { background: "surfaceSubtle" },
    },
    headerCell: {
      textAlign: "start",
      fontFamily: "heading",
      fontSize: "caption",
      fontWeight: "semibold",
      color: "foreground",
      whiteSpace: "nowrap",
    },
    cell: { textAlign: "start", verticalAlign: "top", overflowWrap: "anywhere" },
  },
  variants: {
    density: {
      comfortable: {
        headerCell: { paddingBlock: "3", paddingInline: "4" },
        cell: { paddingBlock: "3", paddingInline: "4" },
      },
      compact: {
        headerCell: { paddingBlock: "2", paddingInline: "3" },
        cell: { paddingBlock: "2", paddingInline: "3" },
      },
    },
    numeric: {
      true: { cell: { fontVariantNumeric: "tabular-nums", textAlign: "end" } },
    },
  },
  defaultVariants: { density: "comfortable" },
};
