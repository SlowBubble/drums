import * as banner from '../esModules/ephemeral-banner/index.js';
import { NoteOnEvt } from '../esModules/midi-data/midiEvent.js';
import * as sound from '../esModules/musical-sound/musicalSound.js';
import * as pubSub from '../esModules/pub-sub/pubSub.js';
import { charToNoteNum, noteNumToVelocity, noteToPercussion } from './mapping.js';

main();

function main() {
  // Add code to mark unmapped keys
  document.querySelectorAll('.key').forEach(keyElement => {
    const key = keyElement.getAttribute('data-key').toLowerCase();
    if (!charToNoteNum.hasOwnProperty(key)) {
      keyElement.classList.add('unmapped');
    }
  });

  const [soundPub, soundSub] = pubSub.make();
  const [readyPub, readySub] = pubSub.make();

  const eBanner = banner.setup();
  const musicalSound = new sound.MusicalSound({
    midiJs: window.MIDI, soundSub: soundSub, 
    eBanner: eBanner, readyPub: readyPub
  });

  let isConfigured = false;
  const pressedKeys = new Set();
  const activeNotes = new Set();  // Track active note numbers

  function updatePercussionDisplay() {
    const sortedNotes = Array.from(activeNotes).sort((a, b) => a - b);
    const names = sortedNotes.map(noteNum => noteToPercussion[noteNum]);
    document.getElementById('percussion-name').textContent = names.join(' | ');
  }
  
  window.addEventListener('keydown', evt => {
    // Special handling for Tab key
    if (evt.key === 'Tab') {
      evt.preventDefault();
      const key = 'Tab';
      if (!pressedKeys.has(key)) {
        pressedKeys.add(key);
        const keyElement = document.querySelector(`[data-key="${key}"]`);
        if (keyElement) {
          keyElement.classList.add('active');
        }
        if (!isConfigured) {
          musicalSound.configure([{
            channelNum: 0,
            instrumentName: sound.instruments.synth_drum,
          }]);
          isConfigured = true;
        }
        const noteNum = charToNoteNum[key];
        activeNotes.add(noteNum);
        musicalSound.execute(new NoteOnEvt({
          noteNum: noteNum,
          velocity: noteNumToVelocity[noteNum] || 90,
          channelNum: 0
        }));
        updatePercussionDisplay();
      }
      return;
    }

    const key = evt.key.toLowerCase();
    if (!charToNoteNum.hasOwnProperty(key) || pressedKeys.has(key)) {
      return;
    }
    
    pressedKeys.add(key);
    const noteNum = charToNoteNum[key];
    activeNotes.add(noteNum);

    // Add visual feedback
    const keyElement = document.querySelector(`[data-key="${key}"]`);
    if (keyElement) {
      keyElement.classList.add('active');
    }

    if (!isConfigured) {
      musicalSound.configure([{
        channelNum: 0,
        instrumentName: sound.instruments.synth_drum,
      }]);
      isConfigured = true;
    }

    musicalSound.execute(new NoteOnEvt({
      noteNum: noteNum,
      velocity: noteNumToVelocity[noteNum] || 90,
      channelNum: 0
    }));

    updatePercussionDisplay();
  });

  // Remove active class when key is released
  window.addEventListener('keyup', evt => {
    if (evt.key === 'Tab') {
      evt.preventDefault();
      const key = 'Tab';
      pressedKeys.delete(key);
      const noteNum = charToNoteNum[key];
      activeNotes.delete(noteNum);
      const keyElement = document.querySelector(`[data-key="${key}"]`);
      if (keyElement) {
        keyElement.classList.remove('active');
      }
      return;
    }

    const key = evt.key.toLowerCase();
    pressedKeys.delete(key);
    const noteNum = charToNoteNum[key];
    activeNotes.delete(noteNum);
    const keyElement = document.querySelector(`[data-key="${key}"]`);
    if (keyElement) {
      keyElement.classList.remove('active');
    }
  });
}

