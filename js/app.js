(function () {
  "use strict";
  var STORAGE_KEY = "easyShoping_products";
  var MANAGER_PASSWORD = "abisheck7439";
  var MAX_IMAGE_BYTES = 2097152;
  var TOAST_MS = 3200;
  var MIN_LOADER_MS = 400;
  var els = {};
  var toastTimer = null;
  function $(id) { return document.getElementById(id); }
  function loadProducts() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      var changed = false;
      var out = data.map(function (p, i) {
        if (p && typeof p === "object" && !p.id) {
          changed = true;
          var copy = Object.assign({}, p);
          copy.id = "p-" + Date.now() + "-" + i;
          return copy;
        }
        return p;
      });
      if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
      return out;
    } catch (e) { return []; }
  }
  function saveProducts(products) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  }
  function normalizeProductUrl(input) {
    var trimmed = (input || "").trim();
    if (!trimmed) return null;
    try {
      if (/^https?:\/\//i.test(trimmed)) return new URL(trimmed).href;
      return new URL("https://" + trimmed).href;
    } catch (e) { return null; }
  }
  function showToast(message) {
    var toast = els.toast;
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
      setTimeout(function () { toast.hidden = true; }, 280);
    }, TOAST_MS);
  }
  function hideLoader() {
    var loader = els.pageLoader;
    if (!loader) return;
    loader.classList.add("is-hidden");
    loader.setAttribute("aria-busy", "false");
  }
  function syncBodyScroll() {
    var locked =
      (els.modalLightbox && !els.modalLightbox.hidden) ||
      (els.modalPassword && !els.modalPassword.hidden) ||
      (els.modalDashboard && !els.modalDashboard.hidden);
    document.body.style.overflow = locked ? "hidden" : "";
  }
  function openModal(modal) {
    if (!modal) return;
    modal.hidden = false;
    syncBodyScroll();
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.hidden = true;
    syncBodyScroll();
  }
  function openPhotoLightbox(src, alt) {
    if (!els.modalLightbox || !els.lightboxImg || !src) return;
    els.lightboxImg.src = src;
    els.lightboxImg.alt = alt || "Product photo";
    els.modalLightbox.hidden = false;
    var titleEl = $("lightbox-title");
    if (titleEl) titleEl.textContent = "Full photo: " + (alt || "Product");
    syncBodyScroll();
    if (els.btnCloseLightbox) els.btnCloseLightbox.focus();
  }
  function closePhotoLightbox() {
    if (!els.modalLightbox) return;
    els.modalLightbox.hidden = true;
    if (els.lightboxImg) {
      els.lightboxImg.src = "";
      els.lightboxImg.alt = "";
    }
    var titleEl2 = $("lightbox-title");
    if (titleEl2) titleEl2.textContent = "Product photo";
    syncBodyScroll();
  }
  function clearPasswordForm() {
    if (els.formPassword) els.formPassword.reset();
    if (els.passwordError) { els.passwordError.hidden = true; els.passwordError.textContent = ""; }
  }
  function clearProductFormError() {
    if (els.productFormError) { els.productFormError.hidden = true; els.productFormError.textContent = ""; }
  }
  function setPasswordError(msg) {
    if (!els.passwordError) return;
    els.passwordError.textContent = msg;
    els.passwordError.hidden = !msg;
  }
  function setProductFormError(msg) {
    if (!els.productFormError) return;
    els.productFormError.textContent = msg;
    els.productFormError.hidden = !msg;
  }
  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.size) { reject(new Error("Please choose an image.")); return; }
      if (file.size > MAX_IMAGE_BYTES) { reject(new Error("Image is too large. Max size is 2 MB.")); return; }
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error("Could not read the image file.")); };
      reader.readAsDataURL(file);
    });
  }
  function renderProducts() {
    var grid = els.productGrid;
    if (!grid) return;
    var products = loadProducts();
    grid.innerHTML = "";
    if (products.length === 0) {
      var empty = document.createElement("div");
      empty.className = "product-grid__empty";
      empty.setAttribute("role", "status");
      empty.innerHTML = "<strong>No products yet</strong><span>Add items from the Manager dashboard to see them here.</span>";
      grid.appendChild(empty);
      return;
    }
    products.forEach(function (p) {
      var card = document.createElement("article");
      card.className = "product-card";
      card.setAttribute("role", "listitem");
      var media = document.createElement("button");
      media.type = "button";
      media.className = "product-card__media";
      var pName = p.name || "Product";
      media.setAttribute("aria-label", "View full photo: " + pName);
      var img = document.createElement("img");
      img.className = "product-card__img";
      img.src = p.image || "";
      img.alt = pName;
      img.loading = "lazy";
      img.decoding = "async";
      media.addEventListener("click", function () {
        if (p.image) openPhotoLightbox(p.image, pName);
      });
      media.appendChild(img);
      var body = document.createElement("div");
      body.className = "product-card__body";
      var title = document.createElement("h3");
      title.className = "product-card__title";
      title.textContent = p.name || "";
      var desc = document.createElement("p");
      desc.className = "product-card__desc";
      desc.textContent = p.description || "";
      var url = normalizeProductUrl(p.link || "");
      var buy = document.createElement(url ? "a" : "span");
      buy.className = "product-card__buy" + (url ? "" : " product-card__buy--disabled");
      buy.textContent = "Buy Now";
      if (url) { buy.href = url; buy.target = "_blank"; buy.rel = "noopener noreferrer"; }
      body.appendChild(title);
      body.appendChild(desc);
      body.appendChild(buy);
      card.appendChild(media);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }
  function renderManagerProductList() {
    var list = els.managerProductList;
    var emptyMsg = els.managerListEmpty;
    if (!list) return;
    var products = loadProducts();
    list.innerHTML = "";
    if (emptyMsg) emptyMsg.hidden = products.length > 0;
    products.forEach(function (p) {
      var id = p.id || "";
      var li = document.createElement("li");
      li.className = "manager-row";
      var thumb = document.createElement("div");
      thumb.className = "manager-row__thumb";
      var img = document.createElement("img");
      img.src = p.image || "";
      img.alt = "";
      img.decoding = "async";
      thumb.appendChild(img);
      var info = document.createElement("div");
      info.className = "manager-row__info";
      var nameEl = document.createElement("span");
      nameEl.className = "manager-row__name";
      nameEl.textContent = p.name || "Untitled";
      info.appendChild(nameEl);
      var del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn--delete";
      del.textContent = "Delete";
      del.setAttribute("data-delete-id", id);
      del.setAttribute("aria-label", "Delete " + (p.name || "product"));
      info.appendChild(del);
      li.appendChild(thumb);
      li.appendChild(info);
      list.appendChild(li);
    });
  }
  function deleteProductById(id) {
    if (!id) return;
    if (!confirm("Remove this product from the store? This cannot be undone.")) return;
    var products = loadProducts().filter(function (p) { return p.id !== id; });
    saveProducts(products);
    renderProducts();
    renderManagerProductList();
    showToast("Product deleted.");
  }
  function onManagerListClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest("[data-delete-id]");
    if (!btn || !els.managerProductList || !els.managerProductList.contains(btn)) return;
    var id = btn.getAttribute("data-delete-id");
    if (id) deleteProductById(id);
  }
  function onPasswordSubmit(e) {
    e.preventDefault();
    setPasswordError("");
    var pwd = els.inputPassword && els.inputPassword.value;
    if (pwd === MANAGER_PASSWORD) {
      closeModal(els.modalPassword);
      clearPasswordForm();
      openModal(els.modalDashboard);
      renderManagerProductList();
      if (els.inputName) els.inputName.focus();
    } else {
      setPasswordError("Incorrect password. Try again.");
    }
  }
  function onProductSubmit(e) {
    e.preventDefault();
    clearProductFormError();
    var name = (els.inputName && els.inputName.value) || "";
    var description = (els.inputDescription && els.inputDescription.value) || "";
    var linkRaw = (els.inputLink && els.inputLink.value) || "";
    var fileInput = els.inputImage;
    if (!name.trim()) { setProductFormError("Please enter a product name."); return; }
    if (!description.trim()) { setProductFormError("Please enter a description."); return; }
    var link = normalizeProductUrl(linkRaw);
    if (!link) { setProductFormError("Please enter a valid product link (e.g. https://example.com)."); return; }
    if (!fileInput || !fileInput.files || !fileInput.files[0]) { setProductFormError("Please upload a product image."); return; }
    readFileAsDataUrl(fileInput.files[0]).then(function (imageDataUrl) {
      var products = loadProducts();
      products.push({ id: String(Date.now()), name: name.trim(), description: description.trim(), link: link, image: imageDataUrl });
      saveProducts(products);
      renderProducts();
      renderManagerProductList();
      if (els.formProduct) els.formProduct.reset();
      showToast("Product added successfully.");
    }).catch(function (err) {
      setProductFormError(err.message || "Something went wrong.");
    });
  }
  function bindCloseOnBackdrop() {
    document.querySelectorAll("[data-close-modal]").forEach(function (node) {
      node.addEventListener("click", function () {
        if (node.closest("#modal-password")) { closeModal(els.modalPassword); clearPasswordForm(); }
        if (node.closest("#modal-dashboard")) { closeModal(els.modalDashboard); }
      });
    });
  }
  function onKeydown(e) {
    if (e.key !== "Escape") return;
    if (els.modalLightbox && !els.modalLightbox.hidden) { closePhotoLightbox(); e.preventDefault(); return; }
    if (els.modalDashboard && !els.modalDashboard.hidden) { closeModal(els.modalDashboard); e.preventDefault(); return; }
    if (els.modalPassword && !els.modalPassword.hidden) { closeModal(els.modalPassword); clearPasswordForm(); e.preventDefault(); }
  }
  function init() {
    els.pageLoader = $("page-loader");
    els.productGrid = $("product-grid");
    els.btnManager = $("btn-manager");
    els.modalPassword = $("modal-password");
    els.modalDashboard = $("modal-dashboard");
    els.formPassword = $("form-password");
    els.formProduct = $("form-product");
    els.inputPassword = $("input-password");
    els.passwordError = $("password-error");
    els.inputImage = $("input-image");
    els.inputName = $("input-name");
    els.inputDescription = $("input-description");
    els.inputLink = $("input-link");
    els.productFormError = $("product-form-error");
    els.toast = $("toast");
    els.btnCloseDashboard = $("btn-close-dashboard");
    els.managerProductList = $("manager-product-list");
    els.managerListEmpty = $("manager-list-empty");
    els.modalLightbox = $("modal-lightbox");
    els.lightboxImg = $("lightbox-img");
    els.btnCloseLightbox = $("btn-close-lightbox");
    els.lightboxBackdrop = $("lightbox-backdrop");
    var start = Date.now();
    if (els.btnManager) {
      els.btnManager.addEventListener("click", function () {
        clearPasswordForm();
        openModal(els.modalPassword);
        setTimeout(function () { if (els.inputPassword) els.inputPassword.focus(); }, 100);
      });
    }
    if (els.formPassword) els.formPassword.addEventListener("submit", onPasswordSubmit);
    if (els.formProduct) els.formProduct.addEventListener("submit", onProductSubmit);
    if (els.btnCloseDashboard) els.btnCloseDashboard.addEventListener("click", function () { closeModal(els.modalDashboard); });
    bindCloseOnBackdrop();
    if (els.btnCloseLightbox) els.btnCloseLightbox.addEventListener("click", closePhotoLightbox);
    if (els.lightboxBackdrop) els.lightboxBackdrop.addEventListener("click", closePhotoLightbox);
    document.addEventListener("keydown", onKeydown);
    if (els.managerProductList) els.managerProductList.addEventListener("click", onManagerListClick);
    renderProducts();
    renderManagerProductList();
    var elapsed = Date.now() - start;
    setTimeout(hideLoader, Math.max(0, MIN_LOADER_MS - elapsed));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
