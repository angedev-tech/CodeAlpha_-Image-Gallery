"use strict";

(() => {
  const gallery = document.querySelector("photo-gallery");
  const viewer = document.querySelector("photo-viewer");
  const favoritesKey = "frameflow-favorites";
  const themeKey = "frameflow-theme";
  const viewKey = "frameflow-view";
  let favorites = new Set();

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      if (value === null) return fallback;
      try { return JSON.parse(value); } catch { return value; }
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
    } catch {
      toast("Unable to save your preference", "warning");
    }
  }

  const storedFavorites = readStorage(favoritesKey, []);
  if (Array.isArray(storedFavorites)) {
    favorites = new Set(storedFavorites.filter((id) =>
      typeof id === "string" && document.querySelector(`#${CSS.escape(id)}`)
    ));
  }

  function toast(message) {
    const region = document.querySelector(".toast-region");
    const item = document.createElement("div");
    item.className = "toast";
    item.setAttribute("role", "status");
    item.innerHTML = '<span aria-hidden="true">✓</span><p></p><button type="button" aria-label="Close notification">×</button>';
    item.querySelector("p").textContent = message;
    item.querySelector("button").addEventListener("click", () => item.remove());
    region.append(item);
    setTimeout(() => item.remove(), 3000);
  }

  function updateFavorites() {
    document.querySelectorAll(".favorite-count").forEach((node) => node.textContent = String(favorites.size));
    document.querySelectorAll("[data-action=\"favorite\"]").forEach((button) => {
      const figure = button.closest("figure");
      const id = figure?.id || viewer?.photos?.[viewer.index]?.id;
      const active = id && favorites.has(id);
      button.setAttribute("aria-pressed", String(Boolean(active)));
      button.textContent = active ? "♥" : "♡";
    });
  }

  function syncRoute() {
    const hash = location.hash.slice(1).toLowerCase();
    if (hash === "favorites") {
      document.querySelector("#favorites").hidden = false;
      renderFavorites();
      return;
    }
    document.querySelector("#favorites").hidden = true;
    if (gallery.categories?.has(hash)) gallery.select(hash, true);
    else if (!hash || ["all", "top", "main", "gallery", "collections", "about"].includes(hash)) gallery.select("all", false);
  }

  function toggleFavorite(id) {
    if (!id) return;
    if (favorites.has(id)) {
      favorites.delete(id);
      toast("Removed from favorites");
    } else {
      favorites.add(id);
      toast("Added to favorites");
    }
    writeStorage(favoritesKey, [...favorites]);
    updateFavorites();
    renderFavorites();
  }

  function renderFavorites() {
    const section = document.querySelector("#favorites");
    const grid = document.querySelector("#favorites-grid");
    const empty = document.querySelector("#favorites-empty");
    const photos = gallery.photos.filter((photo) => favorites.has(photo.id));
    section.hidden = !location.hash.includes("favorites");
    grid.replaceChildren();
    empty.hidden = photos.length > 0;
    for (const photo of photos) {
      const card = document.createElement("article");
      card.className = "favorite-card";
      card.innerHTML = '<img loading="lazy" decoding="async"><button type="button" aria-label="Remove from favorites">♥</button>';
      const image = card.querySelector("img");
      image.src = photo.thumbnail;
      image.alt = photo.alt;
      card.querySelector("button").addEventListener("click", () => toggleFavorite(photo.id));
      card.addEventListener("click", (event) => {
        if (event.target.closest("button")) return;
        const favoritePhotos = gallery.photos.filter((item) => favorites.has(item.id));
        const index = favoritePhotos.findIndex((item) => item.id === photo.id);
        viewer.show(favoritePhotos, index, image);
      });
      grid.append(card);
    }
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    writeStorage(themeKey, theme);
    const button = document.querySelector(".theme-toggle");
    const light = theme === "light";
    button.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
  }

  let savedTheme = null;
  try { savedTheme = localStorage.getItem(themeKey); } catch {}
  setTheme(savedTheme === "light" ? "light" : "dark");

  document.querySelector(".theme-toggle").addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  });

  const menu = document.querySelector("#mobile-menu");
  const menuToggle = document.querySelector(".menu-toggle");
  function closeMenu() {
    menu.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    document.body.style.overflow = "";
  }
  menuToggle.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  });
  menu.querySelector(".menu-close").addEventListener("click", closeMenu);
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      closeMenu();
      menuToggle.focus();
      return;
    }
    if (event.key === "Escape" && viewer.dialog?.open) {
      event.preventDefault();
      viewer.dismiss();
    }
  }, true);

  const search = document.querySelector("#photo-search");
  document.querySelector(".search-trigger").addEventListener("click", () => {
    search.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => search.focus(), 300);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    event.preventDefault();
    search.scrollIntoView({ behavior: "smooth", block: "center" });
    search.focus();
  });

  document.querySelector("#photo-grid").addEventListener("click", (event) => {
    const figure = event.target.closest("figure");
    if (!figure) return;
    const photo = gallery.photos.find((item) => item.id === figure.id);
    const action = event.target.closest("button")?.dataset.action;
    if (action === "favorite") {
      event.preventDefault();
      toggleFavorite(figure.id);
      return;
    }
    if (action === "share") {
      event.preventDefault();
      sharePhoto(photo);
      return;
    }
    if (action === "open" || event.target.closest("a") || event.target.tagName === "IMG") {
      event.preventDefault();
      const index = gallery.visible.findIndex((item) => item.id === photo.id);
      viewer.show(gallery.visible, index, figure.querySelector("a"));
    }
  });

  async function sharePhoto(photo) {
    const url = new URL(location.href);
    url.hash = `photo=${photo.id}`;
    try {
      if (navigator.share) await navigator.share({ title: photo.title, text: photo.alt, url: url.toString() });
      else if (navigator.clipboard) await navigator.clipboard.writeText(url.toString());
      else throw new Error("Clipboard unavailable");
      toast("Link copied successfully");
    } catch (error) {
      if (error?.name !== "AbortError") toast("Unable to share this photo");
    }
  }

  gallery.filters.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) {
      history.replaceState(null, "", `#${button.dataset.category}`);
      gallery.select(button.dataset.category, true);
    }
  });

  const collections = ["Nature", "Architecture", "Technology", "Travel", "Portraits"];
  const collectionGrid = document.querySelector("#collections-grid");
  collections.forEach((name) => {
    const photo = gallery.photos.find((item) => item.category === name);
    const count = gallery.photos.filter((item) => item.category === name).length;
    const card = document.createElement("article");
    card.className = "collection-card";
    card.innerHTML = "<img loading=\"lazy\" decoding=\"async\"><button type=\"button\"><strong></strong><span></span></button>";
    card.querySelector("img").src = photo.thumbnail;
    card.querySelector("img").alt = "";
    card.querySelector("strong").textContent = name;
    card.querySelector("span").textContent = `${count} ${count === 1 ? "photograph" : "photographs"}  →`;
    card.querySelector("button").addEventListener("click", () => {
      gallery.select(name.toLowerCase(), true);
      document.querySelector("#gallery").scrollIntoView({ behavior: "smooth" });
      history.replaceState(null, "", `#${name.toLowerCase()}`);
    });
    collectionGrid.append(card);
  });

  let savedView = readStorage(viewKey, "grid");
  if (typeof savedView !== "string") savedView = "grid";
  if (!["grid", "masonry", "focus"].includes(savedView)) savedView = "grid";
  function setView(view) {
    gallery.grid.dataset.view = view;
    writeStorage(viewKey, view);
    document.querySelectorAll("[data-view]").forEach((button) => {
      if (button.matches(".view-switcher button")) button.setAttribute("aria-pressed", String(button.dataset.view === view));
    });
  }
  document.querySelectorAll(".view-switcher button").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  setView(savedView);

  const heroImages = ["mountain-peaks", "direct-gaze", "city-lines", "paris-getaway", "under-the-canopy", "window-to-the-world", "building-facade", "quiet-moment", "inside-the-circuits", "venice-canal", "island-bound", "misty-forest"];
  let heroIndex = 0;
  let heroPaused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroImage = document.querySelector(".hero-media img");
  const heroProgress = document.querySelector(".hero-progress span");
  const heroToggle = document.querySelector('[data-hero="toggle"]');

  function showHero(index) {
    heroIndex = (index + heroImages.length) % heroImages.length;
    const photo = gallery.photos.find((item) => item.id === heroImages[heroIndex]);
    heroImage.style.opacity = "0";
    setTimeout(() => {
      heroImage.src = photo.src;
      heroImage.alt = "";
      heroImage.style.opacity = ".92";
    }, 180);
    document.querySelector("[data-hero-current]").textContent = String(heroIndex + 1).padStart(2, "0");
  }
  document.querySelector('[data-hero="previous"]').addEventListener("click", () => showHero(heroIndex - 1));
  document.querySelector('[data-hero="next"]').addEventListener("click", () => showHero(heroIndex + 1));
  heroToggle.addEventListener("click", () => {
    heroPaused = !heroPaused;
    heroToggle.setAttribute("aria-pressed", String(heroPaused));
    heroToggle.setAttribute("aria-label", heroPaused ? "Play slideshow" : "Pause slideshow");
    heroToggle.textContent = heroPaused ? "▶" : "Ⅱ";
    heroProgress.classList.toggle("running", !heroPaused);
  });
  heroToggle.textContent = heroPaused ? "▶" : "Ⅱ";
  heroToggle.setAttribute("aria-pressed", String(heroPaused));
  heroToggle.setAttribute("aria-label", heroPaused ? "Play slideshow" : "Pause slideshow");
  if (!heroPaused) heroProgress.classList.add("running");
  setInterval(() => {
    if (!heroPaused && !document.hidden) showHero(heroIndex + 1);
  }, 7000);

  document.querySelector(".back-to-top").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  window.addEventListener("scroll", () => {
    document.querySelector(".site-header").classList.toggle("scrolled", window.scrollY > 20);
    document.querySelector(".back-to-top").classList.toggle("visible", window.scrollY > 600);
  }, { passive: true });
  document.querySelector("[data-year]").textContent = String(new Date().getFullYear());

  document.querySelectorAll("[data-favorites-link]").forEach((link) => link.addEventListener("click", () => {
    document.querySelector("#favorites").hidden = false;
    renderFavorites();
  }));

  window.addEventListener("hashchange", syncRoute);
  window.addEventListener("popstate", syncRoute);

  viewer.addEventListener("togglefavorite", (event) => toggleFavorite(event.detail));
  viewer.addEventListener("sharephoto", (event) => {
    const photo = gallery.photos.find((item) => item.id === event.detail);
    if (photo) sharePhoto(photo);
  });
  viewer.dialog.addEventListener("click", (event) => {
    if (event.target === viewer.dialog) viewer.dismiss();
  });

  const sharedMatch = location.hash.match(/^#photo=(.+)$/);
  if (sharedMatch) {
    const index = gallery.photos.findIndex((photo) => photo.id === sharedMatch[1]);
    if (index >= 0) viewer.show(gallery.photos, index, gallery.photos[index].link);
  }

  updateFavorites();
  renderFavorites();
  syncRoute();
})();
