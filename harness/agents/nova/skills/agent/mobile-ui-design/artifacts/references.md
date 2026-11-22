# Public references and evidence limits

Accessed 2026-11-22 via the existing `scripts/agent/markitdown` wrapper, read-only;
no browser. Summaries below are in our own words. No guideline artwork is copied.
These references inform design, not a claim of site/app conformance. Most concrete
constraints in this skill come from the deployment brief and Chris's feedback,
not a claim that every platform guideline mandates our toolbar arrangement.

## Apple Human Interface Guidelines — read

- [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
  and its [publisher-provided Markdown](https://developer.apple.com/design/human-interface-guidelines/layout.md).
  Read the visual-hierarchy, adaptability and safe-area sections: arrange by
  importance, make relationships scannable, respect available space and adapt
  to changing text/layout conditions without changing functionality.
- [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
  and its [publisher-provided Markdown](https://developer.apple.com/design/human-interface-guidelines/toolbars.md).
  Read best practices through item groupings: choose meaningful controls,
  group by purpose and make navigation/actions recognizable. Leading and
  trailing groups offer familiar homes, but the examples allow contextual
  center/leading actions too. Native-platform styling is not a web-app mandate.

Access bounds: the normal pages returned JavaScript notices; the supplied
Markdown exposed article text, of which only the named sections were read.
Images, native behavior and the remaining platform-specific sections were not
visually reviewed. Apple-derived summary here: fewer than 160 words.

## Material Design — access limited, not reviewed guidance

- [Material 3 top app bar guidelines](https://m3.material.io/components/top-app-bar/guidelines).
- [Material 2 top app bars](https://m2.material.io/components/app-bars-top)
  (bounded fallback attempt).

Both fetches returned only a JavaScript-required notice. No actionable Material
placement guidance was read; do not cite these attempts as supporting a
specific layout. No browser escalation was needed. Future tasks may consult
readable official guidance if the design calls for it.

## WCAG 2.2 understanding documents — read relevant criterion sections

- [2.5.8 Target Size (Minimum), AA](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- [2.5.5 Target Size (Enhanced), AAA](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html).
- [1.4.3 Contrast (Minimum), AA](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html):
  large text means at least 18pt regular or 14pt bold, not compact metadata.
- [1.4.11 Non-text Contrast, AA](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html):
  thin glyphs may remain difficult even at a nominal contrast pass.

Access bounds: read criterion text and selected intent notes, not full techniques
or examples. SKILL.md summarizes the thresholds; this is no conformance audit.
Combined WCAG-derived summaries stay below 250 words; no quotations used.

## Deployment decisions, not external standards

The brief establishes trailing-edge placement for the reported floating-filter
case, preservation of all tabs and money/status meanings, canonical app icons,
44px native touch targets, local-only size exceptions, funnel-only preference
where specified, common 320/390/480 widths and honest mock labels. Existing
component context matters. Design self-review adds no release or approval gate:
Nova's **visual-ui-release-qa** remains the separate actual-app release procedure.
