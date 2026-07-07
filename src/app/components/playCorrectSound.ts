const CORRECT_SOUNDS = [
  "/sounds/Correct/gta-san-andreas-mission-complete-sound-hq.mp3",
  "/sounds/Correct/the-weeknd-rizzz.mp3",
];

const INCORRECT_SOUNDS = [
  "/sounds/Incorrect/studio-audience-awwww-sound-fx.mp3",
  "/sounds/Incorrect/galaxy-brain-meme-3.mp3",
  "/sounds/Incorrect/ceeday-huh-sound-effect.mp3",
];

function play(src: string) {
  try {
    new Audio(src).play();
  } catch {
    // audio play may be blocked by browser autoplay policy
  }
}

export function playCorrectSound() {
  play(CORRECT_SOUNDS[Math.floor(Math.random() * CORRECT_SOUNDS.length)]);
}

export function playIncorrectSound() {
  play(INCORRECT_SOUNDS[Math.floor(Math.random() * INCORRECT_SOUNDS.length)]);
}
