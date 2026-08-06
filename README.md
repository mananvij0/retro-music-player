# 📼 Retro Music Player

A beautifully customized, frameless local music player built with Electron. Featuring a nostalgic pixel-art aesthetic, dynamic album art extraction, and a fully interactive custom scrubber.

## ✨ Features

*   **Local Audio Playback:** Select any folder on your computer to instantly load and play your local music files (`.mp3`, `.wav`, `.m4a`, etc.).
*   **Dynamic Album Art:** Automatically extracts and displays embedded ID3 metadata tags (cover art) directly from your audio files.
*   **Custom Frameless UI:** A fully draggable, borderless window with an 8-bit visual style and custom window controls.
*   **Interactive Scrubber:** Click and drag the custom star slider to seek through tracks seamlessly.
*   **Continuous Play:** Automatically progresses to the next track in your folder when a song finishes.

## 🛠️ Tech Stack

*   **Frontend:** HTML5, CSS3, Vanilla JavaScript
*   **Backend/Framework:** [Electron](https://www.electronjs.org/) (Node.js)
*   **Libraries:** [jsmediatags](https://www.npmjs.com/package/jsmediatags) (for metadata extraction)

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation
1. Clone this repository or download the source code.
2. Open your terminal in the project directory.
3. Install the required dependencies:
   ```bash
   npm install