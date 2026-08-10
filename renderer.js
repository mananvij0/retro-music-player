// ==========================================
// IMPORTS & DEPENDENCIES
// ==========================================

// ipcRenderer allows the frontend to communicate with the backend (main.js)
const { ipcRenderer } = require('electron');

// jsmediatags is a library that reads metadata (ID3 tags) from audio files (like album art)
const jsmediatags = require('jsmediatags');


// ==========================================
// DOM ELEMENT TARGETING
// ==========================================
// We grab references to all the HTML elements we need to manipulate using their IDs
const trackNameDisplay = document.getElementById('track-name');
const albumArtDisplay = document.getElementById('album-art'); 
const prevBtn = document.getElementById('prev-btn');
const playBtn = document.getElementById('play-btn');
const nextBtn = document.getElementById('next-btn');
const currentTimeDisplay = document.getElementById('current-time');
const totalTimeDisplay = document.getElementById('total-time');
const progressFill = document.getElementById('progress-fill');
const muteBtn = document.getElementById('mute-btn');
const volumeTrack = document.getElementById('volume-track');
const volumeFill = document.getElementById('volume-fill');
const volumeText = document.getElementById('volume-text');
const minBtn = document.getElementById('min-btn');
const closeBtn = document.getElementById('close-btn');
const container = document.querySelector('.app-container');
const settingsBtn = document.getElementById('settings-btn');
const settingsMenu = document.getElementById('settings-menu');
const selectFolderBtn = document.getElementById('select-folder-btn');
const progressTrack = document.getElementById('progress-track');


// ==========================================
// WINDOW CONTROL LOGIC
// ==========================================

// Minimize Window
minBtn.addEventListener('click', () => {
    // Add the CSS class that scales down and fades out the app
    container.classList.add('faded-out');
    
    // setTimeout waits 250 milliseconds (matching our CSS transition) before actually minimizing
    setTimeout(() => {
        ipcRenderer.send('minimize-window'); // Send message to main.js to minimize
    }, 250);
});

// Close Window
closeBtn.addEventListener('click', () => {
    container.classList.add('faded-out');
    
    setTimeout(() => {
        ipcRenderer.send('close-window'); // Send message to main.js to kill the app
    }, 250);
});

// Restore Window / Fade In
// Listens for a message from main.js saying the window was brought back from the taskbar
ipcRenderer.on('trigger-fade-in', () => {
    // Removing the invisible class triggers the CSS transition to naturally fade it back in
    container.classList.remove('faded-out');
});


// ==========================================
// SETTINGS MENU LOGIC
// ==========================================

// Toggle the Settings Dropdown visibility
settingsBtn.addEventListener('click', () => {
    settingsMenu.classList.toggle('show'); // Toggles the 'show' class on/off
});

// Global click listener to close the menu if the user clicks outside of it
document.addEventListener('click', (event) => {
    // Checks if the clicked target is NOT inside the menu and NOT the settings button itself
    if (!settingsMenu.contains(event.target) && event.target !== settingsBtn) {
        settingsMenu.classList.remove('show');
    }
});


// ==========================================
// AUDIO ENGINE STATE & VARIABLES
// ==========================================
let playlist = [];         // Array to hold all the playable song objects
let currentIndex = 0;      // Tracks which song in the array is currently playing
let isPlaying = false;     // Boolean tracking if music is actively outputting sound
let fadeTimeout;           // Stores the timer for the text crossfade animation
const audioPlayer = new Audio(); // Creates a native HTML5 Audio object (runs silently in background)


// ==========================================
// FOLDER SELECTION & TRACK LOADING
// ==========================================

// 1. Select Folder and Load Songs
selectFolderBtn.addEventListener('click', async () => {
    // .invoke() sends a request to main.js and WAITS for the array of songs to come back
    const songs = await ipcRenderer.invoke('open-folder-dialog');
    
    if (songs && songs.length > 0) {
        playlist = songs;      // Overwrite the current playlist
        currentIndex = 0;      // Reset back to the first song
        settingsMenu.classList.remove('show'); // Hide the UI menu
        
        loadTrack(currentIndex);
        playTrack();
    } else if (songs && songs.length === 0) {
        trackNameDisplay.textContent = "No supported files found!";
    }
});

