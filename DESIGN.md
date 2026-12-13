---
name: Rift SensAI
description: Real-time coaching overlay for League of Legends, styled as a box score.
colors:
  graphite-window: "#111213"
  graphite-raised: "#18191a"
  graphite-pressed: "#222324"
  bone-ink: "#f2f0eb"
  bone-ink-soft: "#d8d6d0"
  ash-mute: "#a7a6a1"
  ash-faint: "#8a8984"
  hairline: "#2a2a2b"
  hairline-strong: "#3a3a3b"
  tilt-amber: "#ffa53a"
  clutch-teal: "#00dec9"
  loss-red: "#ff5c70"
  win-green: "#6fd59a"
  trophy-gold: "#f3c66f"
typography:
  stat-hero:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1
    fontVariation: "'wdth' 62"
  stat:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1
    fontVariation: "'wdth' 62"
  window-title:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 800
    letterSpacing: "0.02em"
    fontVariation: "'wdth' 62"
  section-title:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    fontVariation: "'wdth' 100"
  body:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    fontVariation: "'wdth' 100"
  label:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.3
    fontVariation: "'wdth' 100"
rounded:
  tick: "2px"
  chip: "4px"
  control: "6px"
  card: "8px"
  pill: "99px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
components:
  button:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  button-hover:
    backgroundColor: "{colors.graphite-pressed}"
  button-primary:
    backgroundColor: "{colors.bone-ink}"
    textColor: "{colors.graphite-window}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  toggle:
    backgroundColor: "{colors.graphite-pressed}"
    textColor: "{colors.ash-mute}"
    rounded: "{rounded.pill}"
    padding: "6px 10px"
  toggle-on:
    textColor: "{colors.clutch-teal}"
  leak-card:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.card}"
    padding: "9px 10px 8px"
  input:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.control}"
  death-chip:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.bone-ink}"
    rounded: "{rounded.chip}"
    padding: "2px 7px"
---

# Design System: Rift SensAI

## Overview

**Creative North Star: "The Box Score"**

Every window reads like a sports box score: a dark sheet of big, narrow numbers, short labels, and hairline rules. The player looks once, gets the number, and goes back to the game. Decoration that doesn't carry a fact has no place on the sheet. That holds for glows, gradients, gold header bars and all-caps monospace labels, which the previous neon-HUD look relied on and which this system rejects.

The meaning lives in two signal colors and nothing else. **Tilt Amber** says *it happened again*; **Clutch Teal** says *you did it right*. Everything else is warm graphite and bone-white ink, so the two signals stand out from across the screen. Depth comes from layered tones, with slightly lighter graphite for each nested surface, not from shadows inside the window.

One type family, Archivo, does all the work. Its narrow width (`wdth` 62) is for numbers and window titles, so big stats fit in tight cards. The normal width (`wdth` 100) is for sentences.

**Key Characteristics:**
- Warm graphite (not navy) with bone-white ink.
- Two signal colors with fixed meaning: amber = again, teal = clean.
- Archivo only: narrow for numbers, normal for words.
- Hairline rules and tonal steps instead of boxes and shadows.
- Sentence case everywhere; nothing smaller than 12px.

## Colors

A near-monochrome graphite sheet, with two signal colors that each mean exactly one thing.

