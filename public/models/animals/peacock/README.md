# Drop-In 3D Regal Peacock Asset Instructions

This folder is configured for automatic drop-in loading of animated 3D peacock models in Chapter 3: The Mysterious Forest.

## Drop-In File Name
Save your model directly to:
`public/models/animals/peacock/peacock.glb`

## Model Specifications
- **Format:** glTF 2.0 Binary (`.glb`)
- **Triangle Count:** 4,000 to 20,000 triangles
- **Scale:** Body length approx 0.8m, train fan up to 1.4m

## Recommended Animation Clips
- `Idle_Display`: Fan train feathers open in shimmering iridescent display
- `Walk`: Regal strut

## Automatic Fallback
If `peacock.glb` is not present, the game uses the procedural peacock with fan train shimmer and iridescent PBR shading.