// 2. Load Track Data & Metadata Function
function loadTrack(index) {
    if (playlist.length === 0) return; // Failsafe
    
    const track = playlist[index];
    
    // Format the local file path into a URL the browser can understand
    // .replace(/\\/g, '/') converts Windows backslashes into web forward slashes
    audioPlayer.src = `file://${track.path.replace(/\\/g, '/')}`;
    
    // --- TEXT FADE ANIMATION ---
    trackNameDisplay.classList.add('fade-out'); // Drop opacity to 0
    clearTimeout(fadeTimeout); // Cancel any previous pending animations
    
    fadeTimeout = setTimeout(() => {
        trackNameDisplay.textContent = track.name;     // Swap the text while invisible
        trackNameDisplay.classList.remove('fade-out'); // Bring opacity back to 1
    }, 300); 

    // --- EXTRACT ALBUM ART ---
    jsmediatags.read(track.path, {
        onSuccess: function(tag) {
            const picture = tag.tags.picture; // Look for embedded picture data
            
            if (picture) {
                // Convert raw binary image data into a Base64 string that CSS can render
                const buffer = Buffer.from(picture.data);
                const base64String = buffer.toString('base64');
                const imageUrl = `data:${picture.format};base64,${base64String}`;
                albumArtDisplay.style.backgroundImage = `url('${imageUrl}')`; // Apply as CSS background
            } else {
                albumArtDisplay.style.backgroundImage = ''; // Clear to fallback if no art exists
            }
        },
        onError: function(error) {
            console.log('Error reading tags, using default art.', error);
            albumArtDisplay.style.backgroundImage = '';
        }
    });
}


// ==========================================
// PLAYBACK CONTROLS
// ==========================================

// 3. Core Play & Pause Logic
function playTrack() {
    if (!audioPlayer.src) return; // Do nothing if no source is loaded
    audioPlayer.play();           // Trigger native HTML5 playback
    isPlaying = true;
    playBtn.textContent = 'II';   // Update UI button to Pause icon
}

function pauseTrack() {
    audioPlayer.pause();          // Pause native HTML5 playback
    isPlaying = false;
    playBtn.textContent = '▶';    // Update UI button to Play icon
}

// 4. Play/Pause Toggle Button
playBtn.addEventListener('click', () => {
    if (isPlaying) pauseTrack();
    else playTrack();
});

// 5. Next Button
nextBtn.addEventListener('click', () => {
    if (playlist.length === 0) return;
    
    // Math logic: Adds 1, but if it hits the length of the array, the modulo (%) wraps it to 0
    currentIndex = (currentIndex + 1) % playlist.length;
    loadTrack(currentIndex);
    playTrack(); 
});

// 6. Previous Button
prevBtn.addEventListener('click', () => {
    if (playlist.length === 0) return;
    
    // Math logic: Subtracts 1, but adds the full length first to prevent negative numbers before wrapping
    currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    loadTrack(currentIndex);
    playTrack(); 
});

// 7. Auto-advance when a song naturally finishes
audioPlayer.addEventListener('ended', () => {
    nextBtn.click(); // Programmatically simulates a user clicking the "Next" button
});


// ==========================================
// TIME TRACKING & PROGRESS BAR
// ==========================================
let isDragging = false; 
let wasPlayingBeforeDrag = false; 

// Helper function to turn raw seconds (e.g., 65) into standard minutes/seconds (e.g., 1:05)
function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    // Ternary operator (? :) adds a leading zero if seconds are less than 10
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Fires once the browser finishes analyzing the newly loaded audio file
audioPlayer.addEventListener('loadedmetadata', () => {
    totalTimeDisplay.textContent = formatTime(audioPlayer.duration);
    currentTimeDisplay.textContent = "0:00";
    progressFill.style.width = "0%";
});

// Fires continuously, multiple times a second, as the song plays
audioPlayer.addEventListener('timeupdate', () => {
    // We only update the visual bar automatically if the user isn't currently trying to drag it
    if (!isDragging) {
        currentTimeDisplay.textContent = formatTime(audioPlayer.currentTime);
        const progressPercent = (audioPlayer.currentTime / audioPlayer.duration) * 100;
        
        if (!isNaN(progressPercent)) {
            progressFill.style.width = `${progressPercent}%`; // Expands the white CSS bar
        }
    }
});


