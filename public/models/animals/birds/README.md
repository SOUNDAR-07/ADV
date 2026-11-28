# Drop-In 3D Canopy Birds Asset Instructions

This folder is configured for automatic drop-in loading of animated 3D forest bird models in Chapter 3: The Mysterious Forest.

## Drop-In File Name
Save your model directly to:
`public/models/animals/birds/bird.glb`

## Model Specifications
- **Format:** glTF 2.0 Binary (`.glb`)
- **Triangle Count:** 800 to 4,000 triangles
- **Scale:** Wingspan approx 0.35m - 0.55m

## Recommended Animation Clips
- `Fly`: Rhythmic wing flapping cycle
- `Perch`: Perching on canopy branches

## Automatic Fallback
If `bird.glb` is not present, the game uses the particle/mesh flocking system with aerodynamic wing oscillation.
