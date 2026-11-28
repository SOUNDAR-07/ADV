/**
 * Chapter 1: Retro Auditorium Opening — Story Dialogue (Phase 3F.2)
 * 
 * Opening conversation between Player and Host in Retro Auditorium.
 * Mystery adventure introduction: strictly NO birthday wishes, NO age references,
 * NO mention of celebrations or surprises to preserve the grand Chapter 6 reveal.
 * Uses speech viseme lip-sync and alternating cinematic camera shots.
 */

export const AUDITORIUM_OPENING_DIALOGUE = [
  {
    id: 'aud_welcome_1',
    speaker: 'creator',
    speakerName: 'Host',
    cameraShot: 'twoShot', // Reference composition: Player center, Host right, Audience in background
    text: "Welcome, my friend!",
    duration: 3.2,
    visemeSpeed: 1.0,
    facial: { smile: 0.8, happy: 0.7, surprise: 0.0 }
  },
  {
    id: 'aud_welcome_2',
    speaker: 'creator',
    speakerName: 'Host',
    cameraShot: 'speakerB', // Focus on Host speaking warmly
    text: "I'm glad you're here.",
    duration: 3.0,
    visemeSpeed: 1.0,
    facial: { smile: 0.6, happy: 0.5, surprise: 0.0 }
  },
  {
    id: 'aud_welcome_3',
    speaker: 'creator',
    speakerName: 'Host',
    cameraShot: 'speakerB',
    text: "Today, you're about to begin an extraordinary adventure.",
    duration: 4.8,
    visemeSpeed: 0.95,
    facial: { smile: 0.7, happy: 0.6, surprise: 0.0 }
  },
  {
    id: 'aud_welcome_4',
    speaker: 'creator',
    speakerName: 'Host',
    cameraShot: 'twoShot',
    text: "You will travel through beautiful places, meet unexpected companions, and discover a hidden kingdom.",
    duration: 6.5,
    visemeSpeed: 0.95,
    facial: { smile: 0.75, happy: 0.65, surprise: 0.0 }
  },
  {
    id: 'aud_welcome_5',
    speaker: 'creator',
    speakerName: 'Host',
    cameraShot: 'speakerB',
    text: "Follow the instructions, explore your surroundings, and complete each mission.",
    duration: 5.2,
    visemeSpeed: 0.95,
    facial: { smile: 0.7, happy: 0.5, surprise: 0.0 }
  },
  {
    id: 'aud_welcome_6',
    speaker: 'creator',
    speakerName: 'Host',
    cameraShot: 'twoShot',
    text: "Every step will bring you closer to your final destination.",
    duration: 4.6,
    visemeSpeed: 1.0,
    facial: { smile: 0.7, happy: 0.6, surprise: 0.0 }
  },
  {
    id: 'aud_welcome_7',
    speaker: 'creator',
    speakerName: 'Host',
    cameraShot: 'twoShot', // Framing both on stage gesturing forward
    text: "Are you ready? Let's begin!",
    duration: 3.6,
    visemeSpeed: 1.0,
    facial: { smile: 0.85, happy: 0.8, surprise: 0.0 }
  }
]

