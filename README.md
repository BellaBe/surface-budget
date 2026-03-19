# Surface Budget Engine

A deterministic text constraint solver for UI surfaces. Converts container specs + font metrics into hard character budgets. If the writer respects the budget, the text fits. Guaranteed.

## The Problem

Every UI component — card, hero, modal, toast, pricing tier — is a fixed-size container with text inside it. Today, the workflow is:

1. Designer specifies a card at 320×280px
2. Writer produces copy
3. Copy doesn't fit → truncation, overflow, or awkward line breaks
4. Back-and-forth until it looks right
5. Repeat for every breakpoint

This fails because **text is a physical object on screen**. A 14px Inter character is 7px wide. A 320px card with 24px padding has 272px of inner width, which fits exactly 38 characters per line. None of this is subjective — it's arithmetic. But no tool computes it.

Design tools (Figma, Storybook) are visual-first and non-deterministic. They show you what text looks like *after* you've written it. They don't tell you *before* writing how many characters will fit.

## The Solution

Surface Budget sits between the layout and the writer. It takes physical specs as input and outputs character budgets as constraints:

```
Container (320×280, padding 24, gap 12)
  + Typography (Inter 14px, line-height 1.5)
  + Layout (vertical, 3 slots)
  ─────────────────────────────────
  → title: max 60 chars, 10 words, 2 lines (30 cpl)
  → body:  max 190 chars, 31 words, 5 lines (38 cpl)
  → cta:   max 38 chars, 6 words, 1 line
```

The writer receives these constraints. The text fits. No iteration.

## What It Does

### Core Engine

**Budget Calculator** — any rectangular UI region with dimensions, padding, gap, and typography becomes a set of hard character/word/line limits per text element. Pure math from font metrics.

**Layout Solver** — supports vertical (stack) and horizontal (row) layouts. Slots can be:
- **Fixed** — gets exactly N lines (titles, CTAs, prices)
- **Flex** — gets remaining space after fixed slots are allocated (body, description)
- **Hug** — shrinks to content minimum (badges, action labels)

**Reservation System** — non-text elements (icons, avatars, images) consume space before text slots are computed. An icon reservation of 40px height means 40px less for text. Change the icon size and the text budget recomputes.

**Two-Pass Flex Solver** — flex slots have min/max line constraints. Pass 1 locks any slot that would exceed its bounds under equal distribution, subtracts its allocation. Pass 2 redistributes the remainder. Iterates until stable. Same pattern as CSS flex with min-height/max-height clamping.

### Text Measurement

**Canvas measureText** — measures actual average character width per font/size combination using a frequency-weighted English reference string. Cached per font+size pair. Falls back to heuristic ratios if canvas is unavailable. Closes character width estimation error from 5–15% (v1 constant ratios) to under 2%.

**Word-Boundary Line Wrapping** — greedy word-wrap simulator that splits on spaces and accumulates words until the next word exceeds container width. Uses per-word canvas measurement. Matches browser wrapping behavior instead of naive `ceil(length / charsPerLine)`.

### Responsive Breakpoints

Computes budgets at mobile (320px), tablet (768px), and desktop (1200px) by scaling the surface width to fit each viewport. Outputs the **tightest budget** across all breakpoints per slot. The writer receives the tightest constraint — if it fits mobile, it fits everywhere.

### Density Validation

Post-generation text quality checker. Three categories:

- **Filler** — "it's worth noting," "as you might expect," "in order to" → delete entirely
- **Hedge words** — "somewhat," "relatively," "essentially" → replace with specific measurement or delete
- **Inflated adjectives** — "powerful," "robust," "seamless," "cutting-edge" → replace with evidence

Returns a per-slot fit status (chars/words/lines within budget) plus density issues with actionable fix suggestions.

### Visual Components

**Lucide Icons** — 50+ icons in a registry. Two integration points: reservations (card icon, toast checkmark, stat activity indicator) and slot prefix icons (hero CTA rocket, modal title alert triangle). Icon width is subtracted from available text width before budget computation.

**Image Placeholders** — gradient-fill placeholders with configurable width, height, and border radius. Used for illustration reservations (empty state) and avatar placeholders (testimonial).

