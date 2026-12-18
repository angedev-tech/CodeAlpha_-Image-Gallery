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

    this.dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.dismiss();
    });
    this.dialog.addEventListener("keydown", (event) => {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      this.move(event.key === "ArrowLeft" ? -1 : 1);
    });
    this.dialog.addEventListener("click", (event) => {
      const action = event.target.closest("button")?.dataset.action;
      if (action === "close") this.dismiss();
      if (action === "previous") this.move(-1);
      if (action === "next") this.move(1);
      if (action === "retry") this.load();
      if (this.outside && this.isBackground(event.target)) this.dismiss();
      this.outside = false;
    });
    this.bindGestures();
  }

  isBackground(target) {
    return target === this.dialog || target === this.stage;
  }

  bindGestures() {
    // Le zoom à deux doigts et le défilement vertical restent natifs.
    this.dialog.addEventListener("pointerdown", (event) => {
      this.outside = this.isBackground(event.target);
      this.start = null;
      if (!event.isPrimary || event.pointerType !== "touch" || !this.stage.contains(event.target)) return;
      this.start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    this.dialog.addEventListener("pointercancel", () => {
      this.start = null;
      this.outside = false;
    });
    this.dialog.addEventListener("pointerup", (event) => {
      if (event.pointerId !== this.start?.id) return;
      const dx = event.clientX - this.start.x;
      const dy = event.clientY - this.start.y;
      this.start = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      this.outside = false;
      this.move(dx < 0 ? 1 : -1);
    });
  }

  show(photos, index, opener) {
    this.photos = photos;
    this.index = index;
    if (!this.dialog.open) this.opener = opener;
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
    const total = this.photos.length;
    this.querySelector("#photo-title").textContent = photo.title;
    this.querySelector("#photo-category").textContent = photo.category;
    this.querySelector("#position").textContent = (this.index + 1) + " / " + total;
    this.querySelector(".sr-only").textContent = "Photo " + (this.index + 1) + " of " + total + ". " + photo.alt;
    // Les commandes restent accessibles au clavier aux deux extrémités.
    this.previous.setAttribute("aria-disabled", String(this.index === 0));
    this.next.setAttribute("aria-disabled", String(this.index === total - 1));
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

    // Une réponse tardive ne doit pas remplacer la dernière image demandée.
    image.onload = () => {
      if (image !== this.image) return;
      this.status.textContent = "";
      this.stage.append(image);
      const following = this.photos[this.index + 1];
      if (following && !navigator.connection?.saveData) {
        this.preload = new Image();
        this.preload.fetchPriority = "low";
        this.preload.src = following.src;
      }
    };
    image.onerror = () => {
      if (image !== this.image) return;
      this.status.textContent = "We couldn't load this photo. Check your connection and try again.";
      this.retry.hidden = false;
    };
    image.src = photo.src;
  }

  dismiss() {
    this.hide();
    this.dispatchEvent(new Event("dismiss"));
  }

  hide() {
    if (!this.dialog.open) return;
    this.image?.remove();
    this.image = null;
    this.preload = null;
    this.outside = false;
    this.start = null;
    this.dialog.close();
    this.opener?.focus({ preventScroll: true });
  }
});
