"use strict";

// Les composants sont chargés avec defer pour fonctionner aussi en ouverture locale.
(() => {
  const gallery = document.querySelector("photo-gallery");
  const viewer = document.querySelector("photo-viewer");
  if (!gallery.categories) return;
  const supportsViewer = typeof viewer.dialog?.showModal === "function";

  function select(key) {
    if (key === gallery.category) return;
    try {
      history.pushState(null, "", "#" + key);
    } catch {
      location.hash = key;
    }
    gallery.select(key, true);
  }

  gallery.filters.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) select(button.dataset.category);
  });
  gallery.empty.querySelector("button").addEventListener("click", () => {
    select("all");
    gallery.categories.get("all").button.focus();
  });

  // Les liens internes ne doivent pas effacer la catégorie partageable.
  for (const link of document.querySelectorAll(".skip, footer a")) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const destination = document.querySelector(link.hash);
      destination.scrollIntoView();
      destination.focus({ preventScroll: true });
    });
  }

  function restore() {
    const key = location.hash.slice(1).toLowerCase();
    const state = history.state;
    if (supportsViewer && viewer.dialog.open && !state?.galleryPhoto) viewer.hide();
    gallery.select(key);
    if (!supportsViewer || !state?.galleryPhoto) return;
    const index = gallery.visible.findIndex((photo) => photo.id === state.galleryPhoto);
    if (index < 0) return;
    const origin = gallery.visible.find((photo) => photo.id === state.origin);
    viewer.show(gallery.visible, index, (origin || gallery.visible[index]).link);
  }
  window.addEventListener("popstate", restore);
  window.addEventListener("hashchange", () => gallery.select(location.hash.slice(1).toLowerCase()));
  if (!supportsViewer) return;

  for (const photo of gallery.photos) {
    photo.link.setAttribute("aria-haspopup", "dialog");
    photo.link.removeAttribute("aria-labelledby");
    photo.link.setAttribute("aria-label", "View photo: " + photo.title + ". " + photo.alt);
  }
  gallery.grid.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const index = gallery.visible.findIndex((photo) => photo.link === link);
    if (index < 0) return;
    event.preventDefault();
    const id = gallery.visible[index].id;
    viewer.show(gallery.visible, index, link);
    // Une seule entrée par ouverture, quel que soit le nombre de photos vues.
    try {
      history.pushState({ galleryPhoto: id, origin: id }, "");
    } catch {
      // Le dialogue reste utilisable si le navigateur interdit l'historique local.
    }
  });
  viewer.addEventListener("photochange", (event) => {
    if (history.state?.galleryPhoto) {
      history.replaceState({ galleryPhoto: event.detail, origin: history.state.origin }, "");
    }
  });
  viewer.addEventListener("dismiss", () => {
    if (history.state?.galleryPhoto) history.back();
  });
  restore();
})();
