// button recipe (DS-1). Variants, states, focus and disabled behaviour live with the styles;
// docs/components.md is the contract for this component.
export const button = {
          className: "tka-button",
          description: "TKA action control. Prefer one primary action per context.",
          base: {
            alignItems: "center",
            justifyContent: "center",
            display: "inline-flex",
            gap: "2",
            minH: "control",
            px: "4",
            borderWidth: "hairline",
            borderStyle: "solid",
            borderRadius: "control",
            fontFamily: "body",
            fontSize: "body",
            fontWeight: "semibold",
            lineHeight: "tight",
            textDecoration: "none",
            cursor: "pointer",
            transitionProperty: "background-color, border-color, color",
            transitionDuration: "fast",
            _focusVisible: {
              outlineWidth: "focus",
              outlineStyle: "solid",
              outlineColor: "focusRing",
              outlineOffset: "1",
            },
            _disabled: { opacity: "0.55", cursor: "not-allowed" },
            _motionReduce: { transitionDuration: "instant" },
          },
          variants: {
            variant: {
              primary: {
                background: "actionPrimary",
                borderColor: "actionPrimaryBorder",
                color: "onActionPrimary",
                _hover: { background: "actionPrimaryHover", borderColor: "actionPrimaryBorder" },
                _active: { background: "actionPrimaryActive", borderColor: "actionPrimaryBorder" },
              },
              secondary: {
                background: "surface",
                borderColor: "borderStrong",
                color: "foreground",
                _hover: { background: "surfaceSubtle" },
              },
              quiet: {
                background: "transparent",
                borderColor: "transparent",
                color: "foreground",
                _hover: { background: "surfaceSubtle" },
              },
              danger: {
                background: "dangerSolid",
                borderColor: "danger",
                color: "onDanger",
                _hover: { background: "red.900", borderColor: "red.900" },
              },
            },
            size: {
              sm: { minH: "controlSm", px: "3", fontSize: "caption" },
              md: { minH: "control", px: "4", fontSize: "body" },
              lg: { minH: "controlLg", px: "5", fontSize: "lead" },
            },
          },
          defaultVariants: { variant: "primary", size: "md" },
        };
