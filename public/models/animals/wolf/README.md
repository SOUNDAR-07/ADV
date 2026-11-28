# Drop-In 3D Wolf Asset Instructions

This folder is configured for automatic drop-in loading of animated 3D wolf models in Chapter 3: The Mysterious Forest.

## Drop-In File Name
Save your model directly to:
`public/models/animals/wolf/wolf.glb`

## Model Specifications
- **Format:** glTF 2.0 Binary (`.glb`)
- **Triangle Count:** 5,000 to 25,000 triangles (recommended for optimal WebGL performance)
- **Rigging:** Quadruped armature with skeletal weights
- **PBR Textures:** Embedded BaseColor, Roughness, Normal maps (1024x1024 or 2048x2048)
- **Scale:** 1 unit = 1 meter (approx. shoulder height 0.8m - 0.9m)

## Recommended Animation Clips
If animations are embedded in the `.glb`, `AnimalRenderer` will automatically bind to:
- `Idle` / `Observe`: Gentle breathing, watchful alert head movement
- `Sniff`: Ground or air sniffing
- `Howl`: Upward tilting head howling pose
- `Sit` / `Friendly`: Sitting or peaceful companion posture
- `Walk` / `Run`: Quadruped locomotion cycle

## Recommended Open Sources (CC0 / CC-BY)
1. **Sketchfab:** Search for "Timber Wolf", "Grey Wolf Animated", or "Lupine Quadruped" (filter by Downloadable + Animated).
2. **Poly Haven / Quaternius:** Quaternius Animated Animal Pack (CC0 Public Domain).
3. **Mixamo:** Compatible quadruped models with custom skeletal retargeting.

## Automatic Fallback
If `wolf.glb` is not present, the game automatically renders the high-fidelity sculpted organic procedural wolf mesh with procedural fur shading, full skeletal articulation, head tracking, and howling kinematics.
