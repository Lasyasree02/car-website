/**
 * SREE — Site Configuration
 * Tune section heights, scroll chapter ranges, frame counts, frame paths,
 * dismantle callout positions, and vehicle lineup data here.
 */

window.SREE_CONFIG = {
  // Section heights (applied to CSS custom properties on boot)
  heights: {
    hero: "600vh",
    statement: "100vh",
    dismantle: "350vh",
    lineup: "100vh",
    reserve: "100vh",
  },

  // Viewport width threshold for switching to -mobile WebP sequences
  mobileBreakpoint: 768,

  // Pinned scrollytelling & interaction tuning
  scroll: {
    lerp: 0.15,
    cursorLerp: 0.18,
    lineupHoverDebounceMs: 80,
    heroFadeOutStart: 0.95,
    dismantleCalloutThreshold: 0.70,
    preloaderInitialFrames: 40,
  },

  // WebP sequence definitions (zero-padded 1-based numbering: frame_0001.webp)
  sequences: {
    hero: {
      count: 598,
      pathDesktop: "assets/frames/hero/frame_",
      pathMobile: "assets/frames/hero-mobile/frame_",
      ext: ".webp",
      padLength: 4,
    },
    dismantle: {
      count: 200,
      pathDesktop: "assets/frames/dismantle/frame_",
      pathMobile: "assets/frames/dismantle-mobile/frame_",
      ext: ".webp",
      padLength: 4,
    },
  },

  // Hero chapters mapped to scroll progress [start, end]
  heroChapters: [
    {
      id: "01",
      hud: "01/04",
      range: [0.0, 0.12],
      headline: "SREE",
      subtitle: "The city is asleep.",
      hint: "SCROLL TO WAKE IT",
    },
    {
      id: "02",
      hud: "02/04",
      range: [0.22, 0.40],
      headline: "It doesn't need the city's light.",
    },
    {
      id: "03",
      hud: "03/04",
      range: [0.50, 0.68],
      headline: "It brings its own.",
    },
    {
      id: "04",
      hud: "04/04",
      range: [0.80, 1.0],
      headline: "GT-E",
      specs: "0–100 KM/H 3.1S · 640 KM RANGE · DUAL MOTOR",
      ctaLabel: "Discover the GT-E",
      ctaHref: "#lineup",
    },
  ],

  // Hero left-edge telemetry bounds
  heroTelemetry: {
    maxSpeedKmh: 118,
    maxDistanceKm: 4.2,
  },

  // Static keyframe progress fractions shown when prefers-reduced-motion is active
  reducedMotionFrames: {
    hero: [0, 0.35, 0.65, 1.0],
    dismantle: [0, 1.0],
  },

  // Dismantle section callouts (revealed sequentially after 70% scroll progress)
  // Coordinates x, y are percentages of the rendered dismantle image area.
  dismantleCallouts: [
    {
      id: "light",
      label: "LIGHT",
      text: "Single-line LED signature",
      x: 18.5,
      y: 45.0,
      align: "top-left",
      threshold: 0.72,
    },
    {
      id: "body",
      label: "BODY",
      text: "Carbon composite monocoque",
      x: 63.0,
      y: 34.0,
      align: "top-right",
      threshold: 0.77,
    },
    {
      id: "battery",
      label: "BATTERY",
      text: "110 kWh structural pack",
      x: 54.0,
      y: 68.5,
      align: "bottom-left",
      threshold: 0.82,
    },
    {
      id: "drive",
      label: "DRIVE",
      text: "Dual axial-flux motors, 680 kW",
      x: 75.5,
      y: 62.5,
      align: "bottom-right",
      threshold: 0.87,
    },
  ],

  // Section 4 Lineup models (01 GT-E open by default)
  lineupModels: [
    {
      number: "01",
      id: "gt-e",
      name: "GT-E",
      image: "assets/cars/gt-e.webp",
      alt: "SREE GT-E matte graphite grand tourer coupe in side profile facing right",
      description: "The grand tourer.",
      specs: [
        { label: "RANGE", value: "640 km" },
        { label: "0–100 KM/H", value: "3.1 s" },
        { label: "POWER", value: "680 kW" },
      ],
      swatches: [
        { name: "Matte Graphite", hex: "#2A2D33" },
        { name: "Asphalt Black", hex: "#111317" },
        { name: "Satin Bone", hex: "#DCD8D0" },
        { name: "Midnight Blue", hex: "#17253B" },
      ],
    },
    {
      number: "02",
      id: "s",
      name: "S",
      image: "assets/cars/s.webp",
      alt: "SREE S satin bone white four-door sport sedan in side profile facing right",
      description: "Four doors, no compromise.",
      specs: [
        { label: "RANGE", value: "600 km" },
        { label: "0–100 KM/H", value: "3.6 s" },
        { label: "POWER", value: "520 kW" },
      ],
      swatches: [
        { name: "Satin Bone", hex: "#E2DFD7" },
        { name: "Matte Graphite", hex: "#2A2D33" },
        { name: "Slate Fog", hex: "#59606B" },
        { name: "Asphalt Black", hex: "#111317" },
      ],
    },
    {
      number: "03",
      id: "x",
      name: "X",
      image: "assets/cars/x.webp",
      alt: "SREE X midnight blue coupe SUV in side profile facing right",
      description: "Higher, never heavier.",
      specs: [
        { label: "RANGE", value: "560 km" },
        { label: "0–100 KM/H", value: "4.2 s" },
        { label: "POWER", value: "480 kW" },
      ],
      swatches: [
        { name: "Midnight Blue", hex: "#15233A" },
        { name: "Matte Graphite", hex: "#2A2D33" },
        { name: "Satin Bone", hex: "#E2DFD7" },
        { name: "Basalt", hex: "#1F2227" },
      ],
    },
    {
      number: "04",
      id: "r",
      name: "R",
      image: "assets/cars/r.webp",
      alt: "SREE R satin black track coupe with fixed rear wing in side profile facing right",
      description: "Built for the track.",
      specs: [
        { label: "RANGE", value: "420 km" },
        { label: "0–100 KM/H", value: "2.4 s" },
        { label: "POWER", value: "900 kW" },
      ],
      swatches: [
        { name: "Satin Black", hex: "#121316" },
        { name: "Taillight Trim", hex: "#E1251B" },
        { name: "Carbon Grey", hex: "#2E3136" },
        { name: "Satin Bone", hex: "#DCD8D0" },
      ],
    },
    {
      number: "05",
      id: "one",
      name: "ONE",
      image: "assets/cars/one.webp",
      alt: "SREE ONE liquid silver concept hypercar in side profile facing right",
      description: "The future, early.",
      specs: [
        { label: "STATUS", value: "Concept" },
        { label: "SERIES", value: "001" },
        { label: "POWERTRAIN", value: "Tri-Motor" },
      ],
      swatches: [
        { name: "Liquid Silver", hex: "#B9BFC7" },
        { name: "Raw Carbon", hex: "#1B1D21" },
        { name: "Xenon Mist", hex: "#CFE3FF" },
        { name: "Asphalt Black", hex: "#111317" },
      ],
    },
  ],
};
