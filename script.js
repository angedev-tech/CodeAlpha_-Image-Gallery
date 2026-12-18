"use strict";

// Image paths are relative to index.html.
const photos = [
  { title: "At the Foot of the Peaks", category: "Nature", alt: "Mountain peaks overlooking a rugged landscape", source: "images/mountain-peaks.png" },
  { title: "City Lines", category: "Architecture", alt: "An upward view of city buildings", source: "images/city-lines.png" },
  { title: "Window to the World", category: "Technology", alt: "An open laptop on a desk", source: "images/window-to-the-world.png" },
  { title: "Paris Getaway", category: "Travel", alt: "The Eiffel Tower above the rooftops of Paris", source: "images/paris-getaway.png" },
  { title: "Direct Gaze", category: "Portraits", alt: "Close-up portrait of a woman", source: "images/direct-gaze.png" },
  { title: "Under the Canopy", category: "Nature", alt: "Dense forest in shades of green", source: "images/under-the-canopy.png" },
  { title: "Beyond the Facade", category: "Architecture", alt: "Facade of a building", source: "images/building-facade.png" },
  { title: "Inside the Circuits", category: "Technology", alt: "Close-up of electronic components", source: "images/inside-the-circuits.png" },
  { title: "Along the Water", category: "Travel", alt: "A canal lined with buildings in Venice", source: "images/venice-canal.png" },
  { title: "A Quiet Moment", category: "Portraits", alt: "Portrait of a woman looking toward the camera", source: "images/quiet-moment.png" },
  { title: "Misty Forest", category: "Nature", alt: "Trees in a woodland landscape", source: "images/misty-forest.png" },
  { title: "Island Bound", category: "Travel", alt: "Coastal landscape in Southeast Asia", source: "images/island-bound.png" },
];

const filters = document.querySelector("#filters");
const gallery = document.querySelector("#gallery");
const resultCount = document.querySelector("#result-count");
const empty = document.querySelector("#empty");
const lightbox = document.querySelector("#lightbox");
const largeImage = document.querySelector("#large-image");
const photoTitle = document.querySelector("#photo-title");
const position = document.querySelector("#position");
const previous = document.querySelector(".previous");
const next = document.querySelector(".next");

let visiblePhotos = [];
let currentIndex = 0;
let opener;

function createCard(photo, index) {
  const card = document.createElement("button");
  card.className = "card";
  card.type = "button";
  card.setAttribute("aria-label", `Enlarge “${photo.title}” — ${photo.alt}`);
  card.innerHTML = '<img><span class="card-caption"><span class="card-category"></span><span class="card-title"></span></span><span class="expand" aria-hidden="true">⤢</span>';

  const thumbnail = card.querySelector("img");
  thumbnail.alt = photo.alt;
  thumbnail.loading = index < 4 ? "eager" : "lazy";
  thumbnail.decoding = "async";
  thumbnail.src = photo.source;
  card.querySelector(".card-category").textContent = photo.category;
  card.querySelector(".card-title").textContent = photo.title;
  card.addEventListener("click", () => {
    opener = card;
    currentIndex = index;
    showPhoto();
    lightbox.showModal();
  });
  return card;
}

function selectCategory(category) {
  visiblePhotos = category === "All" ? photos : photos.filter((photo) => photo.category === category);
  for (const button of filters.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.textContent === category));
  }
  gallery.replaceChildren(...visiblePhotos.map(createCard));
  empty.hidden = visiblePhotos.length > 0;
  resultCount.textContent = `${visiblePhotos.length} ${visiblePhotos.length > 1 ? "photos" : "photo"}`;
}

function showPhoto() {
  const photo = visiblePhotos[currentIndex];
  largeImage.alt = photo.alt;
  largeImage.src = photo.source;
  photoTitle.textContent = photo.title;
  position.textContent = `${currentIndex + 1} / ${visiblePhotos.length}`;
  // aria-disabled keeps the navigation button focusable at either end.
  previous.setAttribute("aria-disabled", String(currentIndex === 0));
  next.setAttribute("aria-disabled", String(currentIndex === visiblePhotos.length - 1));
}

function navigate(direction) {
  const target = currentIndex + direction;
  if (target < 0 || target >= visiblePhotos.length) return;
  currentIndex = target;
  showPhoto();
}

for (const category of ["All", "Nature", "Architecture", "Technology", "Travel", "Portraits"]) {
  const button = document.createElement("button");
  button.className = "filter";
  button.type = "button";
  button.textContent = category;
  button.addEventListener("click", () => selectCategory(category));
  filters.append(button);
}

previous.addEventListener("click", () => navigate(-1));
next.addEventListener("click", () => navigate(1));
lightbox.querySelector(".close").addEventListener("click", () => lightbox.close());

// The native dialog handles Escape and keeps focus inside the lightbox.
lightbox.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  navigate(event.key === "ArrowLeft" ? -1 : 1);
});

let startedOutside = false;
lightbox.addEventListener("pointerdown", (event) => {
  startedOutside = event.target === lightbox;
});
lightbox.addEventListener("click", (event) => {
  if (startedOutside && event.target === lightbox) lightbox.close();
  startedOutside = false;
});
lightbox.addEventListener("close", () => {
  startedOutside = false;
  opener?.focus();
});

selectCategory("All");