// ==========================================
// INTERACTIVE SLIDER (SCRUBBER) LOGIC
// ==========================================

// Helper function calculating exact mouse placement on the UI bar
function scrub(event) {
    // getBoundingClientRect returns the size of the element and its position relative to the viewport
    const rect = progressTrack.getBoundingClientRect();
    
    // Calculates how far (in pixels) the mouse is from the left edge of the track
    let offsetX = event.clientX - rect.left;
    
    // Math.max/min clamps the value so dragging outside the window doesn't break the bar
    offsetX = Math.max(0, Math.min(offsetX, rect.width));
    
    // Converts pixel position into a decimal percentage (e.g., 0.5 for 50%)
    const percent = offsetX / rect.width;
    
    // Updates UI visuals instantly
    progressFill.style.width = `${percent * 100}%`;
    currentTimeDisplay.textContent = formatTime(percent * audioPlayer.duration);
    
    // Updates the actual song playback time natively
    audioPlayer.currentTime = percent * audioPlayer.duration;
}

// 1. User clicks down on the track
progressTrack.addEventListener('mousedown', (event) => {
    isDragging = true;
    wasPlayingBeforeDrag = isPlaying; // Memorize if audio was playing before grabbing
    
    if (isPlaying) {
        audioPlayer.pause(); // Silently pause audio to prevent rapid stuttering while dragging
    }
    
    scrub(event); // Jump exactly to where the mouse clicked
});

// 2. User moves the mouse (attached to document so dragging outside the bar still works)
document.addEventListener('mousemove', (event) => {
    if (isDragging) scrub(event);
});

// 3. User releases the mouse click
document.addEventListener('mouseup', () => {
    if (isDragging) {
        isDragging = false; // Give control back to the timeupdate event
        
        // If it was playing before we clicked, automatically resume it now
        if (wasPlayingBeforeDrag) {
            audioPlayer.play(); 
        }
    }
});

// ==========================================
// VOLUME CONTROL LOGIC
// ==========================================
let currentVolume = 1; 
let isMuted = false;
let isDraggingVolume = false;

// 1. Toggle Mute
muteBtn.addEventListener('click', () => {
    if (isMuted) {
        audioPlayer.volume = currentVolume;
        volumeFill.style.width = `${currentVolume * 100}%`;
        volumeText.textContent = `${Math.round(currentVolume * 100)}%`;
        muteBtn.textContent = currentVolume < 0.5 ? '🔉' : '🔊';
        isMuted = false;
    } else {
        audioPlayer.volume = 0;
        volumeFill.style.width = '0%';
        volumeText.textContent = '0%';
        muteBtn.textContent = '🔇';
        isMuted = true;
    }
});

// 2. Volume Scrubber Function
function scrubVolume(event) {
    const rect = volumeTrack.getBoundingClientRect();
    let offsetX = event.clientX - rect.left;
    offsetX = Math.max(0, Math.min(offsetX, rect.width)); 
    
    currentVolume = offsetX / rect.width; 
    isMuted = false;
    audioPlayer.volume = currentVolume;
    
    // Update UI visuals
    volumeFill.style.width = `${currentVolume * 100}%`;
    volumeText.textContent = `${Math.round(currentVolume * 100)}%`; // Updates the text!
    
    if (currentVolume === 0) {
        muteBtn.textContent = '🔇';
        isMuted = true;
    } else if (currentVolume < 0.5) {
        muteBtn.textContent = '🔉';
    } else {
        muteBtn.textContent = '🔊';
    }
}

// 3. Mouse Events for dragging
volumeTrack.addEventListener('mousedown', (event) => {
    isDraggingVolume = true;
    scrubVolume(event);
});

document.addEventListener('mousemove', (event) => {
    if (isDraggingVolume) scrubVolume(event);
});

document.addEventListener('mouseup', () => {
    if (isDraggingVolume) isDraggingVolume = false;
});