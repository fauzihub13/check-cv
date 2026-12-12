---
version: alpha
name: Finetune
description: A crisp, light corporate marketing system with a strong red accent, minimalist hierarchy, and generous whitespace.
colors:
  primary: "#f15f57"
  primary-60: "#eb1f1480"
  secondary: "#f4f4f5"
  tertiary: "#e0e2eb"
  neutral: "#f9fafb"
  surface: "#ffffff"
  on-surface: "#0a0a0a"
  text: "#61677a"
  border: "#e5e7eb"
  muted-border: "#dfe3ea"
  error: "#eb1f14"
typography:
  headline-display:
    fontFamily: Geist
    fontSize: 64px
    fontWeight: 500
    lineHeight: 70.4px
    letterSpacing: -0.06em
  headline-lg:
    fontFamily: Geist
    fontSize: 45px
    fontWeight: 500
    lineHeight: 56px
    letterSpacing: -0.062em
  headline-md:
    fontFamily: Geist
    fontSize: 32px
    fontWeight: 500
    lineHeight: 38px
    letterSpacing: -0.011em
  headline-sm:
    fontFamily: Geist
    fontSize: 23px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0em
  body-lg:
    fontFamily: Geist
    fontSize: 18px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: 400
    lineHeight: 23.2px
    letterSpacing: -0.01em
  body-sm:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: -0.005em
  label-lg:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0em
  label-md:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0em
  label-sm:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.02em
  mono-xs:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0em
rounded:
  none: 0px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px
spacing:
  xs: 10px
  sm: 18px
  md: 28px
  lg: 40px
  xl: 80px
  gutter: 24px
  section: 96px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.md}"
    padding: 10px 20px
    height: 48px
  button-primary-hover:
    backgroundColor: "{colors.error}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.md}"
    padding: 10px 20px
    height: 48px
  button-tertiary:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 0px
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 10px 14px
  chip:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.text}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 6px 10px
---

# Finetune

## Overview
Finetune presents itself as a confident, senior-led digital studio: modern, efficient, and business-focused rather than flashy. The visual tone is light and spacious, with a strong emphasis on clarity, credibility, and conversion-oriented calls to action. It feels professional and slightly editorial, using large type and restrained color to keep attention on the message.

## Colors
- **Primary (#f15f57):** A warm coral-red used for the main brand accent, especially primary actions like “Send a brief.” It signals urgency and energy without feeling harsh.
- **Secondary (#f4f4f5):** A soft neutral gray used for secondary button fills and subtle UI surfaces. It supports contrast while keeping the interface calm.
- **Tertiary (#e0e2eb):** A light border gray used for dividers, button outlines, and low-emphasis separation. It helps structure the layout without adding visual weight.
- **Neutral (#f9fafb):** The main page background, an airy near-white that preserves the spacious, premium feel.
- **Surface (#ffffff):** Pure white for content cards and UI elements that need maximum contrast against the background.
- **On-surface (#0a0a0a):** Deep near-black used for headlines, logos, and core text. It gives the site its crisp, high-contrast editorial look.
- **Text (#61677a):** A muted slate tone for body copy and supporting content. It softens the hierarchy beneath the headlines.
- **Border (#e5e7eb):** The default divider and card border color, used for grids and containers.
- **Muted-border (#dfe3ea):** A slightly cooler, quieter border tone for subtle separations and form fields.
- **Error (#eb1f14):** A vivid red derived from the brand accent family, suitable for hover states, alerts, or destructive feedback.

## Typography
Geist is the core type family throughout the interface, with a clean geometric structure and modern corporate tone. Headlines use medium weight to feel authoritative without becoming heavy, and the large display scale creates a strong landing-page hierarchy.

The heading system is deliberately tight in tracking: `headline-display` and `headline-lg` use strong negative letter-spacing to make large copy feel compact and premium. Body text is lighter in weight, with comfortable line height and slightly reduced letter-spacing for readability across long marketing paragraphs.

Labels and buttons rely on `label-lg` and `label-md`, which are crisp and compact enough for navigation and CTAs. Small metadata text can use `label-sm` or `mono-xs` where a technical or utility tone is needed. Uppercase treatment is minimal; emphasis comes more from weight, spacing, and scale than from all-caps styling.

## Layout
The layout is built around a centered, fixed-max-width marketing container with broad outer whitespace on large screens. Sections are stacked vertically with clear separation, and the hero area gets the most breathing room to support the oversized headline.

Spacing follows a restrained rhythm: 10px, 18px, 28px, 40px, and 80px form the main ladder, with 96px used for full section separation. Cards, logo grids, and button groups use compact internal padding so the page can feel dense enough to communicate substance while still reading as spacious.

Grid and divider usage are highly structured, especially in the trust/logo area, where thin borders and equal columns create order and credibility. Navigation spacing is even and horizontal, with the CTA intentionally isolated at the far right for prominence.

## Elevation & Depth
The system is mostly flat, relying on contrast, borders, and whitespace instead of heavy layering. Depth is introduced sparingly through subtle shadows on interactive elements, especially buttons, so the interface feels polished without becoming glossy.

Cards and content blocks use light borders rather than pronounced elevation. This keeps the brand grounded and B2B-focused, while preserving a clean, almost brochure-like clarity. Shadows should remain soft and minimal when used at all.

## Shapes
The shape language is modest and friendly, with 6px corners as the default interactive radius. Buttons and inputs feel intentionally approachable rather than pill-shaped, while cards can expand to 8px or 12px for slightly softer framing.

Overall, the system favors practical roundedness over decorative curves. The result is sharp enough for enterprise credibility, but softened just enough to feel current.

## Components
Buttons are the most expressive component in the system. `button-primary` uses the coral red fill, white text, 6px rounding, and compact 10px 20px padding with a 48px height. It should remain the dominant CTA style. `button-secondary` uses the pale neutral fill with dark text and the same sizing, serving as the supporting action. `button-tertiary` is text-only and should be reserved for low-emphasis actions, inline links, or navigation-like affordances. Hover states should stay subtle; if anything intensifies, it should be color or border tone rather than motion-heavy effects.

Cards should use the `card` treatment: light background, 1px border, 16px padding, and minimal shadow. They are meant for trust logos, content previews, and modular information blocks, not for dramatic elevation. Keep card internals clean and aligned, with strong use of whitespace.

Inputs should mirror the button radius and border clarity: 6px corners, light borders, and enough internal padding for touch comfort. Focus states should be visible through contrast or border color shifts rather than elaborate glow effects.

Chips and small tags should be understated, using the neutral background, muted text, and full pill rounding. They are best for metadata, filters, or short status labels. Link-style elements should stay plain and dark, with no underline-heavy styling unless interaction clarity requires it.

## Do's and Don'ts
- Do keep the interface bright, airy, and highly legible.
- Do use the coral primary color only for key actions and attention points.
- Do maintain large headline sizes and strong hierarchy on landing sections.
- Do use subtle borders and restrained shadows instead of heavy depth effects.
- Don't introduce saturated secondary brand colors that compete with the primary red.
- Don't make buttons overly pill-shaped or overly tall; keep them compact and efficient.
- Don't crowd sections with dense spacing or narrow line lengths.
- Don't replace the Geist voice with decorative, high-contrast serif styling.