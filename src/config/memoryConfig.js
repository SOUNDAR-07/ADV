/**
 * Centralized Editable Memory Configuration for Chapter 2: City Escape
 * 
 * Allows personalizing memories, photographs, and milestone messages discovered
 * throughout the city adventure.
 */

export const CITY_MEMORIES = [
  {
    id: 'cafe_window_memory',
    location: "Café de la Nuit — Window Display",
    title: "A Timeless Chapter in the City",
    date: "An Unforgettable Moment",
    image: null, // Optional custom image URL; falls back to procedural nostalgic frame
    message: "Walking through these rain-slicked city streets reminds us of all the paths that led to this milestone. Every laughter-filled conversation, every shared cup of coffee, and every quiet dream brought us to this celebration. The journey is just beginning!",
    author: "Creator & Friends",
    audioChime: 'warm_chime'
  },
  {
    id: 'outskirts_bench_memory',
    location: "Avenue Edge — Solitary Lamppost",
    title: "Where the Pavement Meets the Forest",
    date: "Whispers of the Horizon",
    image: null,
    message: "Leaving the neon hum behind and stepping toward the emerald woods. Adventures aren't measured in miles, but in the people who walk beside you.",
    author: "Birthday Journal",
    audioChime: 'breeze_chime'
  }
]

export const FOREST_MEMORIES = [
  {
    id: 'squirrel_acorn_memory',
    location: "Squirrel Woodland — Ancient Hollow Log",
    title: "The Guardian of Little Treasures",
    date: "Forest Discovery Milestone",
    image: null,
    message: "A little squirrel led us straight to this secret hollow! Just like these hidden acorns, life's most precious memories are tucked into quiet, joyful moments shared together. Keep gathering these treasures along your journey.",
    author: "Forest Companion",
    audioChime: 'warm_chime'
  },
  {
    id: 'waterfall_mist_memory',
    location: "Crystal Cascades — Wooden Bridge Overlook",
    title: "Reflections in the Mist",
    date: "Nature's Whispering Melody",
    image: null,
    message: "Watching the rushing waterfall plunge into clear mountain pools. Like flowing water carving through stone, each year shapes you with grace, wisdom, and boundless spirit. May your noble journey shine ever bright!",
    author: "Birthday Adventure Journal",
    audioChime: 'breeze_chime'
  },
  {
    id: 'wolf_glade_memory',
    location: "Wolf Territory — Mossy Granite Cairn",
    title: "The Bond of Gentle Courage",
    date: "A Moment of Quiet Trust",
    image: null,
    message: "Standing peacefully with the forest wolf. True strength is found not in fear, but in empathy and understanding. You carry that brave, gentle heart wherever you go.",
    author: "Creator",
    audioChime: 'warm_chime'
  }
]
