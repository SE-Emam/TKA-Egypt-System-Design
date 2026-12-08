# Self-hosted fonts

Three product families, nothing else. Every file is SIL Open Font License 1.1, taken from the
official Google Fonts repository (`google/fonts`, `ofl/<family>`), and the licence text is committed
next to the font it covers.

| Token | Family | File | Weights | Source |
| --- | --- | --- | --- | --- |
| `fonts.body` | Readex Pro | `readex-pro/ReadexPro.woff2` | 200-700 variable | google/fonts ofl/readexpro, v1.205 |
| `fonts.heading` | Readex Pro | same file | 200-700 variable | same |
| `fonts.display` | El Messiri | `el-messiri/ElMessiri.woff2` | 400-700 variable | google/fonts ofl/elmessiri, v2.020 |
| `fonts.quote` | Amiri | `amiri/Amiri-Regular.woff2`, `amiri/Amiri-Bold.woff2` | 400, 700 | google/fonts ofl/amiri, v1.002 |

Baloo Bhaijaan 2 is a marketing surface family (ad posters, social creatives) and is deliberately
not part of this system, so it is not here.

## Readex Pro is instanced

The upstream file carries two axes (`wght`, `HEXP`). The committed file is instanced to
`HEXP=100` with `fonttools varLib.instancer`, so the expansion axis cannot be used to fake weight.
The `wght` axis is untouched: 200-700.

## Metric-matched fallbacks

Each family has a `* Fallback` face built on a local system font with `size-adjust`,
`ascent-override`, `descent-override` and `line-gap-override`, so text does not reflow when the
woff2 lands and a machine without the font still gets the same line boxes.

The values are computed from the font metrics, not guessed:

```
size-adjust       = fallback.xAvgCharWidth / family.xAvgCharWidth
ascent-override   = (family.ascent  / family.unitsPerEm) / sizeAdjust
descent-override  = (family.descent / family.unitsPerEm) / sizeAdjust
line-gap-override = (family.lineGap / family.unitsPerEm) / sizeAdjust
```

Measured with `fonttools` (Readex Pro: upem 1000, ascent 1000, descent 250, lineGap 0,
xAvgCharWidth 913; El Messiri: 1019 / 544 / 0 / 569; Amiri: 1124 / 634 / 0 / 456) against
Arial (2048 / 1854 / 434 / 67 / 904) and Times New Roman (2048 / 1825 / 443 / 87 / 907).
The resulting percentages live in `fonts.json` and `fonts.css`.
