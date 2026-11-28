/**
 * Wardrobe Configuration & Asset Architecture (Phase 2C)
 * 
 * Defines the extensible clothing and appearance configuration system.
 * 
 * IMPORTANT ASSET ARCHITECTURE NOTE:
 * In the MetaPerson skinned export, the underlying body geometry under clothing
 * is culled to optimize draw calls and prevent interpenetration.
 * 
 * Presets marked as 'functional' apply actual material colorways, specularities,
 * and accessory toggles directly to the rigged player.glb mesh.
 * 
 * Presets marked as 'asset_pending' are fully architected in the wardrobe system
 * and designate future compatible rigged GLB meshes supporting the MetaPerson skeleton.
 */

export const WARDROBE_CATEGORIES = [
  {
    id: 'casual',
    name: 'Casual',
    subtitle: 'Contemporary Everyday',
    icon: 'Shirt'
  },
  {
    id: 'formal',
    name: 'Formal',
    subtitle: 'Evening Gala & Elegance',
    icon: 'Award'
  },
  {
    id: 'traditional',
    name: 'Traditional',
    subtitle: 'Indian Celebration',
    icon: 'Sparkles'
  },
  {
    id: 'adventure',
    name: 'Adventure',
    subtitle: 'Expedition & Exploration',
    icon: 'Compass'
  }
]

