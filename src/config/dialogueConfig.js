/**
 * Dialogue & Story Interaction Configuration (Phase 2D)
 * 
 * Defines modular dialogue scripts, cinematic camera angles, and facial expressions
 * for character interactions and future adventure story chapters.
 */

import { AUDITORIUM_OPENING_DIALOGUE } from './auditoriumDialogue.js'

export const STORY_CONVERSATIONS = {
  // Chapter 1: Retro Auditorium Opening Dialogue
  auditorium_welcome: AUDITORIUM_OPENING_DIALOGUE,

  // Primary Adventure Welcome Conversation (Cleaned of early birthday spoilers)
  birthday_welcome: [
    {
      id: 1,
      speaker: 'creator',
      speakerRole: 'Adventure Host & Guide',
      text: "Welcome, my friend! I'm glad you're here.",
      expression: 'happy', // 'neutral' | 'happy' | 'smile' | 'surprise' | 'talking'
      cameraShot: 'speakerA',
      duration: 3.6,
      action: null
    },
    {
      id: 2,
      speaker: 'player',
      speakerRole: 'The Hero',
      text: "Thank you! What is this place?",
      expression: 'surprise',
      cameraShot: 'speakerB',
      duration: 2.6,
      action: null
    },
    {
      id: 3,
      speaker: 'creator',
      speakerRole: 'Adventure Host & Guide',
      text: "Today, you're about to begin an extraordinary adventure.",
      expression: 'smile',
      cameraShot: 'speakerA',
      duration: 4.0,
      action: null
    },
    {
      id: 4,
      speaker: 'creator',
      speakerRole: 'Adventure Host & Guide',
      text: "Are you ready? Let's begin!",
      expression: 'happy',
      cameraShot: 'twoShot',
      duration: 3.2,
      action: 'celebrate'
    },
    {
      id: 5,
      speaker: 'player',
      speakerRole: 'The Hero',
      text: "Let's go!",
      expression: 'happy',
      cameraShot: 'twoShot',
      duration: 2.4,
      action: null
    }
  ],

  // Special Blessings & Dialogue (Cleaned of age numbers)
  birthday_wishes: [
    {
      id: 1,
      speaker: 'creator',
      speakerRole: 'Adventure Host & Guide',
      text: "May courage and joy guide your footsteps across every realm and wondrous journey.",
      expression: 'happy',
      cameraShot: 'twoShot',
      duration: 5.0,
      action: null
    },
    {
      id: 2,
      speaker: 'player',
      speakerRole: 'The Birthday Hero',
      text: "Thank you so much! Having you here to guide this journey makes it truly unforgettable.",
      expression: 'smile',
      cameraShot: 'speakerB',
      duration: 4.5,
      action: null
    }
  ],

  // Friendly Casual Dialogue
  casual_chat: [
    {
      id: 1,
      speaker: 'creator',
      speakerRole: 'Birthday Host & Guide',
      text: "How are you feeling? The world ahead is filled with wondrous secrets waiting for us.",
      expression: 'smile',
      cameraShot: 'speakerA',
      duration: 3.8,
      action: null
    },
    {
      id: 2,
      speaker: 'player',
      speakerRole: 'The Birthday Hero',
      text: "I'm ready for anything. Lead the way!",
      expression: 'happy',
      cameraShot: 'speakerB',
      duration: 3.0,
      action: 'point'
    }
  ]
}

export const INTERACTION_MENU_ITEMS = [
  { id: 'talk', label: 'Talk', icon: 'MessageSquare', desc: 'Have a casual conversation with Host', category: 'dialogue' },
  { id: 'wishes', label: 'Blessings', icon: 'Gift', desc: 'Heartfelt journey blessing & guidance', category: 'dialogue' },
  { id: 'celebrate', label: 'Cheer', icon: 'Trophy', desc: 'Joyful cheer together', category: 'gesture' }
]
