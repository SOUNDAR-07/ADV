/**
 * Chapter 2 City Dialogue Configuration
 * 
 * Script for intentional, repeatable conversation between Player and Creator
 * in the metropolitan district.
 */

export const CITY_STORY_CONVERSATIONS = {
  city_welcome: {
    id: 'city_welcome',
    title: 'Beyond the Velvet Curtain',
    speakers: {
      creator: { name: 'Creator', role: 'Companion & Host' },
      player: { name: 'Player', role: 'Birthday Hero' }
    },
    lines: [
      {
        speaker: 'creator',
        text: "Welcome to the next part of your birthday adventure!",
        expression: 'smile',
        cameraShot: 'twoShotCity',
        audioVoice: 'creator_city_1'
      },
      {
        speaker: 'player',
        text: "This city looks beautiful. Where are we going?",
        expression: 'surprised',
        cameraShot: 'playerCloseCity',
        audioVoice: 'player_city_1'
      },
      {
        speaker: 'creator',
        text: "Somewhere beyond these streets, a mysterious forest is waiting for us.",
        expression: 'smile',
        cameraShot: 'creatorCloseCity',
        audioVoice: 'creator_city_2'
      },
      {
        speaker: 'player',
        text: "A forest? What are we going to find there?",
        expression: 'neutral',
        cameraShot: 'playerCloseCity',
        audioVoice: 'player_city_2'
      },
      {
        speaker: 'creator',
        text: "You'll discover that soon. Follow the golden arrows, explore the city, and enjoy the journey.",
        expression: 'smile',
        cameraShot: 'twoShotCity',
        audioVoice: 'creator_city_3'
      },
      {
        speaker: 'player',
        text: "Alright! Let's go.",
        expression: 'smile',
        cameraShot: 'twoShotCity',
        audioVoice: 'player_city_3'
      }
    ]
  }
}
