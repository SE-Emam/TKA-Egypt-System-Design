// formField recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const formField = {
  className: "tka-form-field",
  description:
    "Wrapper that gives a control a programmatically associated label, optional help text and an error message. The caller wires aria-describedby to the help and error ids and sets aria-invalid on the control.",
  slots: ["root", "label", "required", "help", "error", "control"],
  base: {
    root: { display: "grid", gap: "1", maxWidth: "measure" },
    label: { color: "foreground", fontFamily: "body", fontSize: "body", fontWeight: "semibold", lineHeight: "snug" },
    required: { color: "danger", marginInlineStart: "1" },
    help: { color: "foregroundMuted", fontSize: "caption", lineHeight: "snug" },
    error: { color: "danger", fontSize: "caption", lineHeight: "snug", display: "flex", alignItems: "center", gap: "1" },
    control: {},
  },
  variants: {
    state: {
      default: {},
      invalid: { label: { color: "danger" } },
      disabled: { label: { color: "foregroundMuted" } },
    },
  },
  defaultVariants: { state: "default" },
};
