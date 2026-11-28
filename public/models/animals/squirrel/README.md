# Drop-In 3D Squirrel Guide Asset Instructions

This folder is configured for automatic drop-in loading of animated 3D squirrel models in Chapter 3: The Mysterious Forest.

## Drop-In File Name
Save your model directly to:
`public/models/animals/squirrel/squirrel.glb`

## Model Specifications
- **Format:** glTF 2.0 Binary (`.glb`)
- **Triangle Count:** 2,000 to 12,000 triangles
- **Rigging:** Skeletal armature with bushy tail bones
- **Scale:** Shoulder height approx 0.15m - 0.22m, tail curve up to 0.35m

## Recommended Animation Clips
- `Idle`: Alert sniffing and paw grooming
- `Hop` / `Run`: Rapid bounding locomotion between tree stumps and waypoints
- `Chitter`: Acorn inspection or chatter animation

## Automatic Fallback
If `squirrel.glb` is not present, the game uses the sculpted procedural squirrel with curved brush tail and waypoint navigation pacing.
