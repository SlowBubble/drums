import * as banner from '../esModules/ephemeral-banner/index.js';
import { NoteOnEvt } from '../esModules/midi-data/midiEvent.js';
import * as sound from '../esModules/musical-sound/musicalSound.js';
import * as pubSub from '../esModules/pub-sub/pubSub.js';
import { charToNoteNum, loudChars, noteToPercussion } from './mapping.js';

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
        musicalSound.execute(new NoteOnEvt({
          noteNum: charToNoteNum[key],
          velocity: 90,
          channelNum: 0
        }));
      }
      const noteNum = charToNoteNum[key];
      const percussionName = noteToPercussion[noteNum] || 'Unknown';
      document.getElementById('percussion-name').textContent = percussionName;
      return;
    }

    const key = evt.key.toLowerCase();
    if (!charToNoteNum.hasOwnProperty(key) || pressedKeys.has(key)) {
      return;
    }
    
    pressedKeys.add(key);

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
      noteNum: charToNoteNum[key],
      velocity: loudChars.includes(key) ? 25 : 90,
      channelNum: 0
    }));

    const noteNum = charToNoteNum[key];
    const percussionName = noteToPercussion[noteNum] || 'Unknown';
    document.getElementById('percussion-name').textContent = percussionName;
  });

  // Remove active class when key is released
  window.addEventListener('keyup', evt => {
    if (evt.key === 'Tab') {
      evt.preventDefault();
      const key = 'Tab';
      pressedKeys.delete(key);
      const keyElement = document.querySelector(`[data-key="${key}"]`);
      if (keyElement) {
        keyElement.classList.remove('active');
      }
      document.getElementById('percussion-name').textContent = '';
      return;
    }

    const key = evt.key.toLowerCase();
    pressedKeys.delete(key);
    const keyElement = document.querySelector(`[data-key="${key}"]`);
    if (keyElement) {
      keyElement.classList.remove('active');
    }
    document.getElementById('percussion-name').textContent = '';
  });
}
