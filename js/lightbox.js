"use strict";

customElements.define("photo-viewer", class PhotoViewer extends HTMLElement {
  connectedCallback() {
    if (this.dialog) return;
    this.dialog = this.querySelector("dialog");
    this.stage = this.querySelector(".stage");
    this.status = this.querySelector(".feedback");
    this.retry = this.querySelector('[data-action="retry"]');
    this.closeButton = this.querySelector('[data-action="close"]');
    this.previous = this.querySelector('[data-action="previous"]');
    this.next = this.querySelector('[data-action="next"]');
    this.zoom = 1;
    this.slideshowTimer = null;

    this.dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.dismiss();
    });
    this.dialog.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft") this.move(-1);
      if (event.key === "ArrowRight") this.move(1);
      if (event.key === "+" || event.key === "=") this.setZoom(this.zoom + 0.25);
      if (event.key === "-") this.setZoom(this.zoom - 0.25);
      if (event.key === "0") this.setZoom(1);
    });
    this.dialog.addEventListener("click", (event) => {
      const action = event.target.closest("button")?.dataset.action;
      if (action === "close") this.dismiss();
      if (action === "previous") this.move(-1);
      if (action === "next") this.move(1);
      if (action === "retry") this.load();
      if (action === "zoom-in") this.setZoom(this.zoom + 0.25);
      if (action === "zoom-out") this.setZoom(this.zoom - 0.25);
      if (action === "fullscreen") this.toggleFullscreen();
      if (action === "slideshow") this.toggleSlideshow();
      if (action === "favorite") this.dispatchEvent(new CustomEvent("togglefavorite", { detail: this.photos[this.index].id }));
      if (action === "share") this.dispatchEvent(new CustomEvent("sharephoto", { detail: this.photos[this.index].id }));
    });
    this.bindGestures();
  }

  show(photos, index, opener) {
    this.photos = photos;
    this.index = index;
    if (!this.dialog.open) this.opener = opener;
    this.stopSlideshow();
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
  }

  move(step) {
    const target = this.index + step;
    if (!this.photos[target]) return;
    this.index = target;
    this.render();
    this.dispatchEvent(new CustomEvent("photochange", { detail: this.photos[target].id }));
  }

  render() {
    const photo = this.photos[this.index];
    this.setZoom(1);
    this.querySelector("#photo-title").textContent = photo.title;
    this.querySelector("#photo-category").textContent = photo.category;
    this.querySelector("#position").textContent = `${this.index + 1} / ${this.photos.length}`;
    this.querySelector(".sr-only").textContent = `Photo ${this.index + 1} of ${this.photos.length}. ${photo.alt}`;
    this.previous.setAttribute("aria-disabled", String(this.index === 0));
    this.next.setAttribute("aria-disabled", String(this.index === this.photos.length - 1));
    this.load();
  }

  load() {
    const photo = this.photos[this.index];
    if (document.activeElement === this.retry) this.closeButton.focus();
    this.retry.hidden = true;
    this.status.textContent = "Loading photo…";
    this.image?.remove();
    const image = new Image(photo.width, photo.height);
    image.alt = photo.alt;
    image.decoding = "async";
    this.image = image;
    image.onload = async () => {
      if (image !== this.image) return;
      try { await image.decode?.(); } catch {}
      if (image !== this.image) return;
      this.status.textContent = "";
      this.stage.append(image);
      if (this.photos[this.index + 1]) {
        const nextImage = new Image();
        nextImage.fetchPriority = "low";
        nextImage.src = this.photos[this.index + 1].src;
      }
    };
    image.onerror = () => {
      if (image !== this.image) return;
      this.status.textContent = "We couldn't load this photo.";
      this.retry.hidden = false;
    };
    image.src = photo.src;
  }

  setZoom(value) {
    this.zoom = Math.min(3, Math.max(1, value));
    if (this.image) this.image.style.transform = `scale(${this.zoom})`;
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) this.dialog.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  toggleSlideshow() {
    const button = this.querySelector('[data-action="slideshow"]');
    if (this.slideshowTimer) {
      this.stopSlideshow();
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", "Start slideshow");
      button.textContent = "▶";
    } else {
      button.setAttribute("aria-pressed", "true");
      button.setAttribute("aria-label", "Stop slideshow");
      button.textContent = "Ⅱ";
      this.slideshowTimer = setInterval(() => {
        if (this.index < this.photos.length - 1) this.move(1);
        else this.index = 0, this.render();
      }, 3000);
    }
  }

  stopSlideshow() {
    if (this.slideshowTimer) clearInterval(this.slideshowTimer);
    this.slideshowTimer = null;
  }

  bindGestures() {
    let start = null;
    this.dialog.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch" || event.isPrimary !== true) return;
      start = { x: event.clientX, y: event.clientY };
    });
    this.dialog.addEventListener("pointerup", (event) => {
      if (!start) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) this.move(dx < 0 ? 1 : -1);
    });
  }

  dismiss() {
    this.stopSlideshow();
    this.image?.remove();
    this.image = null;
    this.dialog.close();
    this.opener?.focus({ preventScroll: true });
  }
});