**Slot Variants** — seven rendering modes that control how text appears in the preview:
- `text` — default paragraph
- `heading` — semantic heading (same rendering, different intent)
- `button` — renders as actual button with background, padding, border radius. Supports custom bgColor and ghost/outline style
- `badge` — pill shape, uppercase, accent tint background
- `price` — large weight, tight letter-spacing, no wrapping
- `link` — accent color with auto-appended chevron arrow
- `label` — muted color for secondary information

**Alignment** — per-slot `alignX` (start/center/end) and `alignY` (start/center/end). Surface-level `alignItems` and `justifyContent` control overall container alignment.

### Utilization Analysis

**Context-Aware Ranges** — each surface type has an ideal utilization range. A hero at 65% is "Breathing" (ideal: 50–80%). A toast at 65% is "Under-utilized" (ideal: 85–100%). The utilization bar shows ideal range markers.

| Surface | Ideal Range | Label |
|---------|------------|-------|
| Card | 80–100% | Dense |
| Hero | 50–80% | Breathing |
| Modal | 75–95% | Structured |
| Toast | 85–100% | Compact |
| Tooltip | 70–100% | Tight |
| Banner | 85–100% | Compact |
| Pricing Card | 75–95% | Balanced |
| Testimonial | 65–90% | Generous |
| Stat Card | 70–95% | Focused |
| Empty State | 55–80% | Spacious |

**Height Breakdown** — stacked bar showing per-element height contribution (slots, reservations, gaps, whitespace) with exact pixel values and percentages. When over-packed, the largest slot is flagged with a `←fix` marker and an actionable hint: *"body" uses 47% of height — reduce its font size, line count, or increase container height.*

### Writer Prompt Generation

Converts the computed layout into a structured constraint prompt for AI writers or human copywriters:

```
## Hard Constraints — Card (Feature / content card)
Layout: vertical | Inner: 272×232px

### Slot Budgets
- TITLE: max 60 chars, 10 words, 2 lines (30 cpl) [fixed/heading]
  Inter 18px/1.3 w600 | align: start/start
- BODY: max 190 chars, 31 words, 5 lines (38 cpl) [flex/text]
  Inter 14px/1.5 w400 | align: start/start
- CTA: max 38 chars, 6 words, 1 line (38 cpl) [fixed/link]
  Inter 14px/1.4 w500 | align: start/center

## Writing Rules
1. Front-load value — first 2 words must carry meaning
2. No filler, hedges, or inflated adjectives
3. Replace adjectives with evidence
4. Active voice only
5. CTA/button slots = action verb + immediate value
6. CHARACTER COUNTS ARE HARD LIMITS — overflow breaks layout
7. Badge variant = uppercase, max 2-3 words
8. Price variant = number + unit only, no prose
```

When responsive mode is on, the prompt uses the tightest cross-breakpoint budget and adds: *"Write to TIGHTEST budget — if it fits mobile, it fits everywhere."*

### JSON Export

Full machine-readable constraint object for programmatic integration:

```json
{
  "surface": "card",
  "version": 3,
  "layout": "vertical",
  "slots": {
    "title": {
      "budget": { "max_chars": 60, "max_words": 10, "max_lines": 2, "cpl": 30 },
      "sizing": "fixed",
      "variant": "heading",
      "typography": { "font": "Inter", "size_px": 18, "line_height": 1.3, "weight": 600 },
      "alignment": { "x": "start", "y": "start" }
    }
  },
  "reservations": [
    { "name": "icon", "type": "reservation", "icon": "zap", "shape": "rounded", "size": 40 }
  ],
  "utilization": { "value": 95.2, "status": "ideal", "label": "Dense" }
}
```

## Surface Types

14 built-in presets, each with realistic sample copy:

