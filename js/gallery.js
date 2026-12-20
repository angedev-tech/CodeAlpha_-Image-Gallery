"use strict";

customElements.define("photo-gallery", class PhotoGallery extends HTMLElement {
  connectedCallback() {
    if (this.photos) return;
    this.grid = this.querySelector("#photo-grid");
    this.filters = this.querySelector("#filters");
    this.results = this.querySelector("#results");
    this.empty = this.querySelector("#empty");
    this.search = this.querySelector("#photo-search");
    this.category = "all";
    this.query = "";
    this.photos = Array.from(this.grid.querySelectorAll("figure"), (figure) => {
      const link = figure.querySelector("a");
      const image = link.querySelector("img");
      return {
        id: figure.id,
        category: figure.dataset.category,
        title: figure.querySelector("figcaption span:last-child").textContent,
        src: link.getAttribute("href"),
        thumbnail: image.getAttribute("src"),
        alt: image.alt,
        keywords: figure.dataset.keywords || "",
        width: Number(image.getAttribute("width")),
        height: Number(image.getAttribute("height")),
        figure,
        link
      };
    });

    const categories = ["All Photos", ...new Set(this.photos.map((photo) => photo.category))];
    this.categories = new Map();
    const fragment = document.createDocumentFragment();
    categories.forEach((name) => {
      const key = name === "All Photos" ? "all" : name.toLowerCase();
      const photos = name === "All Photos" ? this.photos : this.photos.filter((photo) => photo.category === name);
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.category = key;
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-controls", "photo-grid");
      const count = document.createElement("span");
      count.textContent = String(photos.length);
      button.append(document.createTextNode(name), count);
      this.categories.set(key, { name, photos, button });
      fragment.append(button);
    });
    this.filters.replaceChildren(fragment);
    this.filters.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-category]");
      if (button) this.select(button.dataset.category, true);
    });

    this.search.addEventListener("input", () => {
      this.query = this.normalize(this.search.value);
      this.apply();
    });
    this.search.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.search.value = "";
        this.query = "";
        this.apply();
        this.search.blur();
      }
    });
    this.querySelector(".clear-search").addEventListener("click", () => {
      this.search.value = "";
      this.query = "";
      this.search.focus();
      this.apply();
    });
    this.empty.querySelector('[data-action="clear-filters"]').addEventListener("click", () => {
      this.search.value = "";
      this.query = "";
      this.select("all", true);
      this.search.focus();
    });
    this.apply();
  }

  normalize(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
  }

  select(key, animate = false) {
    if (!this.categories.has(key)) key = "all";
    this.category = key;
    for (const [id, entry] of this.categories) {
      entry.button.setAttribute("aria-pressed", String(id === key));
    }
    this.apply(animate);
  }

  apply(animate = false) {
    const categoryPhotos = this.category === "all"
      ? this.photos
      : this.photos.filter((photo) => this.category === this.normalize(photo.category));
    this.visible = categoryPhotos.filter((photo) => {
      if (!this.query) return true;
      const haystack = this.normalize(`${photo.title} ${photo.category} ${photo.keywords} ${photo.alt}`);
      return haystack.includes(this.query);
    });

    const visibleIds = new Set(this.visible.map((photo) => photo.id));
    for (const photo of this.photos) photo.figure.hidden = !visibleIds.has(photo.id);
    this.empty.hidden = this.visible.length > 0;
    this.results.textContent = `${this.visible.length} ${this.visible.length === 1 ? "photo" : "photos"}`;
    this.querySelector(".clear-search").hidden = !this.search.value;
    if (animate) {
      this.grid.classList.remove("changed");
      void this.grid.offsetWidth;
      this.grid.classList.add("changed");
    }
  }

  showError(image) {
    if (!(image instanceof HTMLImageElement)) return;
    image.alt = "Preview unavailable";
  }
});
