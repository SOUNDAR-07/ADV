# Drop-In 3D Woodland Deer Asset Instructions

This folder is configured for automatic drop-in loading of animated 3D deer models in Chapter 3: The Mysterious Forest.

## Drop-In File Name
Save your model directly to:
`public/models/animals/deer/deer.glb`

## Model Specifications
- **Format:** glTF 2.0 Binary (`.glb`)
- **Triangle Count:** 4,000 to 18,000 triangles
- **Scale:** Shoulder height approx 1.1m - 1.4m

## Recommended Animation Clips
- `Idle_Grazing`: Head down foraging in undergrowth
- `Idle_Alert`: Head upright, ears twitching
- `Walk`: Graceful quadruped walking pace

## Automatic Fallback
If `deer.glb` is not present, the game uses the procedural woodland deer with multi-tine antlers and head kinematics.