export const WARDROBE_PRESETS = [
  // --- CASUAL CATEGORY ---
  {
    id: 'casual_everyday',
    name: 'Everyday Classic',
    category: 'casual',
    description: 'Clean white casual shirt, classic blue denim, and pristine white sneakers.',
    status: 'functional',
    badge: 'Original Default',
    topColor: '#ffffff',
    bottomColor: '#ffffff',
    shoesColor: '#ffffff',
    glassesVisible: true,
    glassesColor: '#18181b',
    previewGradient: 'from-slate-700 via-sky-900 to-slate-900'
  },
  {
    id: 'casual_midnight',
    name: 'Midnight Urban',
    category: 'casual',
    description: 'Deep onyx charcoal top with washed black denim and minimalist dark footwear.',
    status: 'functional',
    badge: 'Available',
    topColor: '#18181b',
    bottomColor: '#27272a',
    shoesColor: '#18181b',
    glassesVisible: true,
    glassesColor: '#d4af37',
    previewGradient: 'from-zinc-800 via-zinc-900 to-black'
  },
  {
    id: 'casual_autumn',
    name: 'Autumn Warmth',
    category: 'casual',
    description: 'Terracotta rust shirt paired with tailored khaki bottoms and cognac shoes.',
    status: 'functional',
    badge: 'Available',
    topColor: '#c2410c',
    bottomColor: '#a16207',
    shoesColor: '#78350f',
    glassesVisible: false,
    glassesColor: '#78350f',
    previewGradient: 'from-amber-900 via-orange-950 to-stone-900'
  },
  {
    id: 'casual_hoodie',
    name: 'Oversized Streetwear Hoodie',
    category: 'casual',
    description: 'Heavyweight oversized hoodie with relaxed cargo pants.',
    status: 'asset_pending',
    badge: 'Asset Pending',
    requirementNote: 'Requires dedicated MetaPerson rigged hoodie GLB asset',
    topColor: '#3b82f6',
    bottomColor: '#1e293b',
    shoesColor: '#f8fafc',
    glassesVisible: true,
    glassesColor: '#0f172a',
    previewGradient: 'from-blue-900/40 via-slate-900 to-black'
  },

  // --- FORMAL CATEGORY ---
  {
    id: 'formal_tuxedo',
    name: 'Midnight Tuxedo',
    category: 'formal',
    description: 'Impeccable black evening jacket, tailored midnight trousers, and polished black shoes.',
    status: 'functional',
    badge: 'Available',
    topColor: '#09090b',
    bottomColor: '#09090b',
    shoesColor: '#09090b',
    glassesVisible: true,
    glassesColor: '#d4af37',
    previewGradient: 'from-zinc-900 via-stone-950 to-black'
  },
  {
    id: 'formal_navy_gala',
    name: 'Royal Navy Gala',
    category: 'formal',
    description: 'Deep imperial navy tailored jacket with crisp charcoal trousers and dress oxfords.',
    status: 'functional',
    badge: 'Available',
    topColor: '#1e3a8a',
    bottomColor: '#1e293b',
    shoesColor: '#451a03',
    glassesVisible: true,
    glassesColor: '#cbd5e1',
    previewGradient: 'from-blue-950 via-slate-950 to-black'
  },
  {
    id: 'formal_ivory',
    name: 'Ivory Elegance',
    category: 'formal',
    description: 'Warm ivory silk formal top with midnight black trousers and patent dress shoes.',
    status: 'functional',
    badge: 'Available',
    topColor: '#fef3c7',
    bottomColor: '#18181b',
    shoesColor: '#18181b',
    glassesVisible: false,
    glassesColor: '#d4af37',
    previewGradient: 'from-amber-100/20 via-stone-900 to-black'
  },
  {
    id: 'formal_bespoke_suit',
    name: 'Bespoke Three-Piece Suit',
    category: 'formal',
    description: 'Tailored wool three-piece suit with waistcoat, tie, and dress collar.',
    status: 'asset_pending',
    badge: 'Asset Pending',
    requirementNote: 'Requires dedicated MetaPerson rigged suit & tie GLB asset',
    topColor: '#334155',
    bottomColor: '#1e293b',
    shoesColor: '#0f172a',
    glassesVisible: true,
    glassesColor: '#d4af37',
    previewGradient: 'from-slate-800/40 via-slate-950 to-black'
  },

  // --- TRADITIONAL CATEGORY ---
  {
    id: 'traditional_champagne_gold',
    name: 'Champagne Silk Kurta',
    category: 'traditional',
    description: 'Opulent champagne-gold celebration kurta with ivory churidar and festive footwear.',
    status: 'functional',
    badge: 'Celebration',
    topColor: '#f59e0b',
    bottomColor: '#fef3c7',
    shoesColor: '#b45309',
    glassesVisible: false,
    glassesColor: '#f59e0b',
    previewGradient: 'from-amber-500/30 via-amber-950/60 to-black'
  },
  {
    id: 'traditional_crimson_royal',
    name: 'Royal Crimson Kurta',
    category: 'traditional',
    description: 'Regal imperial crimson celebration top with golden accents and rich traditional shoes.',
    status: 'functional',
    badge: 'Available',
    topColor: '#991b1b',
    bottomColor: '#d97706',
    shoesColor: '#78350f',
    glassesVisible: true,
    glassesColor: '#fbbf24',
    previewGradient: 'from-rose-950 via-amber-950 to-black'
  },
  {
    id: 'traditional_emerald',
    name: 'Emerald Festive Silk',
    category: 'traditional',
    description: 'Deep jewel-tone emerald green silk attire with champagne trousers.',
    status: 'functional',
    badge: 'Available',
    topColor: '#065f46',
    bottomColor: '#fef3c7',
    shoesColor: '#92400e',
    glassesVisible: false,
    glassesColor: '#f59e0b',
    previewGradient: 'from-emerald-950 via-teal-950 to-black'
  },
  {
    id: 'traditional_sherwani',
    name: 'Embroidered Royal Sherwani',
    category: 'traditional',
    description: 'Handcrafted zardozi-embroidered high-collar sherwani with stole and safa.',
    status: 'asset_pending',
    badge: 'Asset Pending',
    requirementNote: 'Requires dedicated MetaPerson rigged sherwani GLB asset',
    topColor: '#d97706',
    bottomColor: '#fef3c7',
    shoesColor: '#78350f',
    glassesVisible: false,
    glassesColor: '#d4af37',
    previewGradient: 'from-amber-900/40 via-red-950 to-black'
  },

  // --- ADVENTURE CATEGORY ---
  {
    id: 'adventure_forest_ranger',
    name: 'Forest Ranger',
    category: 'adventure',
    description: 'Tactical olive green top, rugged earth cargo bottoms, and all-weather trail boots.',
    status: 'functional',
    badge: 'Available',
    topColor: '#3f6212',
    bottomColor: '#713f12',
    shoesColor: '#451a03',
    glassesVisible: true,
    glassesColor: '#365314',
    previewGradient: 'from-lime-950 via-stone-900 to-black'
  },
  {
    id: 'adventure_desert_safari',
    name: 'Desert Safari',
    category: 'adventure',
    description: 'Sun-bleached sand khaki shirt, desert earth bottoms, and all-terrain boots.',
    status: 'functional',
    badge: 'Available',
    topColor: '#d97706',
    bottomColor: '#57534e',
    shoesColor: '#292524',
    glassesVisible: true,
    glassesColor: '#78350f',
    previewGradient: 'from-amber-800 via-stone-900 to-black'
  },
  {
    id: 'adventure_alpine_trekker',
    name: 'Alpine Trekker',
    category: 'adventure',
    description: 'Glacial storm blue weather top with reinforced dark slate bottoms and mountain boots.',
    status: 'functional',
    badge: 'Available',
    topColor: '#0284c7',
    bottomColor: '#334155',
    shoesColor: '#0f172a',
    glassesVisible: false,
    glassesColor: '#0284c7',
    previewGradient: 'from-sky-950 via-slate-900 to-black'
  },
  {
    id: 'adventure_expedition_jacket',
    name: 'All-Terrain Expedition Gear',
    category: 'adventure',
    description: 'Weatherproof technical jacket with modular harness, multi-pocket cargo, and mountaineering boots.',
    status: 'asset_pending',
    badge: 'Asset Pending',
    requirementNote: 'Requires dedicated MetaPerson rigged expedition outerwear GLB asset',
    topColor: '#e11d48',
    bottomColor: '#1e293b',
    shoesColor: '#020617',
    glassesVisible: true,
    glassesColor: '#0f172a',
    previewGradient: 'from-rose-950/40 via-slate-900 to-black'
  }
]

