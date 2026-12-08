import { defineConfig } from "@pandacss/dev";
import pandaPreset from "@pandacss/preset-panda";
import { recipes } from "./src/recipes/index.ts";

// ---------------------------------------------------------------------------
// The system's own scales.
//
// These live on top of the official Panda preset rather than beside it, so the
// preset's spacing, duration, shadow, z-index and breakpoint scales are *replaced*
// instead of extended. With `strictTokens` on, a value outside these scales is a
// compile error (`tsc` rejects `css({ padding: "13px" })`), which is what makes
// "use the scale" a gate rather than a review comment.
// ---------------------------------------------------------------------------
const spacing = {
  0: { value: "0px" },
  1: { value: "4px" },
  2: { value: "8px" },
  3: { value: "12px" },
  4: { value: "16px" },
  5: { value: "24px" },
  6: { value: "32px" },
  7: { value: "48px" },
  8: { value: "64px" },
};

const durations = {
  instant: { value: "0ms", description: "Reduced-motion replacement for any transition." },
  fast: { value: "120ms", description: "Hover, focus and colour changes on controls." },
  normal: { value: "200ms", description: "Disclosure and small surface transitions." },
  slow: { value: "320ms", description: "Overlay and dialog entrance. Never longer without a reason." },
};

const shadows = {
  raised: {
    value: "0 1px 2px rgba(14, 19, 27, 0.08), 0 4px 12px rgba(14, 19, 27, 0.10)",
    description: "Menus, tooltips and other genuinely floating surfaces. Cards do not get a shadow.",
  },
  overlay: {
    value: "0 8px 32px rgba(14, 19, 27, 0.18)",
    description: "Dialogs and sheets above a scrim.",
  },
};

const zIndex = {
  base: { value: "0" },
  sticky: { value: "10", description: "Sticky table headers and page toolbars." },
  dropdown: { value: "100", description: "Menus and popovers anchored to a control." },
  overlay: { value: "200", description: "Scrims." },
  dialog: { value: "300", description: "Modal dialogs." },
  toast: { value: "400" },
  tooltip: { value: "500", description: "Above dialogs: a tooltip inside a dialog must still be readable." },
};

const breakpoints = {
  sm: "480px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
};

const baseTokens = pandaPreset.theme.tokens;
const narrowedPreset = {
  ...pandaPreset,
  theme: {
    ...pandaPreset.theme,
    breakpoints,
    tokens: {
      ...baseTokens,
      spacing,
      durations,
      shadows,
      zIndex,
    },
  },
};

export const tkaSystem = defineConfig({
  presets: [narrowedPreset],
  // Token values only: off-scale values must fail to compile.
  strictTokens: true,
  preflight: true,
  include: ["./src/**/*.{ts,tsx,js,jsx}"],
  exclude: ["./src/**/*.test.*", "./src/**/*.spec.*"],
  outdir: "styled-system",
  // This repository has no product source, so emit every recipe variant and the token layer
  // for the committed CSS snapshot (snapshots/design-system.css, see `npm run css:check`) and
  // for the token artifact the showcase, document renderers and MCP server read (tokens.json).
  staticCss: {
    recipes: {
      button: ["*"],
      field: ["*"],
      link: ["*"],
      formField: ["*"],
      select: ["*"],
      checkbox: ["*"],
      radio: ["*"],
      table: ["*"],
      dialog: ["*"],
      alert: ["*"],
      badge: ["*"],
      tabs: ["*"],
      menu: ["*"],
      tooltip: ["*"],
      icon: ["*"],
    },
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
            value: '"Readex Pro", "Readex Pro Fallback", "Segoe UI", ui-sans-serif, system-ui, sans-serif',
            description:
              "Arabic-first text family for body copy and form controls (SIL OFL 1.1, self-hosted from fonts/). Variable 200-700; use 400/500/600. Arabic text line-height 1.7-1.9.",
          },
          heading: {
            value: '"Readex Pro", "Readex Pro Fallback", "Segoe UI", ui-sans-serif, system-ui, sans-serif',
            description:
              "UI headings share the body family. Hierarchy comes from weight (600/700) and size, never from a second UI family.",
          },
          display: {
            value: '"El Messiri", "El Messiri Fallback", "Readex Pro", serif',
            description:
              "Display and editorial headings only: hero, page titles, course and article titles (SIL OFL 1.1, self-hosted from fonts/). Weights 500-700. Never for small UI headings; its bold lacks punch at small sizes.",
          },
          quote: {
            value: '"Amiri", "Amiri Fallback", serif',
            description:
              "Quotations and classical callouts only, never UI or body text (SIL OFL 1.1, self-hosted from fonts/). Minimum size 20px; line-height ~1.9 even with full tashkeel. Lazy-load only: Amiri carries a large Quranic glyph set and must never enter the critical font bundle.",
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
        fontWeights: {
          regular: { value: "400" },
          medium: { value: "500" },
          semibold: { value: "600" },
          bold: { value: "700" },
        },
        lineHeights: {
          tight: { value: "1.2" },
          snug: { value: "1.4" },
          normal: { value: "1.7" },
          relaxed: { value: "1.9" },
        },
        borderWidths: {
          hairline: { value: "1px", description: "All borders. A second thickness is not a design decision." },
          focus: { value: "3px", description: "Focus rings and the status edge on alerts." },
        },
        sizes: {
          controlSm: { value: "40px" },
          control: { value: "44px", description: "Default interactive target height (WCAG 2.5.8)." },
          controlLg: { value: "48px" },
          iconSm: { value: "16px" },
          icon: { value: "20px" },
          iconLg: { value: "24px" },
          measure: { value: "26rem" },
          prose: { value: "64ch" },
          menu: { value: "12rem" },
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
          // Component roles added with the P1 component set (DS-1).
          scrim: {
            value: { base: "rgba(14, 19, 27, 0.62)", _dark: "rgba(0, 0, 0, 0.72)" },
            description: "Dialog backdrop. Deliberately not a solid token: it must darken whatever is behind it.",
          },
          tooltipSurface: { value: { base: "{colors.neutral.900}", _dark: "{colors.neutral.800}" } },
          onTooltip: { value: "{colors.neutral.0}" },
          badgeNeutralSurface: { value: { base: "{colors.neutral.100}", _dark: "{colors.neutral.700}" } },
          onBadgeNeutral: { value: { base: "{colors.neutral.700}", _dark: "{colors.neutral.100}" } },
          badgeBrandSurface: { value: { base: "{colors.brand.50}", _dark: "{colors.brand.800}" } },
          onBadgeBrand: { value: { base: "{colors.brand.700}", _dark: "{colors.brand.200}" } },
          badgeBrandBorder: { value: { base: "{colors.brand.200}", _dark: "{colors.brand.700}" } },
        },
      },
      recipes,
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
      lineHeight: "normal",
      textRendering: "optimizeLegibility",
    },
    "::selection": { background: "accent", color: "onAccent" },
    "a": {
      color: "link",
      textUnderlineOffset: "0.18em",
      _focusVisible: {
        outlineWidth: "focus",
        outlineStyle: "solid",
        outlineColor: "focusRing",
        outlineOffset: "2",
      },
    },
  },
});

export default tkaSystem;
