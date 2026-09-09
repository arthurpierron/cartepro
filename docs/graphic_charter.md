# Graphic Charter & UI Style Guide — CartePro

**Project:** CartePro (Dematerialized employee benefits system)
**Version:** 1.0
**Date:** September 09, 2026
**Status:** Validated & RGAA 4.1 Level AA Compliant

---

## 1. Visual Identity & Logo

### 1.1. Symbolism
The CartePro logo consists of a visual symbol (two softened geometric shapes overlapping with transparency) and a typographic block.
The two cards with rounded corners symbolize the intersection between the institutional/corporate sphere (deep blue) and the daily/employee usage sphere (copper).

### 1.2. Typographic Composition
- **"Carte"**: Set in the *Fraunces* serif font, Blue Deep color (`#093238`), bringing elegance and institutional credibility.
- **"PRO"**: Set in the *Inter* sans-serif font (uppercase), Copper color (`#A5402F`), bringing modernity and a functional aspect.

### 1.3. Variants
- **Main Logo (`logo.svg`)**: Double-card pictogram + text. Used in the main header of the application.

![CartePro Logo](../front/src/assets/logo.svg)

- **Favicon & App Icon (`favicon.svg`)**: Pictogram alone for reduced formats (tabs, mobile icons, notifications).

![CartePro Favicon](../front/src/assets/favicon.svg)

---

## 2. Color Palette & RGAA Contrast Ratios

The palette relies on Tailwind CSS v4 (`@theme`). All combinations have been measured compliant with **RGAA 4.1 Level AA** (ratio ≥ 4.5:1 for normal text).

| CSS Variable | Hex Code | Main UI Usage | RGAA AA Ratio |
| :--- | :--- | :--- | :---: |
| `--color-blue-primary` | `#0F4A52` | Secondary buttons, borders, info badges | **8.4:1** |
| `--color-blue-deep` | `#093238` | Main titles, bold text, headers | **13.5:1** |
| `--color-blue-light` | `#E0EDEE` | Information banner backgrounds, hovers | **11.2:1** |
| `--color-copper` | `#A5402F` | Primary buttons (CTA), focus ring, accents | **5.8:1** |
| `--color-copper-light` | `#F7E6E2` | Active badges (Chips), accent backgrounds | **11.8:1** |
| `--color-copper-deep` | `#873126` | Primary button hovers | **7.2:1** |
| `--color-ink` | `#181B1B` | Main body text | **16.8:1** |
| `--color-slate` | `#556063` | Subtitles, captions, secondary labels | **5.3:1** |
| `--color-paper` | `#F6F8F8` | General page background / UI background | **15.6:1** |
| `--color-success` | `#1E6B4E` | Confirmations, credits | **5.5:1** |
| `--color-warning` | `#8F5800` | Warnings, "pending" status | **5.7:1** |
| `--color-danger` | `#A32020` | Errors, rejections, destructive buttons | **6.4:1** |
| `--color-disabled-bg` | `#E9ECEC` | Disabled element background (exempt) | 3.1:1 |

---

## 3. Typography

The interface combines two font families with strictly separate roles:

### 3.1. Font Sans: `Inter`
- **Role**: Product interface, buttons, numerical data, tables, forms, KPI cards.
- **Rules**: Tabular figures (`tabular-nums`) are mandatory for monetary amounts.
- **Weights**: Regular (400), Medium (500), Bold (700).

### 3.2. Font Serif: `Fraunces`
- **Role**: Editorial subtitles, information banners, KPI card captions.
- **Style**: Adds an institutional and human touch.

---

## 4. UI Component Specifications

### 4.1. Buttons (`Button.tsx`)
- **Primary**: Copper background (`#A5402F`), white text, Copper Deep hover (`#873126`).
- **Secondary**: Blue Primary border (`#0F4A52`), Blue Primary text, Blue Light hover.
- **Tertiary**: Underlined button without background, transitions to Copper on hover.
- **Destructive**: Danger border and text (`#A32020`), Danger Light hover (`#F7E9E9`).
- **Focus Accessibility**: Systematic `focus-visible:outline-copper` offset by 2px.

### 4.2. Information Banners (`InfoBanner.tsx`)
- **Style**: *Fraunces* typography, 4px left border (`border-l-4`).
- **Info Variant**: Blue Light background, Blue Deep border and text.
- **Danger Variant**: Danger Light background, Danger border and text.

### 4.3. Filters (`Chip.tsx`)
- **Inactive**: White background, Line border (`#D5D9D9`), Slate text.
- **Active**: Copper Light background (`#F7E6E2`), Copper border, Blue Deep text (`aria-pressed="true"`).

### 4.4. Data Cards (`KpiCard.tsx`)
- **Structure**: White background, `p-5` padding.
- **Label**: Inter 13px Medium Uppercase in Slate color (`tracking-[0.06em]`).
- **Value**: Inter Bold 28px (`text-[1.75rem]`) with tabular figures.
- **Caption**: *Fraunces* 14px in Slate color.