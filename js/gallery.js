"use strict";

// Le HTML est la source des données, y compris quand le script ne se charge pas.
customElements.define("photo-gallery", class PhotoGallery extends HTMLElement {
  connectedCallback() {
    if (this.photos) return;
    this.grid = this.querySelector("#gallery");
    this.filters = this.querySelector("#filters");
    this.results = this.querySelector("#results");
    this.empty = this.querySelector("#empty");
    this.photos = Array.from(this.grid.querySelectorAll("figure"), (figure) => {
      const link = figure.querySelector("a");
      const image = link.querySelector("img");
      const title = figure.querySelector("figcaption span:last-child").textContent;
      return {
        id: figure.id, category: figure.dataset.category, title,
        src: link.getAttribute("href"), thumbnail: image.getAttribute("src"),
        alt: image.alt, width: Number(image.getAttribute("width")),
        height: Number(image.getAttribute("height")), figure, link
      };
    });

    const names = new Set(Array.from(this.filters.children, (link) => link.dataset.name));
    for (const photo of this.photos) names.add(photo.category);
    const buttons = document.createDocumentFragment();
    this.categories = new Map();
    for (const name of names) {
      const key = name.toLowerCase();
      const photos = this.photos.filter((photo) => key === "all" || photo.category === name);
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.category = key;
      button.setAttribute("aria-controls", "gallery");
      const count = document.createElement("span");
      count.textContent = photos.length;
      button.append(name, " ", count);
      this.categories.set(key, { name, photos, button });
      buttons.append(button);
    }

    this.grid.addEventListener("error", (event) => this.showError(event.target), true);
    this.grid.addEventListener("click", (event) => {
      const retry = event.target.closest(".thumbnail-error button");
      if (!retry) return;
      const figure = retry.closest("figure");
      const link = figure.querySelector("a");
      const image = link.querySelector("img");
      retry.parentElement.remove();
      image.hidden = false;
      link.focus({ preventScroll: true });
      image.srcset = image.getAttribute("srcset");
    });
    for (const image of this.grid.querySelectorAll("img")) {
      if (image.complete && !image.naturalWidth) this.showError(image);
    }
    this.select(location.hash.slice(1).toLowerCase());
    this.filters.replaceChildren(buttons);
    this.filters.setAttribute("aria-label", "Photo categories");
    this.grid.addEventListener("animationend", () => this.grid.classList.remove("changed"));
  }

  select(key, animate = false) {
    if (!this.categories.has(key)) key = "all";
    if (key === this.category) return;
    const { name, photos } = this.categories.get(key);
    this.category = key;
    this.visible = photos;
    this.grid.dataset.category = key;
    for (const [id, entry] of this.categories) {
      entry.button.setAttribute("aria-pressed", String(id === key));
    }
    for (const photo of this.photos) {
      photo.figure.hidden = key !== "all" && photo.category !== name;
    }
    this.empty.hidden = photos.length > 0;
    const label = document.createElement("span");
    label.className = "sr-only";
    label.textContent = name + ", ";
    this.results.replaceChildren(label, photos.length + (photos.length === 1 ? " photo" : " photos"));
    if (animate) this.grid.classList.add("changed");
  }

  showError(image) {
    if (!(image instanceof HTMLImageElement) || image.hidden) return;
    image.hidden = true;
    const message = document.createElement("div");
    message.className = "thumbnail-error";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = "Preview unavailable. Check your connection.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Try again";
    message.append(status, retry);
    image.parentElement.after(message);
  }
});
