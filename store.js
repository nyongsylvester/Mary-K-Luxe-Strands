(() => {
  "use strict";

  const STORAGE_KEY = "maryKLuxeBag";
  let cart = readCart();
  let selectedProduct = null;

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      console.warn("The bag could not be saved in this browser.", error);
    }
    updateBagButtons();
    renderBag();
  }

  function getProduct(card) {
    if (!card) return null;

    const name = card.querySelector(".product-card__details h3")?.textContent.trim();
    const price =
      card.querySelector(".product-card__details p")?.textContent.trim() ||
      "Price on request";
    const category =
      card
        .closest(".product-collection")
        ?.querySelector(".product-collection__intro h2")
        ?.textContent.trim() || "Mary K Luxe Strands";

    if (!name) return null;

    const id = `${category}-${name}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    return { id, name, category, price };
  }

  function createQuickView() {
    if (!document.querySelector(".product-card")) return null;

    const dialog = document.createElement("dialog");
    dialog.className = "mk-quick-view";
    dialog.setAttribute("aria-labelledby", "mk-quick-view-title");
    dialog.innerHTML = `
      <button class="mk-quick-view__close" type="button" aria-label="Close quick view">×</button>
      <div class="mk-quick-view__layout">
        <div class="mk-quick-view__image" aria-label="Product photo placeholder">
          <span>MARY K LUXE STRANDS</span>
          <strong>Photo coming soon</strong>
        </div>
        <div class="mk-quick-view__details">
          <p class="mk-quick-view__category" data-qv-category></p>
          <h2 id="mk-quick-view-title" data-qv-name></h2>
          <p class="mk-quick-view__price" data-qv-price></p>
          <p class="mk-quick-view__description">
            Message us to confirm product details and current availability.
          </p>
          <button class="mk-quick-view__add" type="button" data-qv-add>Add to Bag</button>
          <a
            class="mk-quick-view__whatsapp"
            data-qv-whatsapp
            target="_blank"
            rel="noopener noreferrer"
          >Ask on WhatsApp</a>
          <a class="mk-quick-view__install" href="book.html">Book an installation</a>
        </div>
      </div>`;

    document.body.appendChild(dialog);

    dialog
      .querySelector(".mk-quick-view__close")
      .addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });

    dialog.querySelector("[data-qv-add]").addEventListener("click", () => {
      if (!selectedProduct) return;
      addToBag(selectedProduct);
      dialog.close();
      window.setTimeout(openBag, 80);
    });

    return dialog;
  }

  function createBag() {
    const dialog = document.createElement("dialog");
    dialog.className = "mk-bag-drawer";
    dialog.setAttribute("aria-labelledby", "mk-bag-title");
    dialog.innerHTML = `
      <div class="mk-bag-drawer__panel">
        <header class="mk-bag-drawer__header">
          <div>
            <p class="mk-bag-drawer__eyebrow">MARY K LUXE STRANDS</p>
            <h2 id="mk-bag-title">Your bag</h2>
          </div>
          <button class="mk-bag-drawer__close" type="button" aria-label="Close bag">×</button>
        </header>
        <p class="mk-bag-drawer__notice">
          Prices and availability are confirmed on WhatsApp. No payment is collected on this demo.
        </p>
        <p class="mk-bag-drawer__empty" data-bag-empty>
          Your bag is empty. Browse the collection to add a style.
        </p>
        <div class="mk-bag-drawer__items" data-bag-items></div>
        <div class="mk-bag-drawer__footer" data-bag-footer hidden>
          <a
            class="mk-bag-drawer__whatsapp"
            data-bag-whatsapp
            target="_blank"
            rel="noopener noreferrer"
          >Send request on WhatsApp</a>
          <button class="mk-bag-drawer__continue" type="button" data-bag-continue>
            Continue shopping
          </button>
        </div>
      </div>`;

    document.body.appendChild(dialog);

    dialog
      .querySelector(".mk-bag-drawer__close")
      .addEventListener("click", () => dialog.close());

    dialog
      .querySelector("[data-bag-continue]")
      .addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();

      const actionButton = event.target.closest("[data-bag-action]");
      if (!actionButton) return;

      updateQuantity(actionButton.dataset.id, actionButton.dataset.bagAction);
    });

    return dialog;
  }

  const quickView = createQuickView();
  const bagDialog = createBag();

  function updateBagButtons() {
    const count = cart.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );

    document.querySelectorAll(".home-cart").forEach(button => {
      button.disabled = false;
      button.title = "Open shopping bag";
      button.setAttribute(
        "aria-label",
        count
          ? `Open shopping bag, ${count} item${count === 1 ? "" : "s"}`
          : "Open empty shopping bag"
      );

      let badge = button.querySelector(".home-cart-count");
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "home-cart-count";
        badge.setAttribute("aria-hidden", "true");
        button.appendChild(badge);
      }
      badge.textContent = String(count);
    });
  }

  function addToBag(product) {
    const existing = cart.find(item => item.id === product.id);

    if (existing) {
      existing.quantity = (Number(existing.quantity) || 1) + 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }

    saveCart();
  }

  function updateQuantity(id, action) {
    const item = cart.find(entry => entry.id === id);
    if (!item) return;

    if (action === "remove") {
      cart = cart.filter(entry => entry.id !== id);
    } else if (action === "increase") {
      item.quantity = (Number(item.quantity) || 1) + 1;
    } else if (action === "decrease") {
      item.quantity = (Number(item.quantity) || 1) - 1;
      if (item.quantity <= 0) {
        cart = cart.filter(entry => entry.id !== id);
      }
    }

    saveCart();
  }

  function renderBag() {
    if (!bagDialog) return;

    const list = bagDialog.querySelector("[data-bag-items]");
    const empty = bagDialog.querySelector("[data-bag-empty]");
    const footer = bagDialog.querySelector("[data-bag-footer]");
    const whatsapp = bagDialog.querySelector("[data-bag-whatsapp]");

    list.replaceChildren();
    empty.hidden = cart.length > 0;
    footer.hidden = cart.length === 0;

    cart.forEach(item => {
      const row = document.createElement("article");
      row.className = "mk-bag-item";

      const text = document.createElement("div");
      text.className = "mk-bag-item__text";

      const name = document.createElement("strong");
      name.textContent = item.name;

      const meta = document.createElement("span");
      meta.textContent = `${item.category} · ${item.price}`;
      text.append(name, meta);

      const controls = document.createElement("div");
      controls.className = "mk-bag-item__controls";

      const minus = makeActionButton("−", "decrease", item.id, "Reduce quantity");

      const quantity = document.createElement("span");
      quantity.textContent = `Qty ${item.quantity}`;

      const plus = makeActionButton("+", "increase", item.id, "Increase quantity");
      const remove = makeActionButton(
        "Remove",
        "remove",
        item.id,
        "Remove item from bag"
      );

      controls.append(minus, quantity, plus, remove);
      row.append(text, controls);
      list.appendChild(row);
    });

    if (cart.length) {
      const summary = cart
        .map(
          item =>
            `- ${item.name} (${item.category}) x ${item.quantity} — ${item.price}`
        )
        .join("\n");

      const message =
        `Hi Mary K Luxe Strands, I would like to ask about these items:\n` +
        `${summary}\n` +
        `Please confirm current prices and availability. I understand this is an enquiry, not a confirmed order.`;

      whatsapp.href =
        `https://wa.me/2347069917660?text=${encodeURIComponent(message)}`;
    }
  }

  function makeActionButton(text, action, id, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      `mk-bag-item__action${action === "remove" ? " is-remove" : ""}`;
    button.textContent = text;
    button.setAttribute("aria-label", label);
    button.dataset.bagAction = action;
    button.dataset.id = id;
    return button;
  }

  function openBag() {
    renderBag();
    if (!bagDialog.open) bagDialog.showModal();
  }

  function openQuickView(product) {
    if (!quickView || !product) return;

    selectedProduct = product;
    quickView.querySelector("[data-qv-category]").textContent = product.category;
    quickView.querySelector("[data-qv-name]").textContent = product.name;
    quickView.querySelector("[data-qv-price]").textContent = product.price;

    const message =
      `Hi Mary K Luxe Strands, please share details and availability for ` +
      `${product.name} (${product.category}).`;

    quickView.querySelector("[data-qv-whatsapp]").href =
      `https://wa.me/2347069917660?text=${encodeURIComponent(message)}`;

    quickView.showModal();
  }

  document.querySelectorAll(".product-card__cart").forEach(button => {
    button.disabled = false;
    const product = getProduct(button.closest(".product-card"));
    button.title = product ? `Add ${product.name} to bag` : "Add to bag";
    button.setAttribute("aria-label", button.title);
  });

  document.querySelectorAll(".product-card__quick-view").forEach(button => {
    button.disabled = false;
    button.setAttribute("aria-haspopup", "dialog");
  });

  document.addEventListener("click", event => {
    const bagButton = event.target.closest(".home-cart");
    if (bagButton) {
      event.preventDefault();
      openBag();
      return;
    }

    const quickButton = event.target.closest(".product-card__quick-view");
    if (quickButton) {
      openQuickView(getProduct(quickButton.closest(".product-card")));
      return;
    }

    const addButton = event.target.closest(".product-card__cart");
    if (addButton) {
      const product = getProduct(addButton.closest(".product-card"));
      if (product) {
        addToBag(product);
        openBag();
      }
    }
  });

  window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY) {
      cart = readCart();
      updateBagButtons();
      renderBag();
    }
  });

  updateBagButtons();
  renderBag();
})();
