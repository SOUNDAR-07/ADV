/**
 * Checkpoints & Destination Arrival Configuration
 * (Phase 3B.1 — Reusable Architecture)
 * 
 * Supports:
 * - Checkpoint ID, Chapter ID, World Coordinates, Activation Radius.
 * - Dialogue lines, Voice Audio, Objective text, Host Presentation Mode.
 * - Portal triggers and Destination Arrival specifications.
 */

import * as THREE from 'three'

export const HOST_MODES = {
  PHYSICAL_HOST: 'PHYSICAL_HOST',           // Standing physical character (e.g. Chapter 1 on stage)
  PHYSICAL_COMPANION: 'PHYSICAL_COMPANION', // Continuously following physical companion
  HOLOGRAM_HOST: 'HOLOGRAM_HOST',           // Miniature floating holographic guide
  SCREEN_HOST: 'SCREEN_HOST',               // 2D/3D holographic communication screen
  HIDDEN_HOST: 'HIDDEN_HOST'                // No host visible
}

export const CHAPTER_CHECKPOINTS = {
  // ---------------------------------------------------------------------------
  // Chapter 2: City Escape Checkpoints
  // ---------------------------------------------------------------------------
  'city_arrival': {
    id: 'city_arrival',
    chapterId: 2,
    name: 'City Arrival Point',
    pos: new THREE.Vector3(0.0, 0.05, 3.5),
    radius: 3.2,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.85, 1.2), // Position relative to checkpoint
    speakerName: 'Mission Guidance',
    dialogue: "Welcome to the City! Explore the beautiful streets and follow the golden arrows toward your next destination.",
    audioVoice: 'host_city_arrival',
    nextObjective: 'Explore the city streets and follow the golden route',
    nextNavigationTarget: 'cafe_memory_spot',
    isDeparture: false,
    portalDestination: null
  },
  'city_memory': {
    id: 'city_memory',
    chapterId: 2,
    name: 'Café de la Nuit — Memory Spot',
    pos: new THREE.Vector3(-7.5, 0.15, 26.0),
    radius: 3.2,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.7, 0.85, 0.9),
    speakerName: 'Mission Guidance',
    dialogue: "Every place holds a memory. Take a moment to look around. There might be something special waiting for you here.",
    audioVoice: 'host_city_memory',
    nextObjective: 'Journey toward the city outskirts where the street meets nature',
    nextNavigationTarget: 'city_departure',
    isDeparture: false,
    portalDestination: null
  },
  'city_departure': {
    id: 'city_departure',
    chapterId: 2,
    name: 'Forest Outskirts — Portal Gate',
    pos: new THREE.Vector3(0.0, 0.08, 86.0),
    radius: 3.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.9, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "Your next adventure awaits inside the mysterious forest. Follow the golden arrows and enter the glowing portal.",
    audioVoice: 'host_forest_departure',
    nextObjective: 'Enter the golden light to travel to the Mysterious Forest',
    nextNavigationTarget: 'portal_mysterious_forest',
    isDeparture: true,
    portalDestination: {
      chapterId: 3,
      portalPos: new THREE.Vector3(0.0, 0.1, 91.5),
      arrivalKey: 'forest_trail_arrival'
    }
  },

  // ---------------------------------------------------------------------------
  // Chapter 3: Mysterious Forest Checkpoints (Phase 3C)
  // ---------------------------------------------------------------------------
  'forest_arrival': {
    id: 'forest_arrival',
    chapterId: 3,
    name: 'Magical Arrival Clearing',
    pos: new THREE.Vector3(0.0, 0.08, 4.0),
    radius: 3.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.85, 1.2),
    speakerName: 'Mission Guidance',
    dialogue: "Welcome to the Mysterious Forest. A mysterious wolf is waiting deeper inside the woodland. Follow the golden arrows and earn its trust.",
    audioVoice: 'host_forest_arrival',
    nextObjective: 'Explore the woodland trail and meet the mysterious wolf',
    nextNavigationTarget: 'forest_wolf_encounter',
    isDeparture: false,
    portalDestination: null
  },
  'forest_wolf_encounter': {
    id: 'forest_wolf_encounter',
    chapterId: 3,
    name: 'Wolf Territory',
    pos: new THREE.Vector3(-3.0, 0.22, 38.0),
    radius: 3.8,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.7, 0.85, 0.9),
    speakerName: 'Mission Guidance',
    dialogue: "Wait! There's a wolf nearby. Don't be afraid. Approach the marked safe spot and earn its trust.",
    audioVoice: 'host_forest_wolf',
    nextObjective: 'Approach the wolf to earn its trust',
    nextNavigationTarget: 'wolf_safe_spot',
    isDeparture: false,
    portalDestination: null
  },
  'forest_wolf_trusted': {
    id: 'forest_wolf_trusted',
    chapterId: 3,
    name: 'Wolf Pack Bond',
    pos: new THREE.Vector3(-6.5, 0.22, 42.5),
    radius: 5.0,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.9, 0.85, 0.8),
    speakerName: 'Mission Guidance',
    dialogue: "Well done! You've earned the wolf's trust. A friendly little squirrel is waiting deeper inside the forest. Follow the golden arrows and meet your new guide.",
    audioVoice: 'host_forest_squirrel',
    nextObjective: 'Meet the friendly squirrel guide in Squirrel Woodland',
    nextNavigationTarget: 'forest_squirrel_guide',
    isDeparture: false,
    portalDestination: null
  },
  'forest_squirrel_guide': {
    id: 'forest_squirrel_guide',
    chapterId: 3,
    name: 'Squirrel Woodland',
    pos: new THREE.Vector3(2.0, 0.25, 52.0),
    radius: 3.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.85, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "You've found a friendly squirrel! Follow your little guide through the forest.",
    audioVoice: 'host_forest_squirrel',
    nextObjective: 'Follow the squirrel guide across the forest trail (0/6 guide points completed)',
    nextNavigationTarget: 'forest_waterfall',
    isDeparture: false,
    portalDestination: null
  },
  'forest_waterfall': {
    id: 'forest_waterfall',
    chapterId: 3,
    name: 'Stream and Waterfall',
    pos: new THREE.Vector3(1.0, 0.32, 85.0),
    radius: 3.8,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.85, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "Explore the beautiful waterfall and cross the wooden bridge with your new companion.",
    audioVoice: 'host_forest_waterfall',
    nextObjective: 'Approach the forest departure clearing with your squirrel companion',
    nextNavigationTarget: 'forest_departure',
    isDeparture: false,
    portalDestination: null
  },
  'forest_departure': {
    id: 'forest_departure',
    chapterId: 3,
    name: 'Forest Departure Clearing',
    pos: new THREE.Vector3(0.0, 0.25, 100.0),
    radius: 3.8,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.9, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "Your forest adventure is complete! Your little companion will travel with you to the next destination. Follow the golden arrows and enter the magical portal.",
    audioVoice: 'host_forest_departure',
    nextObjective: 'ENTER THE GOLDEN PORTAL',
    nextNavigationTarget: 'portal_coastal_adventure',
    isDeparture: true,
    portalDestination: {
      chapterId: 4,
      portalPos: new THREE.Vector3(0.0, 0.25, 106.0),
      arrivalKey: 'coastal_adventure_arrival'
    }
  },

  // ---------------------------------------------------------------------------
  // Chapter 4: The Golden Shore & Underwater Kingdom Checkpoints (Phase 3D)
  // ---------------------------------------------------------------------------
  'coastal_arrival': {
    id: 'coastal_arrival',
    chapterId: 4,
    name: 'Golden Shore Arrival',
    pos: new THREE.Vector3(0.0, 0.05, 2.0),
    radius: 3.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.85, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "Welcome to the Golden Shore! A boat is waiting for you near the coast. Follow the golden arrows and begin your ocean adventure with your little companion.",
    audioVoice: 'host_coastal_arrival',
    nextObjective: 'Follow the golden arrows toward the boat near the shore',
    nextNavigationTarget: 'coastal_boat_dock',
    isDeparture: false,
    portalDestination: null
  },
  'coastal_boat_dock': {
    id: 'coastal_boat_dock',
    chapterId: 4,
    name: 'Shoreline Pier & Adventure Boat',
    pos: new THREE.Vector3(0.0, 0.42, 31.0),
    radius: 3.8,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.85, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "Step aboard the adventure boat with your little companion to set sail across the ocean.",
    audioVoice: 'host_coastal_boat',
    nextObjective: 'Board the adventure boat to begin the ocean voyage',
    nextNavigationTarget: 'ocean_diving_point',
    isDeparture: false,
    portalDestination: null
  },
  'ocean_diving_point': {
    id: 'ocean_diving_point',
    chapterId: 4,
    name: 'Deep Ocean Diving Point',
    pos: new THREE.Vector3(0.0, 0.40, 140.0),
    radius: 4.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.85, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "Welcome to the deep ocean! A beautiful underwater kingdom lies beneath these waters. Jump into the ocean and swim down with your little companion to discover it.",
    audioVoice: 'host_ocean_diving',
    nextObjective: 'Dive into the ocean to explore the underwater kingdom',
    nextNavigationTarget: 'underwater_kingdom_scenic',
    isDeparture: false,
    portalDestination: null
  },
  'underwater_kingdom_scenic': {
    id: 'underwater_kingdom_scenic',
    chapterId: 4,
    name: 'The Lost Underwater Kingdom',
    pos: new THREE.Vector3(0.0, -15.5, 210.0),
    radius: 5.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.85, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "You have discovered the beautiful kingdom beneath the ocean. Your next adventure awaits among the mountains and magnificent waterfalls. Follow the golden light with your little companion.",
    audioVoice: 'host_underwater_kingdom',
    nextObjective: 'Enter the golden portal to journey to the Waterfall Adventure',
    nextNavigationTarget: 'coastal_departure',
    isDeparture: false,
    portalDestination: null
  },
  'coastal_departure': {
    id: 'coastal_departure',
    chapterId: 4,
    name: 'Submerged Palace Grand Arch — Portal Gate',
    pos: new THREE.Vector3(0.0, -15.5, 228.0),
    radius: 4.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0.8, 0.9, 1.0),
    speakerName: 'Mission Guidance',
    dialogue: "Enter the glowing portal to ascend to the Waterfall Adventure.",
    audioVoice: 'host_waterfall_transition',
    nextObjective: 'ENTER THE GOLDEN PORTAL',
    nextNavigationTarget: 'portal_waterfall_adventure',
    isDeparture: true,
    portalDestination: {
      chapterId: 5,
      portalPos: new THREE.Vector3(0.0, -15.5, 230.0),
      arrivalKey: 'waterfall_arrival'
    }
  },
  // Chapter 5: The Enchanted Waterfall Checkpoints (Phase 3E)
  'waterfall_arrival_spot': {
    id: 'waterfall_arrival_spot',
    chapterId: 5,
    name: 'Riverbank Arrival Spot',
    pos: new THREE.Vector3(0.0, 0.05, 2.0),
    radius: 3.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0, 0, 0),
    speakerName: 'Mission Guidance',
    dialogue: "You have arrived at the Enchanted Waterfall. Follow the golden path along the river to the mysterious wooden cottage.",
    audioVoice: 'host_waterfall_arrival',
    nextObjective: 'Follow the riverside trail to the mysterious wooden cottage',
    nextNavigationTarget: 'waterfall_cottage',
    isDeparture: false,
    portalDestination: null
  },
  'waterfall_cottage': {
    id: 'waterfall_cottage',
    chapterId: 5,
    name: 'Mysterious Wooden Cottage',
    pos: new THREE.Vector3(0.0, 0.25, 33.0),
    radius: 3.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0, 0, 0),
    speakerName: 'Mission Guidance',
    dialogue: "Enter the cottage. An ancient magical artifact rests on the wooden table inside.",
    audioVoice: 'host_waterfall_cottage',
    nextObjective: 'Investigate the table and collect the magic wand',
    nextNavigationTarget: 'waterfall_wand',
    isDeparture: false,
    portalDestination: null
  },
  'waterfall_wand': {
    id: 'waterfall_wand',
    chapterId: 5,
    name: 'Enchanted Magic Wand',
    pos: new THREE.Vector3(0.0, 0.98, 37.5),
    radius: 2.2,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0, 0, 0),
    speakerName: 'Mission Guidance',
    dialogue: "You have collected the Royal Magic Wand. Use it on your companion to break the ancient spell.",
    audioVoice: 'host_waterfall_wand',
    nextObjective: 'Use the enchanted wand on your companion',
    nextNavigationTarget: 'squirrel_transformation',
    isDeparture: false,
    portalDestination: null
  },
  'squirrel_transformation': {
    id: 'squirrel_transformation',
    chapterId: 5,
    name: 'Magical Companion Transformation',
    pos: new THREE.Vector3(0.0, 0.25, 36.5),
    radius: 3.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0, 0, 0),
    speakerName: 'Mission Guidance',
    dialogue: "The ancient curse has been lifted! Queen Lara has been awakened. Speak with her.",
    audioVoice: 'host_waterfall_transformation',
    nextObjective: 'Talk to Queen Lara',
    nextNavigationTarget: 'lara_dialogue',
    isDeparture: false,
    portalDestination: null
  },
  'lara_dialogue': {
    id: 'lara_dialogue',
    chapterId: 5,
    name: 'Queen Lara Conversation',
    pos: new THREE.Vector3(0.0, 0.25, 36.8),
    radius: 3.5,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0, 0, 0),
    speakerName: 'Queen Lara',
    dialogue: "It is time to return to our kingdom, my King. Follow the path behind the waterfall into the hidden cave.",
    audioVoice: 'host_waterfall_cave',
    nextObjective: 'Return to the Kingdom of Harur through the waterfall cave',
    nextNavigationTarget: 'waterfall_secret_cave',
    isDeparture: false,
    portalDestination: null
  },
  'waterfall_secret_cave': {
    id: 'waterfall_secret_cave',
    chapterId: 5,
    name: 'Hidden Waterfall Cavern',
    pos: new THREE.Vector3(0.0, 0.95, 72.0),
    radius: 4.0,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0, 0, 0),
    speakerName: 'Mission Guidance',
    dialogue: "Step through the golden departure portal inside the cavern to return to your homeland.",
    audioVoice: 'host_waterfall_portal',
    nextObjective: 'Enter the departure portal to return to Harur Kingdom',
    nextNavigationTarget: 'portal_harur_kingdom',
    isDeparture: false,
    portalDestination: null
  },
  'portal_harur_kingdom': {
    id: 'portal_harur_kingdom',
    chapterId: 5,
    name: 'Portal to The Kingdom of Harur',
    pos: new THREE.Vector3(0.0, 1.0, 80.0),
    radius: 3.0,
    hostMode: HOST_MODES.HIDDEN_HOST,
    hostOffset: new THREE.Vector3(0, 0, 0),
    speakerName: 'Mission Guidance',
    dialogue: "Step into the magical portal to journey to the Kingdom of Harur.",
    audioVoice: 'host_harur_transition',
    nextObjective: 'ENTER THE GOLDEN PORTAL',
    nextNavigationTarget: 'portal_harur_kingdom',
    isDeparture: true,
    portalDestination: {
      chapterId: 6,
      portalPos: new THREE.Vector3(0.0, 1.0, 80.0),
      arrivalKey: 'harur_kingdom_arrival'
    }
  }
}