| Surface | Layout | Slots | Use Case |
|---------|--------|-------|----------|
| Card | vertical | title, body, cta + icon reservation | Feature cards, content cards |
| Hero | vertical | headline, subheadline, cta | Landing page hero sections |
| Modal | vertical | title, body, primary_action, secondary_action | Confirmation dialogs, alerts |
| Toast | horizontal | message, action + icon reservation | Notifications, status messages |
| Tooltip | vertical | body | Hover explanations |
| Banner | horizontal | message, cta + icon reservation | Announcement bars |
| Pricing Card | vertical | tier, price, description, cta | Pricing tier comparison |
| Testimonial | vertical | quote, name, role + avatar reservation | Customer quotes |
| Stat Card | vertical | number, label + icon reservation | Metric displays |
| Nav Item | horizontal | label + icon reservation | Navigation links |
| Sidebar Item | horizontal | label, badge + icon reservation | Sidebar navigation |
| Table Cell | vertical | content | Data table cells |
| Empty State | vertical | title, body, cta + image reservation | Empty placeholders |
| Footer Column | vertical | heading, links | Footer link groups |

Every preset is fully customizable — dimensions, padding, gap, per-slot typography, sizing mode, variant, alignment, icons, and reservation properties.

## Integration

### As a Design Tool

Open the interactive calculator, select a surface type, adjust dimensions and typography, see budgets update in real time. Copy the prompt tab output and give it to your writer.

### As a Constraint API

Import the Python engine and compute budgets programmatically:

```python
from text_budget_universal import card, compute_surface_budget, validate_surface

surface = card(width=320, height=280)
budget = compute_surface_budget(surface)

# Get constraints for writer
print(budget.to_json())

# Validate writer output
texts = {"title": "Deploy in 90 seconds", "body": "Push to main...", "cta": "Ship now"}
report = validate_surface(texts, budget)
print(report.summary)
```

### As LLM Pipeline Middleware

```
Surface preset → compute_surface_budget()
  → generate_writer_prompt(budget, context, tone)
  → LLM writes to budget
  → validate_surface() on output
  → Pass → ship
  → Fail → re-prompt with overflow delta
```

The writer never sees pixels. It sees character budgets. The computational layer guarantees physical fit.

### In Next.js

```jsx
// app/page.js
"use client";
import dynamic from "next/dynamic";

const SurfaceBudget = dynamic(
  () => import("../components/SurfaceBudget"),
  { ssr: false }  // canvas measureText needs DOM
);

export default function Home() {
  return <SurfaceBudget />;
}
```

## Architecture

```
┌─────────────────────────────────────────────┐
│  Surface Spec (preset or custom)            │
│  dims + padding + gap + layout direction    │
├─────────────────────────────────────────────┤
│  Children: Slots + Reservations             │
│  Each slot: typography + sizing + variant   │
│  Each reservation: size + icon/image        │
├─────────────────────────────────────────────┤
│  Engine: computeSurface()                   │
│  1. Subtract reservations from available H  │
│  2. Allocate fixed/hug slots               │
│  3. Two-pass flex solver for remainder     │
│  4. Per-slot: CPL × maxLines = budget      │
├─────────────────────────────────────────────┤
│  Output: SlotBudget per slot               │
│  max_chars, max_words, max_lines, cpl      │
├─────────────────────────────────────────────┤
│  Responsive: compute per breakpoint         │
│  → tightest = min across all breakpoints   │
├─────────────────────────────────────────────┤
│  Validation: text vs budget                 │
│  fits? + density issues + overflow delta    │
├─────────────────────────────────────────────┤
│  Outputs: prompt | JSON | visual preview    │
└─────────────────────────────────────────────┘
```


## Known Limitations

- **Character width accuracy** depends on canvas font loading. If the font hasn't loaded when measurement occurs, falls back to heuristic ratios.
- **No actual DOM validation**. This is a pre-render constraint compiler, not a post-render auditor. It guarantees budgets before writing; DOM measurement would validate after rendering.
- **No multi-language support**. The character width model is calibrated for Latin scripts. CJK (no word boundaries), RTL (mirrored padding), and variable-width scripts need additional handling.
- **No content-drives-layout mode**. The system assumes containers are known before copy is written. This is correct for product UI but not for editorial layouts where content determines container size.
- **Density checker is regex-based**. Catches obvious filler/hedges/inflation but cannot detect semantic redundancy, weak phrasing structure, or nuanced passive voice. Upgrade path: two-tier system with regex pre-filter + LLM deep analysis.

## Files

```
surface-budget-nextjs/           # Next.js project
  app/globals.css
  app/layout.js
  app/page.js
  components/SurfaceBudget.jsx   # v3 component
```