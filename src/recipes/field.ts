// field recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const field = {
          className: "tka-field",
          description: "Accessible text input base; pair errors with visible text.",
          base: {
            display: "block",
            width: "100%",
            minH: "control",
            px: "3",
            borderWidth: "hairline",
            borderStyle: "solid",
            borderColor: "borderStrong",
            borderRadius: "control",
            background: "surface",
            color: "foreground",
            fontFamily: "body",
            fontSize: "body",
            _placeholder: { color: "foregroundMuted" },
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
        };