// Customizable Individual Color Swatches for granular customization
export const COLOR_PALETTES = {
  top: [
    { label: 'Original White', hex: '#ffffff' },
    { label: 'Midnight Onyx', hex: '#18181b' },
    { label: 'Royal Navy', hex: '#1e3a8a' },
    { label: 'Forest Emerald', hex: '#065f46' },
    { label: 'Champagne Gold', hex: '#f59e0b' },
    { label: 'Crimson Ruby', hex: '#991b1b' },
    { label: 'Terracotta Rust', hex: '#c2410c' },
    { label: 'Alpine Sky', hex: '#0284c7' },
    { label: 'Slate Charcoal', hex: '#334155' },
    { label: 'Olive Tactical', hex: '#3f6212' }
  ],
  bottom: [
    { label: 'Original Blue', hex: '#ffffff' },
    { label: 'Tailored Black', hex: '#18181b' },
    { label: 'Deep Indigo', hex: '#1e293b' },
    { label: 'Khaki Tan', hex: '#a16207' },
    { label: 'Ivory Cream', hex: '#fef3c7' },
    { label: 'Earth Brown', hex: '#713f12' },
    { label: 'Charcoal Gray', hex: '#27272a' },
    { label: 'Storm Slate', hex: '#475569' }
  ],
  shoes: [
    { label: 'Original White', hex: '#ffffff' },
    { label: 'Polished Black', hex: '#09090b' },
    { label: 'Cognac Leather', hex: '#78350f' },
    { label: 'Festive Tan', hex: '#b45309' },
    { label: 'Deep Navy', hex: '#1e3a8a' },
    { label: 'Graphite Boot', hex: '#292524' }
  ],
  glasses: [
    { label: 'Midnight Black', hex: '#18181b' },
    { label: 'Champagne Gold', hex: '#d4af37' },
    { label: 'Brushed Silver', hex: '#cbd5e1' },
    { label: 'Rose Gold', hex: '#fb7185' },
    { label: 'Tortoise Bronze', hex: '#78350f' }
  ]
}

export const DEFAULT_CUSTOMIZATION = {
  playerName: 'Player',
  outfitId: 'casual_everyday',
  category: 'casual',
  topColor: '#ffffff',
  bottomColor: '#ffffff',
  shoesColor: '#ffffff',
  glassesVisible: true,
  glassesColor: '#18181b'
}
