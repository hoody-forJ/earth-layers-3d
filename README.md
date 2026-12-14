# Earth's Internal Layers & Human Disruption — Interactive 3D Model

Interactive Three.js (WebGL) 3D scientific model accompanying the AP Environmental Science analytical essay *"Earth's Internal Layers and the Chain Reaction of Human Disruption"* by Jihoo Noh.

**Live Website:** https://earth-layers-3d.vercel.app

## Features

### 1. Earth Interior & Plate Tectonics
- **Disassemble / Assemble (Exploded View):** Smoothly separate and reassemble all 6 concentric shells (`Crust`, `Lithosphere`, `Asthenosphere`, `Mantle`, `Outer Core`, `Inner Core`).
- **Cutaway Modes:** Switch between `90° Slice`, `180° Half`, and `Full Globe`.
- **Chemical vs. Mechanical Layers:** Compare chemical composition (`Crust 1%`, `Mantle 84%`, `Core 15%`) with mechanical behavior (`Lithosphere` vs. `Asthenosphere`).
- **Animated Processes:** 3D mantle convection currents, mid-ocean ridge divergent spreading, convergent subduction & volcanic arc, transform fault earthquakes, Hawaii mantle plume hotspot, and outer-core geodynamo magnetic field deflecting solar wind.

### 2. Upper Crust: Human Impact & Solutions Simulator
- **Groundwater Over-Extraction & Land Subsidence:** Interactive pumping slider showing aquifer pore-pressure drop, sediment compaction, ground sinking, and urban flooding.
- **Surface & Deep Mining:** Interactive mining slider showing topsoil erosion, exposed sulfur rock, acid mine drainage (stream pH drop), and habitat fragmentation.
- **Engineering & Policy Solutions:** Toggle `Managed Aquifer Recharge` (Coachella Valley), `Mine Reclamation & Limestone Neutralization` (Bennett Branch, PA), and `Metal & E-Waste Recycling` to compare before/after outcomes.

### 3. Presentation & Navigation Tools
- Auto de-overlapping 3D vocabulary labels with leader lines
- Interactive `Inspector`, `Legend / Key`, and MLA `Sources` drawer
- 6-step `Guided Tour` mode for classroom presentation
- Smooth trackpad orbit, pinch/scroll zoom, and camera reset controls

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
