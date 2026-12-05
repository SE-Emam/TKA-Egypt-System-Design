import { defineConfig } from "@pandacss/dev";

export default defineConfig({
  preflight: true,
  include: ["./src/**/*.{ts,tsx,js,jsx}"],
  exclude: ["./src/**/*.test.*", "./src/**/*.spec.*"],
  outdir: "styled-system",
  // This repository has no product source, so emit every recipe variant and the token layer
  // for the committed CSS snapshot (snapshots/design-system.css, see `npm run css:check`).
  staticCss: {
    recipes: { button: ["*"], field: ["*"] },
  },
  // Single dark-mode switch for tokens, recipes and the showcase: an ancestor with data-theme="dark".
  // Panda's default is a `.dark` class; do not mix the two.
  conditions: {
    extend: {
      dark: '[data-theme="dark"] &',
    },
  },
  theme: {
    extend: {
      tokens: {
        colors: {
          brand: {
            50: { value: "#EEF3FF" },
            100: { value: "#DCE6FF" },
            200: { value: "#BDD0FF" },
            300: { value: "#8DAEFF" },
            400: { value: "#5483FF" },
            500: { value: "#0846ED", description: "TKA Egypt royal blue — immutable brand anchor" },
            600: { value: "#063BCB" },
            700: { value: "#062F9F" },
            800: { value: "#0A2875" },
            900: { value: "#111F4D" },
          },
          accent: {
            50: { value: "#FFF9E8" },
            100: { value: "#FFF0C2" },
            200: { value: "#FFE28A" },
            300: { value: "#FFD04D" },
            400: { value: "#FFC329" },
            500: { value: "#FEB700", description: "TKA Egypt yellow — immutable brand anchor" },
            600: { value: "#D99400" },
            700: { value: "#A96F00" },
            800: { value: "#754D00" },
            900: { value: "#4A3100" },
          },
          neutral: {
            0: { value: "#FFFFFF" },
            50: { value: "#F7F8FA" },
            100: { value: "#EEF0F4" },
            200: { value: "#DDE1E8" },
            300: { value: "#C6CBD4" },
            400: { value: "#929AA7" },
            500: { value: "#687180" },
            600: { value: "#4C5562" },
            700: { value: "#363E49" },
            800: { value: "#242B35" },
            900: { value: "#161C25" },
            950: { value: "#0E131B" },
          },
          green: {
            50: { value: "#E9F8EF" },
            200: { value: "#A7E3BD", description: "Dark-mode success text on green.900 (8.6:1)" },
            700: { value: "#17663A" },
            900: { value: "#0D3B22" },
          },
          amber: {
            50: { value: "#FFF5D6" },
            200: { value: "#FFD98A", description: "Dark-mode warning text on amber.950 (10.2:1)" },
            800: { value: "#7A4D00" },
            950: { value: "#402800" },
          },
          red: {
            50: { value: "#FFF0EF" },
            200: { value: "#FFC9C4", description: "Dark-mode danger text on red.900 (8.1:1)" },
            700: { value: "#B42318" },
            900: { value: "#6E1611" },
          },
          info: {
            50: { value: "#EAF4FF" },
            200: { value: "#B5D6FF", description: "Dark-mode info text on info.900 (9.0:1)" },
            700: { value: "#1759A6" },
            900: { value: "#102F56" },
          },
          vivid: {
            500: {
              value: "#1C62FF",
              description:
                "Bright companion blue — secondary accent only (owner decision, 2026-10-24). Not a brand anchor and never a primary-action color; exposed through the `highlight` semantic role for secondary emphasis. Contrast on white is 4.95:1, so never use it for body text or small UI text.",
            },
          },
        },
        fonts: {
          body: {
            value: '"Readex Pro", "Segoe UI", ui-sans-serif, system-ui, sans-serif',
            description:
              "Arabic-first text family for body copy and form controls (SIL OFL 1.1). Variable 200-700; use 400/500/600. Arabic text line-height 1.7-1.9.",
          },
          heading: {
            value: '"Readex Pro", "Segoe UI", ui-sans-serif, system-ui, sans-serif',
            description:
              "UI headings share the body family. Hierarchy comes from weight (600/700) and size, never from a second UI family.",
          },
          display: {
            value: '"El Messiri", "Readex Pro", serif',
            description:
              "Display and editorial headings only: hero, page titles, course and article titles (SIL OFL 1.1). Weights 500-700. Never for small UI headings; its bold lacks punch at small sizes.",
          },
          quote: {
            value: '"Amiri", serif',
            description:
              "Quotations and classical callouts only, never UI or body text (SIL OFL 1.1). Minimum size 20px; line-height ~1.9 even with full tashkeel. Lazy-load only: Amiri carries a large Quranic glyph set and must never enter the critical font bundle.",
          },
          mono: { value: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
        },
        fontSizes: {
          caption: { value: "0.75rem" },
          body: { value: "1rem" },
          lead: { value: "1.125rem" },
          titleSm: { value: "1.25rem" },
          titleMd: { value: "1.5rem" },
          titleLg: { value: "2rem" },
          display: { value: "clamp(2.25rem, 5vw, 3.75rem)" },
        },
        radii: {
          control: { value: "0.5rem" },
          surface: { value: "0.75rem" },
          dialog: { value: "1rem" },
        },
        spacing: {
          pageGutter: { value: "clamp(1rem, 4vw, 3rem)" },
          sectionGap: { value: "clamp(3rem, 7vw, 6rem)" },
        },
      },
      semanticTokens: {
        colors: {
          canvas: { value: { base: "{colors.neutral.0}", _dark: "{colors.neutral.950}" } },
          surface: { value: { base: "{colors.neutral.0}", _dark: "{colors.neutral.900}" } },
          surfaceSubtle: { value: { base: "{colors.neutral.50}", _dark: "{colors.neutral.900}" } },
          foreground: { value: { base: "{colors.neutral.800}", _dark: "{colors.neutral.100}" } },
          foregroundMuted: { value: { base: "{colors.neutral.600}", _dark: "{colors.neutral.300}" } },
          border: { value: { base: "{colors.neutral.200}", _dark: "{colors.neutral.700}" } },
          // Control boundaries (inputs, secondary buttons) must reach 3:1 against adjacent surfaces (WCAG 1.4.11).
          // neutral.500 is 4.6:1+ on light surfaces and 3.5:1+ on dark surfaces. `border` stays decorative (dividers only).
          borderStrong: { value: { base: "{colors.neutral.500}", _dark: "{colors.neutral.500}" } },
          actionPrimary: { value: "{colors.brand.500}" },
          actionPrimaryBorder: { value: { base: "{colors.brand.500}", _dark: "{colors.brand.300}" }, description: "Boundary of the primary button. The fill stays brand blue; in dark mode the blue fill is only 2.5:1 on the surface, so the boundary lightens to carry 3:1." },
          link: { value: { base: "{colors.brand.500}", _dark: "{colors.brand.300}" }, description: "Link text. Brand blue on light, brand.300 on dark (brand blue alone is 2.5:1 on the dark canvas)." },
          actionPrimaryHover: { value: "{colors.brand.600}" },
          actionPrimaryActive: { value: "{colors.brand.700}" },
          onActionPrimary: { value: "{colors.neutral.0}" },
          accent: { value: "{colors.accent.500}" },
          onAccent: { value: "{colors.neutral.900}" },
          highlight: { value: "{colors.vivid.500}" },
          onHighlight: { value: "{colors.neutral.0}" },
          focusRing: { value: { base: "{colors.brand.500}", _dark: "{colors.brand.300}" } },
          success: { value: { base: "{colors.green.700}", _dark: "{colors.green.200}" } },
          successSurface: { value: { base: "{colors.green.50}", _dark: "{colors.green.900}" } },
          warning: { value: { base: "{colors.amber.800}", _dark: "{colors.amber.200}" } },
          warningSurface: { value: { base: "{colors.amber.50}", _dark: "{colors.amber.950}" } },
          danger: { value: { base: "{colors.red.700}", _dark: "{colors.red.200}" } },
          dangerSolid: { value: "{colors.red.700}", description: "Fill for destructive buttons in both modes; pair with onDanger. `danger` is the text/border role and lightens in dark mode." },
          onDanger: { value: "{colors.neutral.0}" },
          dangerSurface: { value: { base: "{colors.red.50}", _dark: "{colors.red.900}" } },
          info: { value: { base: "{colors.info.700}", _dark: "{colors.info.200}" } },
          infoSurface: { value: { base: "{colors.info.50}", _dark: "{colors.info.900}" } },
        },
      },
      recipes: {
        button: {
          className: "tka-button",
          description: "TKA action control. Prefer one primary action per context.",
          base: {
            alignItems: "center",
            justifyContent: "center",
            display: "inline-flex",
            gap: "2",
            minH: "44px",
            px: "4",
            borderWidth: "1px",
            borderStyle: "solid",
            borderRadius: "control",
            fontFamily: "body",
            fontSize: "body",
            fontWeight: "600",
            lineHeight: "1.2",
            textDecoration: "none",
            cursor: "pointer",
            transitionProperty: "background-color, border-color, color",
            transitionDuration: "120ms",
            _focusVisible: {
              outlineWidth: "3px",
              outlineStyle: "solid",
              outlineColor: "focusRing",
              outlineOffset: "2px",
            },
            _disabled: { opacity: "0.55", cursor: "not-allowed" },
            _motionReduce: { transitionDuration: "0ms" },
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
              sm: { minH: "40px", px: "3", fontSize: "sm" },
              md: { minH: "44px", px: "4", fontSize: "body" },
              lg: { minH: "48px", px: "5", fontSize: "lead" },
            },
          },
          defaultVariants: { variant: "primary", size: "md" },
        },
        field: {
          className: "tka-field",
          description: "Accessible text input base; pair errors with visible text.",
          base: {
            display: "block",
            width: "100%",
            minH: "44px",
            px: "3",
            borderWidth: "1px",
            borderStyle: "solid",
            borderColor: "borderStrong",
            borderRadius: "control",
            background: "surface",
            color: "foreground",
            fontFamily: "body",
            fontSize: "body",
            _placeholder: { color: "foregroundMuted" },
            _focusVisible: {
              outlineWidth: "3px",
              outlineStyle: "solid",
              outlineColor: "focusRing",
              outlineOffset: "1px",
              borderColor: "actionPrimaryBorder",
            },
            _disabled: { background: "surfaceSubtle", cursor: "not-allowed", opacity: "0.65" },
            _invalid: { borderColor: "danger" },
          },
        },
      },
    },
  },
  globalCss: {
    html: {
      fontFamily: "body",
      scrollBehavior: "smooth",
      _motionReduce: { scrollBehavior: "auto" },
    },
    body: {
      margin: "0",
      background: "canvas",
      color: "foreground",
      fontFamily: "body",
      fontSize: "body",
      lineHeight: "1.7",
      textRendering: "optimizeLegibility",
    },
    "::selection": { background: "accent", color: "onAccent" },
    "a": {
      color: "link",
      textUnderlineOffset: "0.18em",
      _focusVisible: {
        outlineWidth: "3px",
        outlineStyle: "solid",
        outlineColor: "focusRing",
        outlineOffset: "2px",
      },
    },
  },
});
