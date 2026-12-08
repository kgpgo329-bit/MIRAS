---
name: "MIRAS | مِراس Design System"
description: "Modern minimalist, high-trust Arabic EdTech design system for cooperative training management and AI academic reporting."
---

## Overview

**MIRAS | مِراس** is a mobile-first Arabic EdTech companion designed for university students undergoing cooperative training (التدريب التعاوني). The visual direction is **Modern Minimalist** and **Clean UI**: calm, structured, and free of clutter. Every surface prioritizes readability, generous whitespace, and clear visual hierarchy so students can log attendance, document daily tasks, and transform real records into academic reports with **مِراس AI** without friction.

The interface is strictly **Arabic-first and RTL (`dir="rtl"`)**, pairing deep navy authority with calm turquoise clarity, an off-white canvas, and restrained semantic accents for completion and alerts.

## Colors

The palette balances institutional trust with calm daily usability:

- **Primary (Dark Navy):** Anchors primary actions, brand identity, and key headers with academic authority.
- **Secondary (Calm Turquoise):** Highlights active navigation states, **مِراس AI** intelligence cues, and progress indicators.
- **Surfaces (Off-White & Cool Gray):** Layered neutral surfaces (`surface`, `surface-container-lowest`, `surface-container-low`) separate content cleanly without heavy shadows or visual noise.
- **Semantic Status (Calm Green & Light Orange):** Reserved strictly for meaningful states — calm green for completed tasks, verified attendance, and progress milestones; light orange for training reminders, pending submissions, and late/absence alerts.

```yaml
colors:
  success: "#1B7A56"
  on-success: "#FFFFFF"
  success-container: "#E2F4EC"
  on-success-container: "#0D4B33"
  warning: "#B86214"
  on-warning: "#0A0A0A"
  warning-container: "#FFF0E0"
  on-warning-container: "#6E3806"
  light:
    primary: "#13294B"
    on-primary: "#FFFFFF"
    primary-container: "#D7E3FF"
    on-primary-container: "#021B3D"
    secondary: "#0F7A76"
    on-secondary: "#FFFFFF"
    secondary-container: "#D2F4F2"
    on-secondary-container: "#003735"
    tertiary: "#4B5F84"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#ECF0FF"
    on-tertiary-container: "#1B3053"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#410002"
    background: "#F5F7FA"
    on-background: "#191C1E"
    surface: "#F5F7FA"
    surface-dim: "#D8DADD"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF2F6"
    surface-container: "#E8ECF1"
    surface-container-high: "#E0E4EA"
    surface-container-highest: "#D8DCE3"
    on-surface: "#191C1E"
    surface-variant: "#E1E2EB"
    on-surface-variant: "#44474E"
    outline: "#74777F"
    outline-variant: "#D0D5DD"
    inverse-surface: "#2D3133"
    inverse-on-surface: "#EFF1F4"
    inverse-primary: "#B2C7F1"
  dark:
    primary: "#B2C7F1"
    on-primary: "#1B3053"
    primary-container: "#13294B"
    on-primary-container: "#D7E3FF"
    secondary: "#70D7D2"
    on-secondary: "#003735"
    secondary-container: "#00504D"
    on-secondary-container: "#B0FFFA"
    tertiary: "#97ACD5"
    on-tertiary: "#1B3053"
    tertiary-container: "#33476A"
    on-tertiary-container: "#ECF0FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101416"
    on-background: "#E0E3E6"
    surface: "#101416"
    surface-dim: "#101416"
    surface-bright: "#363A3C"
    surface-container-lowest: "#0B0F11"
    surface-container-low: "#191C1E"
    surface-container: "#1D2022"
    surface-container-high: "#272A2D"
    surface-container-highest: "#323538"
    on-surface: "#E0E3E6"
    surface-variant: "#44474E"
    on-surface-variant: "#C4C6CF"
    outline: "#8E9099"
    outline-variant: "#44474E"
    inverse-surface: "#E0E3E6"
    inverse-on-surface: "#2D3133"
    inverse-primary: "#4B5F84"
```

## Typography

**IBM Plex Sans Arabic** serves as the unified Arabic and Latin typeface across all headings, body copy, and UI labels, delivering crisp geometric legibility, balanced diacritics, and effortless scanning in dense schedules and academic reports. All metrics, percentages, and timestamps use `tabular-nums` for vertical alignment.

```yaml
typography:
  display-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: 0px
  display-lg-mobile:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0px
```

## Layout & Spacing

The application is designed **Mobile-First (390px viewport)** with full **RTL (`dir="rtl"`)** alignment. A strict `4px` base grid governs all spacing, using `20px` horizontal page margins and `16px` vertical rhythm between major sections. Persistent bottom navigation anchors the three core destinations (`الرئيسية`, `الحضور`, `المهام`) while task flows and detail views use a focused single-column layout with a contextual back header.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** (`surface` at `#F5F7FA` beneath `surface-container-lowest` at `#FFFFFF` and `surface-container-low` at `#EFF2F6`) paired with crisp `1px` `outline-variant` borders. Heavy drop shadows, decorative gradients, and glassmorphism blurs are strictly avoided to keep the reading experience calm and distraction-free.

## Shapes

Generous, friendly architectural corners soften the structured academic layout: `12px` for inputs and small cards, `16px`–`20px` for primary content containers, and `full` (`9999px`) for status chips, progress bars, and pill actions.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel crisp, immediate, and purposeful. Button presses and tab switches respond in `120ms`, while drawers, modals, and AI report generation transitions settle smoothly over `220ms`. Nothing loops purely for decoration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Encouraging, structured, and academically credible — clear Arabic without jargon or filler.
- **Action Labels:** Verb-first Arabic labels naming the exact outcome (e.g., `تسجيل الحضور`, `حفظ المهمة`, `إنشاء التقرير بالذكاء الاصطناعي`, `تصدير PDF`).
- **AI Integrity:** **مِراس AI** transforms only the student's actual logged tasks and skills into formal academic phrasing and never fabricates unrecorded tasks or achievements.
- **States & Numbers:** Every list supports clear empty, success, and alert states. Hours, percentages, and dates use consistent Arabic/Western numerals with `tabular-nums` (`142 / 240 ساعة`، `59%`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