export const CHAPTER_ARRIVAL_POINTS = {
  // Chapter 2 Arrival (from Auditorium exit)
  'city_boulevard_arrival': {
    chapterId: 2,
    title: 'CHAPTER II — CITY ESCAPE',
    subtitle: 'Beyond the Velvet Curtain',
    playerSpawn: new THREE.Vector3(0.0, 0.05, 2.0),
    playerYaw: 0, // Facing towards +Z (down boulevard)
    cameraOffset: new THREE.Vector3(0, 1.85, -4.5),
    cameraTarget: new THREE.Vector3(0, 1.1, 2.0),
    initialCheckpoint: 'city_arrival',
    initialObjective: 'Meet your virtual guide at the city arrival checkpoint'
  },
  // Chapter 3 Arrival (from City portal)
  'forest_trail_arrival': {
    chapterId: 3,
    title: 'CHAPTER III — THE MYSTERIOUS FOREST',
    subtitle: 'Where Nature Whispers',
    playerSpawn: new THREE.Vector3(0.0, 0.05, 2.0),
    playerYaw: 0,
    cameraOffset: new THREE.Vector3(0, 1.85, -4.5),
    cameraTarget: new THREE.Vector3(0, 1.1, 2.0),
    initialCheckpoint: 'forest_arrival',
    initialObjective: 'Explore the woodland trail'
  },
  // Chapter 4 Arrival (from Forest portal)
  'coastal_adventure_arrival': {
    chapterId: 4,
    title: 'CHAPTER IV — THE GOLDEN SHORE',
    subtitle: 'Where the Ocean Calls',
    playerSpawn: new THREE.Vector3(0.0, 0.05, 2.0),
    playerYaw: 0,
    cameraOffset: new THREE.Vector3(0, 1.85, -4.5),
    cameraTarget: new THREE.Vector3(0, 1.1, 2.0),
    initialCheckpoint: 'coastal_arrival',
    initialObjective: 'Follow the golden arrows toward the boat near the shore'
  },
  // Chapter 5 Arrival (from Underwater Kingdom portal)
  'waterfall_arrival': {
    chapterId: 5,
    title: 'CHAPTER V — THE ENCHANTED WATERFALL',
    subtitle: 'The Roaring Cascades & Queen Lara Transformation',
    playerSpawn: new THREE.Vector3(0.0, 0.05, 2.0),
    playerYaw: 0,
    cameraOffset: new THREE.Vector3(0, 1.85, -4.5),
    cameraTarget: new THREE.Vector3(0, 1.1, 2.0),
    initialCheckpoint: 'waterfall_arrival_spot',
    initialObjective: 'Follow the riverside trail to the mysterious wooden cottage'
  },
  // Chapter 6 Arrival (from Waterfall Cavern portal)
  'harur_kingdom_arrival': {
    chapterId: 6,
    title: 'CHAPTER VI — THE KINGDOM OF HARUR',
    subtitle: 'The Royal Homeland',
    playerSpawn: new THREE.Vector3(0.0, 0.05, 2.0),
    playerYaw: 0,
    cameraOffset: new THREE.Vector3(0, 1.85, -4.5),
    cameraTarget: new THREE.Vector3(0, 1.1, 2.0),
    initialCheckpoint: 'harur_arrival',
    initialObjective: 'Welcome to the Kingdom of Harur with Queen Lara'
  }
}
