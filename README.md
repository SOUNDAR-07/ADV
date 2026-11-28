# ADV — An Interactive 3D Adventure

![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)

## About the Project

ADV is a personalized, browser-based 3D adventure game that combines cinematic storytelling, interactive exploration, custom characters, and mission-based gameplay across six connected chapters.

The project was created to transform a personal creative idea into an interactive digital experience, allowing players to explore different environments, interact with characters, complete missions, and discover a surprise ending.

## Key Features

- Six connected adventure chapters
- Custom 3D character avatars
- Third-person character movement
- Cinematic camera transitions
- Interactive missions and storytelling
- Animated wildlife and companion AI
- Boat travel and underwater exploration
- Magical interactions and teleportation
- Voice dialogue and approximate lip synchronization
- Dynamic navigation arrows and distance indicators
- Environmental lighting and sound effects
- Keyboard and mobile virtual controls
- Local game progress storage

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| Three.js | 3D graphics and rendering |
| React Three Fiber | React-based 3D scene management |
| Drei | 3D utilities |
| GSAP | Animations and cinematic transitions |
| Zustand | Game state management |
| Vite | Development and production builds |
| JavaScript | Core game logic |
| Lucide React | User interface icons |
| MetaPerson Creator | Custom 3D avatars |
| Google Antigravity | AI-assisted development |

## Development Journey

I started this project as a beginner in programming with a vision to create a personalized, interactive 3D adventure.

Using AI-assisted development, I transformed my original concept into a working web-based game through continuous experimentation, testing, debugging, and refinement.

My contributions included:

- Original concept and storyline creation
- Game environment and mission planning
- Character creation and customization
- Gameplay and interaction design
- AI prompt engineering
- Manual gameplay testing
- Bug identification and iterative refinement
- Git and GitHub project management

This project represents my journey of combining creativity, technology, artificial intelligence, and problem-solving to build an interactive digital experience.

## Game Controls

| Control | Action |
|---|---|
| W / A / S / D | Character movement |
| Arrow Keys | Character movement |
| Mouse Drag | Camera rotation |
| Mouse Scroll | Camera zoom |
| Shift | Run or faster movement |
| Space | Jump or ascend |
| E | Contextual interaction |
| K | Special item collection |
| R | Reset camera |

Additional controls and mission instructions are displayed during gameplay.

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git
- A WebGL-compatible browser

### Clone the Repository

```bash
git clone https://github.com/SOUNDAR-07/ADV.git
cd ADV
```

### Install Dependencies

```bash
npm ci
```

### Start the Game

```bash
npm run dev -- --host 0.0.0.0 --port 3005
```

Open `http://localhost:3005/` in your browser.

Repository access is required while the repository is private.

### Production Build

```bash
npm run build
```

### Run Regression Tests

```bash
node src/utils/runTests.mjs
```

## Project Structure

```text
ADV/
├── public/
│   └── models/
│       ├── avatars/
│       ├── animals/
│       └── animations/
├── scripts/
├── src/
│   ├── components/
│   ├── config/
│   ├── hooks/
│   ├── state/
│   └── utils/
├── index.html
├── package.json
└── vite.config.js
```

## Project Status

- Core Game Development: Completed
- GitHub Repository: Uploaded
- Online Deployment: Pending
- Cross-Device Verification: Pending

The game uses stylized real-time 3D graphics. Performance may vary depending on the device, browser, graphics hardware, and internet connection.

## Developer

**SOUNDAR-07**

Concept Creator | Game Designer | AI-Assisted Developer

GitHub: [SOUNDAR-07](https://github.com/SOUNDAR-07)

## Credits and Asset Rights

This project was developed using AI-assisted coding tools, open-source web technologies, and custom 3D assets.

Third-party assets remain subject to their respective licenses. Personal character assets must not be reused or redistributed without appropriate permission.

## Final Note

*An idea became a world. A world became an adventure.*

Built with creativity, curiosity, and the willingness to learn.
