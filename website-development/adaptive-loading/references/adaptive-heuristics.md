# Adaptive Loading Heuristics & Device Tier Specifications

This reference document provides technical specifications, browser API details, and the Core Web Vitals each adaptation affects when implementing Adaptive Loading on websites.

---

## 1. Device Tier Classification Heuristics

To make adaptive decisions easy and maintainable, devices should be grouped into three coarse tiers based on hardware and connection constraints.

```
                    ┌─────────────────────────┐
                    │  Environment Inputs     │
                    │  (Network & Hardware)   │
                    └────────────┬────────────┘
                                 │
                   ┌─────────────┴─────────────┐
                   │  Is Data Saver Active?    ├─────── Yes ──────► [ LOW TIER ]
                   │  (SaveData / Media Query) │                    (Data-Saver Profile)
                   └─────────────┬─────────────┘
                                 │ No
                   ┌─────────────┴─────────────┐
                   │   Is Connection Speed     ├─────── Yes ──────► [ LOW TIER ]
                   │   Slow? (Slow-2G/2G/3G)   │                    (Slow-Network Profile)
                   └─────────────┬─────────────┘
                                 │ No
                   ┌─────────────┴─────────────┐
                   │  Is Hardware Constrained? ├─────── Yes ──────► [ LOW TIER ]
                   │  (Memory <= 2G, Core <= 2)│                    (Constrained Profile)
                   └─────────────┬─────────────┘
                                 │ No
                   ┌─────────────┴─────────────┐
                   │   Is Hardware Mid-Tier?   ├─────── Yes ──────► [ MEDIUM TIER ]
                   │  (Memory <= 4G, Core <= 4)│                    (Mid-Range Profile)
                   └─────────────┬─────────────┘
                                 │ No
                                 ▼
                           [ HIGH TIER ]
                         (Premium Profile)
```

### Low-Tier (Constrained / Economical)
- **Primary Characteristics:** Very low-performance CPU/GPU, extremely limited system memory (RAM), or restricted/slow internet.
- **Trigger Conditions:**
  - `navigator.connection.saveData === true` OR
  - Media query `(prefers-reduced-data: reduce)` matches OR
  - `navigator.connection.effectiveType` is `'slow-2g'`, `'2g'`, or `'3g'` OR
  - `navigator.deviceMemory <= 2` OR
  - `navigator.hardwareConcurrency <= 2`
- **Development Policy:** Minimalist script execution, no background transfers, purely static layouts, zero speculative asset fetching.

### Medium-Tier (Standard / Mid-Range)
- **Primary Characteristics:** Moderate processor and GPU capabilities, sufficient RAM for normal usage, but prone to execution delays on complex canvas renderings or intensive interactive animations.
- **Trigger Conditions:**
  - `navigator.deviceMemory === 4` OR
  - `navigator.hardwareConcurrency === 4` (while on 4G connections and without active data-saver preference).
- **Development Policy:** Solid layout styling, smooth CSS-driven animations, limited background speculative loads (maximum 1 high-probability route), load 2D graphics but scale down WebGL or massive particle engines.

### High-Tier (Premium / Advanced)
- **Primary Characteristics:** Multi-core processors, plentiful RAM, fast unmetered networks (broadband, Wi-Fi, premium 4G/5G).
- **Trigger Conditions:**
  - `navigator.deviceMemory > 4` AND
  - `navigator.hardwareConcurrency > 4` AND
  - `effectiveType === '4g'` (or unmetered connection profile).
- **Development Policy:** Full rich feature set enabled, autoplay background loops, high-definition assets, advanced speculative prefetching/prerendering, immersive WebGL/3D canvases, maximum fidelity.

---

## 2. Browser APIs & Compatibility Specifications

Because several adaptive loading APIs are non-standard or exclusive to Chromium, your implementations must understand how individual browsers report or restrict access to these properties.

| API / Feature | Chromium (Chrome, Edge, Opera, Brave) | Mozilla Firefox | Apple Safari (iOS & macOS) | Safe Fallback Value |
| :--- | :--- | :--- | :--- | :--- |
| **`navigator.connection`** | Full Support (Includes `effectiveType`, `saveData`, `rtt`, `downlink`) | No Support (Returns `undefined`) | No Support (Returns `undefined`) | Fall back to standard `4g` profile; assume data-saver is `false`. |
| **`navigator.deviceMemory`**| Supported (coarse power-of-2 buckets clamped to a fixed range, to limit fingerprinting) | No Support (Returns `undefined`) | No Support (Returns `undefined`) | Fall back to `8` or `null`. Treat device as high-tier unless media queries say otherwise. |
| **`navigator.hardwareConcurrency`**| Full Support | Full Support (may be clamped) | Full Support (may be clamped to a lower value than the real core count) | Fall back to `4` cores. |
| **`(prefers-reduced-data)`**| Experimental, behind a flag; not enabled by default | Not supported | Not supported | Evaluates `false` everywhere by default today. Query it for forward compatibility, but rely on `saveData`. |
| **`(prefers-reduced-motion)`**| Full Support | Full Support | Full Support | Fall back to `false`. |

---

## 3. Core Web Vitals Correlation

Adaptive Loading directly affects critical Core Web Vitals (CWV) metrics, particularly for users on mobile hardware or poor cell networks.

### Largest Contentful Paint (LCP)
- **How it's improved:** By dynamically swapping a background hero video with a lightweight poster image, you avoid downloading the video during the initial render phase. The main hero content and LCP image then load without competing with the video for bandwidth.
- **Target Impact:** On slow connections, skipping the video can cut LCP substantially, since a hero video is often the largest asset on the page. Measure the change with field data and throttled lab runs; the size of the gain depends on your assets.

### Interaction to Next Paint (INP) & Total Blocking Time (TBT)
- **How it's improved:** If the device has low memory (< 2GB) or fewer CPU cores (< 2), skipping WebGL canvas scene rendering, particle calculations, or heavy DOM manipulations prevents the main thread from locking up.
- **Target Impact:** Reduces "Long Tasks" (any task exceeding 50ms) during user click or scroll interactions, which lowers TBT and helps keep INP within the "Good" range (200ms or less). Verify under CPU throttling emulation and with field INP data.

### Cumulative Layout Shift (CLS)
- **How it's improved:** Swapping elements can cause layout shifts if the container sizes are not matched. When using adaptive component rendering:
  1. Define explicit layout wrappers with `aspect-ratio` or defined `width` and `height`.
  2. Maintain identical container dimensions regardless of whether it renders a video or a static poster, so the swap itself causes no layout shift.
