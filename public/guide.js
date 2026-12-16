const contents = document.querySelector(".contents");
const extra = document.querySelector("#node");

function revealExtra() {
  if (location.hash === "#node") extra.open = true;
}

revealExtra();
window.addEventListener("hashchange", revealExtra);
document.addEventListener("click", (event) => {
  if (!contents.contains(event.target) || event.target.closest("a"))
    contents.open = false;
  if (event.target.closest('a[href="#node"]')) extra.open = true;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && contents.open) {
    contents.open = false;
    contents.querySelector("summary").focus();
  }
});
const progress = document.querySelector(".progress");
function showProgress() {
  const range = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform =
    "scaleX(" + Math.max(0, Math.min(1, scrollY / (range || 1))) + ")";
}
window.addEventListener("scroll", showProgress, { passive: true });
new ResizeObserver(showProgress).observe(document.body);

for (const button of document.querySelectorAll(".snippet button")) {
  let timer;
  button.addEventListener("click", async () => {
    const box = button.closest(".snippet").querySelector("pre");
    try {
      await navigator.clipboard.writeText(box.textContent);
      button.textContent = "Скопировано ✓";
    } catch {
      window.getSelection().selectAllChildren(box);
      button.textContent = "Нажми ⌘ C";
    }
    clearTimeout(timer);
    timer = setTimeout(() => (button.textContent = "Скопировать"), 2200);
  });
}

const music = document.querySelector("audio");
const sound = document.querySelector(".sound");
const track = document.querySelector("#track");
const label = Array.from(track.childNodes);
music.volume = 0.28;
function updateSound() {
  sound.dataset.playing = String(!music.paused);
  sound.setAttribute(
    "aria-label",
    music.paused ? "Включить музыку" : "Выключить музыку",
  );
}
music.addEventListener("play", updateSound);
music.addEventListener("pause", updateSound);

// A first visit may require user activation even when sound is enabled.
const preference = "paseo.music";
const activation = new AbortController();
function startOnGesture(event) {
  if (
    sound.contains(event.target) ||
    event.repeat ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey
  )
    return;
  playMusic(true);
}

async function playMusic(automatic) {
  track.replaceChildren(...label);
  track.classList.remove("error");
  try {
    await music.play();
    activation.abort();
  } catch (error) {
    if (error.name === "AbortError") return;
    updateSound();
    if (automatic && error.name === "NotAllowedError") {
      for (const type of ["click", "keydown", "touchend"]) {
        document.addEventListener(type, startOnGesture, {
          signal: activation.signal,
        });
      }
      return;
    }
    track.textContent = "Музыка не загрузилась. Нажми ещё раз";
    track.classList.add("error");
    setTimeout(() => track.classList.remove("error"), 3500);
  }
}

sound.addEventListener("click", () => {
  activation.abort();
  const turnOn = music.paused;
  if (turnOn) playMusic(false);
  else music.pause();
  try {
    localStorage.setItem(preference, turnOn ? "on" : "off");
  } catch {
    // The control still works if browser storage is disabled.
  }
});

let enabled = true;
try {
  enabled = localStorage.getItem(preference) !== "off";
} catch {
  // Start with the default in private browsing.
}
if (enabled) playMusic(true);
