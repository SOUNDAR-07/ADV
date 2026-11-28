# Drop-In 3D Wild Rabbit Asset Instructions

This folder is configured for automatic drop-in loading of animated 3D rabbit models in Chapter 3: The Mysterious Forest.

## Drop-In File Name
Save your model directly to:
`public/models/animals/rabbit/rabbit.glb`

## Model Specifications
- **Format:** glTF 2.0 Binary (`.glb`)
- **Triangle Count:** 1,500 to 8,000 triangles
- **Scale:** Height approx 0.2m - 0.3m

## Recommended Animation Clips
- `Idle`: Twitching nose, upright ears
- `Hop`: Quick bounding hops

## Automatic Fallback
If `rabbit.glb` is not present, the game uses the procedural hopping rabbit with nose and ear articulation.