### Signal
- **Tilt Amber** (#ffa53a): the leak *happened again* last game, a goal was missed, or something is stale and needs a refresh. It appears on a leak card's top bar, rank and stat, on a peak death phase, and on a swap hover.
- **Clutch Teal** (#00dec9): *done right*, clean, or on. It covers clean leak cards, the habit drill, the "Good at" read, active toggles, links and focus rings.

### Outcome
- **Loss Red** (#ff5c70): losses, deaths and bad win rates (for example the top cause of death and a bad champion win rate).
- **Win Green** (#6fd59a): good win rates in the champion pool.

### Neutral
- **Graphite Window** (#111213): the window surface. Panels draw it at 0.96–0.97 opacity so the overlay sits over the game.
- **Graphite Raised** (#18191a): one step up, for rows, inputs, recommendation cards and fit boxes.
- **Graphite Pressed** (#222324): two steps up, for hover and pressed states.
- **Bone Ink** (#f2f0eb): primary text and big numbers. **Bone Ink Soft** (#d8d6d0) is for secondary prose such as tips and "why" lines.
- **Ash Mute** (#a7a6a1): labels and sublines. **Ash Faint** (#8a8984): footnotes and placeholders; the quietest text that still passes AA (5:1 on Graphite Raised).
- **Hairline** (#2a2a2b) and **Hairline Strong** (#3a3a3b): rules, dividers and control borders.

### Legacy
- **Trophy Gold** (#f3c66f): brand accent left over from the earlier look. Many windows still use `var(--gold)` where they mean "again" or "warning". New work uses Tilt Amber for that meaning, and gold usages should move to amber as each window is touched.

### Named Rules
**The Two Signals Rule.** Amber and teal are never decoration. If something is amber, it happened again; if it's teal, it was done right. If a color doesn't carry one of those two meanings, the element stays graphite and ink.

**The Never-Color-Alone Rule.** Every amber or teal state also has a word or number ("Again", "Clean ✓", a count). A player who can't tell the two colors apart still gets the message.

## Typography

**Font:** Archivo (variable: `wdth` 62–125, `wght` 400–900), falling back to Segoe UI and then system-ui. It's a grotesque that compresses well, which lets one family cover both the numbers and the text.

### Hierarchy
- **Stat Hero** (800, 28px, line-height 1, `wdth` 62): the headline stat on a leak card. Larger sheets go up to 84px for single hero numbers.
- **Stat** (800, 18–26px, `wdth` 62): numbers in the numbers strip, win rates, the record.
- **Window Title** (800, 15px, 0.02em tracking, `wdth` 62): window and header labels, in sentence case.
- **Section Title** (700, 15px): panel heads such as "How you die" or "Champion pool", optionally followed by a 12–13px muted note.
- **Body** (400, 14–15px, line-height 1.45): analysis prose and descriptions.
- **Label** (600–700, 12–13px): sublines, states, chips and drill badges. 12px is the floor.

### Named Rules
**The Narrow Numbers Rule.** Numbers use `.nar` (`wdth` 62); sentences never do.

**The No Tiny Caps Rule.** No all-caps monospace labels and no text below 12px. Labels are sentence case.

## Layout

These are dense, fixed-size desktop windows, not a responsive web page. Trends is sized to fit the whole board on a 1080p screen without scrolling (its padding is 12px 20px 14px).
- **Grids:** content sits on CSS grids with `minmax(0, 1fr)` columns, so long names truncate instead of widening the window. Trends stacks five leak cards, a 4-up numbers strip, two columns of panels, and a full-width recommendations band.
- **Spacing:** 4 / 8 / 12 / 20px, with 8px gaps between cards and 10–12px between sections.
- **Narrow windows:** below about 760px, multi-column groups collapse to a single column.
- **Window edges:** windows keep breathing room from their frame (about 18–20px of horizontal padding).

## Elevation & Depth

Depth comes from **layered tones**: Graphite Window → Raised → Pressed, plus a 9% color tint on leak cards (`color-mix` of the card color into #161718). Nothing inside a window has a shadow.

**Shadow Vocabulary**
- `0 10px 40px rgba(0, 0, 0, 0.55)`: the window itself, only to separate the overlay from the game behind it.

**The One Shadow Rule.** Only the window casts a shadow. Inside it, surfaces separate by tone and hairline rules.

## Shapes

Shapes are quiet and squared off. Death-timing ticks use 2px corners, chips and champion icons 4px, buttons and inputs 6px, cards 8px, and toggles are full pills (99px). Borders are 1px hairlines. Leak cards add a 3px top bar in their signal color, and recommendation cards a 2px teal-tinted top bar.

## Components

### Buttons
Buttons are plain and quiet.
- **Default:** Graphite Raised background, Hairline Strong border, 6px radius, 8×12 padding, 14px/600 text. On hover the background moves to Graphite Pressed.
- **Primary:** Bone Ink background with graphite text; hover is pure white.
- **AI action:** a small teal-tinted variant (12px). It turns amber when the data is stale.
- **Disabled:** 0.6 opacity.

### Toggles
Pill switches whose text says ON, OFF or AUTO.
- **Off:** Graphite Pressed with muted text.
- **On:** a 14% teal fill with teal text and border.
- **Focus:** a 2px teal outline offset by 2px. Every button, select and input uses the same focus ring.

### Leak Card (signature)
The five cards at the top of Trends:
- The card color `--c` is Tilt Amber (it happened again), Clutch Teal (clean) or #6e6d68 (no data).
- **Anatomy, top to bottom:** the rank and an optional Drill badge in signal color, the narrow stat, the title, a muted subline, a tip, and a state line ("Again" or "Clean").
- **Surface:** a 9% tint of the card color, a 28% border, and the 3px top bar.

### Recommendation Card
Graphite Raised with a teal-tinted top bar. It shows the champion icon (30px), name, role, a teal tag and a "why" line. Hovering a card that can be swapped turns its top bar and its "skip" hint amber.

### Inputs
Graphite Raised, Hairline Strong border, 6px radius, 14px text. Range sliders use a teal accent.

### Tabs
Text-only tabs: muted 15px/500 labels; the active tab is ink, weight 600, with a 2px ink underline.

### Death Chip
A neutral chip (12.5px, 4px radius, hairline border) listing auto-tagged deaths in an expanded match.

## Do's and Don'ts

### Do:
- **Do** use Tilt Amber (#ffa53a) only to mean "happened again / missed" and Clutch Teal (#00dec9) only to mean "done right / on".
- **Do** pair every signal color with a word or number.
- **Do** set numbers in Archivo at `wdth` 62 and sentences at `wdth` 100.
- **Do** separate surfaces with the graphite tone steps (#111213 → #18191a → #222324) and 1px hairlines.
- **Do** use `minmax(0, 1fr)` grid columns so content truncates instead of widening a window.
- **Do** keep in-game windows to one fact per element, readable at a glance.

### Don't:
- **Don't** add glows, neon gradients, gold header bars, or shadows inside a window.
- **Don't** use all-caps monospace labels or any text under 12px.
- **Don't** use teal or amber as decoration or "brand" color.
- **Don't** use `var(--gold)` for new warning states; use Tilt Amber.
- **Don't** bring back navy backgrounds or the Outfit and JetBrains Mono fonts from the old look.
