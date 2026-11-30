/* =========================================
1. DATA DEFAULT & STATE MANAGEMENT
   ========================================= */
const DEFAULT_PRODUCTS = [
  { id: 1, name: "Lumpia Smoked Beef", desc: "Lumpia dengan isian smoked beef premium.", price: 12000, inStock: true, img: "images/lumpia beef.jpeg" },
  { id: 2, name: "Lumpia Beef Patty", desc: "Lumpia dengan isian daging beef patty.", price: 15000, inStock: true, img: "images/lumpia patty.jpeg" },
  { id: 3, name: "Lumpia Beef Spesial", desc: "Varian lumpia beef patty + telor.", price: 18000, inStock: true, img: "images/lumpia spesial.jpeg" },
];

const DEFAULT_ADDONS = [
  { id: "extra_sauce", name: "Ekstra Saus", price: 2000 },
  { id: "mix_sauce", name: "Mix 2 Saus", price: 3000 },
  { id: "double_beef", name: "Double Beef", price: 6000 }
];

let products = JSON.parse(localStorage.getItem("lb_products")) || DEFAULT_PRODUCTS;
let addons = JSON.parse(localStorage.getItem("lb_addons")) || DEFAULT_ADDONS;
let cart = JSON.parse(localStorage.getItem("lb_cart")) || [];
let orders = JSON.parse(localStorage.getItem("lb_orders")) || [];

let selectedSauce = "Spicy";
let builderQty = 1;

function formatRupiah(num) {
  return "Rp " + Number(num).toLocaleString("id-ID");
}

/* =========================================
2. SISTEM NAVIGASI SLIDE (MULTI-PAGE)
   ========================================= */
function navigateTo(pageName) {
  document.querySelectorAll(".page-section").forEach((sec) => {
    sec.classList.remove("active");
  });

  const target = document.getElementById("page-" + pageName);
  if (target) {
    target.classList.add("active");
  }

  // Update status aktif pada tombol navigasi desktop & mobile
  document.querySelectorAll("[data-page]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageName);
  });

  // Tutup menu mobile jika sedang terbuka
  const mobileMenu = document.getElementById("mobile-menu");
  if (mobileMenu) {
    mobileMenu.classList.remove("open");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function toggleMobileMenu() {
  const mobileMenu = document.getElementById("mobile-menu");
  if (mobileMenu) {
    mobileMenu.classList.toggle("open");
  }
}

/* =========================================
3. RENDER MENU & INTERACTIVE ORDER BUILDER
   ========================================= */
function renderMenu() {
  const container = document.getElementById("menu-cards-container");
  if (!container) return;

  container.innerHTML = products.map((p) => `
    <div class="product-card">
      <div class="product-img-wrap">
        <img src="${p.img}" alt="${p.name}" loading="lazy" />
        <span class="stock-pill ${p.inStock ? "" : "out"}">
          ${p.inStock ? "TERSEDIA" : "STOK HABIS"}
        </span>
      </div>
      <div class="product-body">
        <h3 class="product-title">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
        <div class="product-footer">
          <span class="product-price">${formatRupiah(p.price)}</span>
        </div>
      </div>
    </div>
  `).join("");

  const addonsInfo = document.getElementById("addons-info-list");
  if (addonsInfo) {
    addonsInfo.innerHTML = addons.map((a) => `
      <span class="info-pill">${a.name} (+${formatRupiah(a.price)})</span>
    `).join("");
  }
}

function orderProductFromMenu(productId) {
  navigateTo("order");
  const mainView = document.getElementById("order-main-view");
  const confirmView = document.getElementById("order-confirmation-view");
  if (mainView) mainView.style.display = "grid";
  if (confirmView) confirmView.style.display = "none";

  const builderProductSelect = document.getElementById("builder-product");
  if (builderProductSelect) {
    builderProductSelect.value = productId;
  }
  updateBuilderPreview();
}

function renderBuilderOptions() {
  const select = document.getElementById("builder-product");
  if (!select) return;

  select.innerHTML = products.map((p) => `
    <option value="${p.id}" ${!p.inStock ? "disabled" : ""}>
      ${p.name} — ${formatRupiah(p.price)} ${!p.inStock ? "(Habis)" : ""}
    </option>
  `).join("");

  const addonsContainer = document.getElementById("builder-addons-container");
  if (addonsContainer) {
    addonsContainer.innerHTML = addons.map((a) => `
      <label style="display: flex; align-items: center; gap: 10px; background: var(--off-white); padding: 10px 12px; border: 2px solid var(--black); border-radius: 10px; cursor: pointer; font-weight: 700; font-size: 0.9rem;">
        <input type="checkbox" value="${a.id}" class="addon-checkbox" onchange="handleAddonChange()" />
        <span>${a.name} (+${formatRupiah(a.price)})</span>
      </label>
    `).join("");
  }

  updateBuilderPreview();
}

function selectSauce(sauce, btnEl) {
  selectedSauce = sauce;
  document.querySelectorAll("#sauce-options .option-btn").forEach((b) => b.classList.remove("selected"));
  btnEl.classList.add("selected");
}

function handleAddonChange() {
  const checked = Array.from(document.querySelectorAll(".addon-checkbox:checked")).map((c) => c.value);
  const mixGroup = document.getElementById("mix-sauce-group");
  if (mixGroup) {
    mixGroup.style.display = checked.includes("mix_sauce") ? "block" : "none";
  }
  updateBuilderPreview();
}

function changeBuilderQty(delta) {
  builderQty = Math.max(1, builderQty + delta);
  const qtyEl = document.getElementById("builder-qty");
  if (qtyEl) {
    qtyEl.textContent = builderQty;
  }
  updateBuilderPreview();
}

function updateBuilderPreview() {
  const prodSelect = document.getElementById("builder-product");
  if (!prodSelect) return;

  const prodId = Number(prodSelect.value);
  const product = products.find((p) => p.id === prodId) || products[0];
  if (!product) return;

  let addonTotal = 0;
  document.querySelectorAll(".addon-checkbox:checked").forEach((cb) => {
    const found = addons.find((a) => a.id === cb.value);
    if (found) addonTotal += found.price;
  });

  const subtotal = (product.price + addonTotal) * builderQty;
  const subtotalEl = document.getElementById("builder-subtotal");
  if (subtotalEl) {
    subtotalEl.textContent = formatRupiah(subtotal);
  }
}

/* =========================================
4. SISTEM KERANJANG (CART) & CHECKOUT
   ========================================= */
function addToCart() {
  const prodSelect = document.getElementById("builder-product");
  if (!prodSelect) return;

  const prodId = Number(prodSelect.value);
  const product = products.find((p) => p.id === prodId);
  if (!product || !product.inStock) {
    alert("Maaf, stok varian ini sedang habis.");
    return;
  }

  const chosenAddons = [];
  let addonPrice = 0;
  document.querySelectorAll(".addon-checkbox:checked").forEach((cb) => {
    const found = addons.find((a) => a.id === cb.value);
    if (found) {
      chosenAddons.push(found.name);
      addonPrice += found.price;
    }
  });

  let sauceLabel = selectedSauce;
  if (chosenAddons.includes("Mix 2 Saus")) {
    const secondSauceEl = document.getElementById("builder-second-sauce");
    const second = secondSauceEl ? secondSauceEl.value : "BBQ";
    sauceLabel = `${selectedSauce} + ${second}`;
  }

  const unitPrice = product.price + addonPrice;
  cart.push({
    uid: Date.now(),
    productName: product.name,
    qty: builderQty,
    sauce: sauceLabel,
    addons: chosenAddons,
    subtotal: unitPrice * builderQty
  });

  localStorage.setItem("lb_cart", JSON.stringify(cart));
  builderQty = 1;
  const qtyEl = document.getElementById("builder-qty");
  if (qtyEl) qtyEl.textContent = "1";

  document.querySelectorAll(".addon-checkbox").forEach((cb) => cb.checked = false);
  const mixGroup = document.getElementById("mix-sauce-group");
  if (mixGroup) mixGroup.style.display = "none";

  updateBuilderPreview();
  renderCart();
  alert("Produk berhasil ditambahkan ke keranjang!");
}

function removeCartItem(uid) {
  cart = cart.filter((item) => item.uid !== uid);
  localStorage.setItem("lb_cart", JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const listEl = document.getElementById("cart-items-list");
  if (!listEl) return;

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartBadge = document.getElementById("nav-cart-count");
  if (cartBadge) cartBadge.textContent = totalQty;

  if (cart.length === 0) {
    listEl.innerHTML = `<p style="text-align:center; padding: 18px; background: var(--off-white); border-radius: 10px; border: 2px dashed #999; font-size: 0.9rem;">Keranjang masih kosong.</p>`;
    const grandTotalEl = document.getElementById("cart-grand-total");
    if (grandTotalEl) grandTotalEl.textContent = "Rp 0";
    return;
  }

  let grandTotal = 0;
  listEl.innerHTML = cart.map((item) => {
    grandTotal += item.subtotal;
    return `
      <div class="cart-item-row">
        <div>
          <strong>${item.qty}x ${item.productName}</strong>
          <div style="font-size: 0.82rem; color: #444; margin-top: 2px;">
            Saus: <b>${item.sauce}</b><br/>
            Add-ons: ${item.addons.length ? item.addons.join(", ") : "-"}
          </div>
          <div style="font-weight: 800; color: var(--red); margin-top: 6px;">${formatRupiah(item.subtotal)}</div>
        </div>
        <button type="button" class="btn btn-white" style="padding: 4px 10px; font-size: 0.78rem;" onclick="removeCartItem(${item.uid})">Hapus</button>
      </div>
    `;
  }).join("");

  const grandTotalEl = document.getElementById("cart-grand-total");
  if (grandTotalEl) {
    grandTotalEl.textContent = formatRupiah(grandTotal);
  }
}

function toggleAddressField() {
  const method = document.getElementById("delivery-method").value;
  const addrGroup = document.getElementById("address-group");
  const addrInput = document.getElementById("cust-address");
  const isDelivery = method.includes("Pengantaran");
  if (addrGroup && addrInput) {
    addrGroup.style.display = isDelivery ? "block" : "none";
    addrInput.required = isDelivery;
  }
}

function submitOrder(e) {
  e.preventDefault();
  if (cart.length === 0) {
    alert("Tambahkan minimal 1 item ke keranjang sebelum checkout.");
    return;
  }

  const orderId = "LB-" + Math.floor(100000 + Math.random() * 900000);
  const totalAmount = cart.reduce((s, i) => s + i.subtotal, 0);

  const newOrder = {
    id: orderId,
    date: new Date().toLocaleString("id-ID"),
    customerName: document.getElementById("cust-name").value,
    whatsapp: document.getElementById("cust-wa").value,
    method: document.getElementById("delivery-method").value,
    address: document.getElementById("cust-address")?.value || "Ambil langsung di outlet",
    payment: document.getElementById("payment-method").value,
    notes: document.getElementById("cust-notes")?.value || "-",
    items: [...cart],
    total: totalAmount,
    status: "Menunggu konfirmasi"
  };

  orders.unshift(newOrder);
  localStorage.setItem("lb_orders", JSON.stringify(orders));

  cart = [];
  localStorage.setItem("lb_cart", JSON.stringify(cart));
  renderCart();

  const mainView = document.getElementById("order-main-view");
  const confirmView = document.getElementById("order-confirmation-view");
  if (mainView) mainView.style.display = "none";
  if (confirmView) confirmView.style.display = "block";

  const receiptContent = document.getElementById("receipt-content");
  if (receiptContent) {
    receiptContent.innerHTML = `
      <div style="text-align: center; margin-bottom: 20px;">
        <span class="badge-sticker">PESANAN BERHASIL DITERIMA</span>
        <h3 style="margin-top: 12px; font-size: 1.4rem;">NO. PESANAN: ${newOrder.id}</h3>
        <p style="font-size: 0.85rem; color: #555;">Detail pesanan otomatis tercatat & siap diproses.</p>
      </div>
      <hr style="border: 1px dashed #000; margin: 14px 0;" />
      <p style="font-size: 0.9rem;"><b>Nama:</b> ${newOrder.customerName} (${newOrder.whatsapp})</p>
      <p style="font-size: 0.9rem;"><b>Metode:</b> ${newOrder.method}</p>
      <p style="font-size: 0.9rem;"><b>Alamat:</b> ${newOrder.address}</p>
      <p style="font-size: 0.9rem;"><b>Pembayaran:</b> ${newOrder.payment}</p>
      <p style="font-size: 0.9rem;"><b>Catatan:</b> ${newOrder.notes}</p>
      <hr style="border: 1px dashed #000; margin: 14px 0;" />
      ${newOrder.items.map((it) => `
        <div style="display:flex; justify-content:space-between; margin-bottom: 6px; font-size: 0.9rem;">
          <span>${it.qty}x ${it.productName} (${it.sauce})</span>
          <b>${formatRupiah(it.subtotal)}</b>
        </div>
      `).join("")}
      <hr style="border: 1px dashed #000; margin: 14px 0;" />
      <div style="display:flex; justify-content:space-between; font-size: 1.1rem;">
        <b>TOTAL BAYAR</b>
        <b style="color: var(--red);">${formatRupiah(newOrder.total)}</b>
      </div>
      <button class="btn btn-yellow" style="width: 100%; margin-top: 20px;" onclick="resetOrderPage()">
        + BUAT PESANAN BARU
      </button>
    `;
  }
}

function resetOrderPage() {
  const form = document.getElementById("checkout-form");
  if (form) form.reset();
  const confirmView = document.getElementById("order-confirmation-view");
  const mainView = document.getElementById("order-main-view");
  if (confirmView) confirmView.style.display = "none";
  if (mainView) mainView.style.display = "grid";
}

/* =========================================
5. ADMIN DASHBOARD LOGIC
   ========================================= */
function openAdminModal() {
  const modal = document.getElementById("admin-modal");
  if (modal) modal.classList.add("open");
}

function closeAdminModal() {
  const modal = document.getElementById("admin-modal");
  if (modal) modal.classList.remove("open");
}

function loginAdmin() {
  const u = document.getElementById("admin-user")?.value;
  const p = document.getElementById("admin-pass")?.value;
  if (u === "admin" && p === "lumpiabeef123") {
    const loginBox = document.getElementById("admin-login-box");
    const panelBox = document.getElementById("admin-panel-box");
    if (loginBox) loginBox.style.display = "none";
    if (panelBox) panelBox.style.display = "block";
    renderAdminDashboard();
  } else {
    alert("Username atau password salah!");
  }
}

function renderAdminDashboard() {
  const table = document.getElementById("admin-products-table");
  if (!table) return;

  table.innerHTML = `
    <tr>
      <th>Produk</th>
      <th>Harga (Rp)</th>
      <th>Stok</th>
    </tr>
    ${products.map((p, idx) => `
      <tr>
        <td><b>${p.name}</b></td>
        <td>
          <input type="number" value="${p.price}" style="width: 100px; padding: 4px;"
            onchange="updateProductPrice(${idx}, this.value)" />
        </td>
        <td>
          <input type="checkbox" ${p.inStock ? "checked" : ""}
            onchange="updateProductStock(${idx}, this.checked)" /> Tersedia
        </td>
      </tr>
    `).join("")}
  `;

  const addonsEditor = document.getElementById("admin-addons-editor");
  if (addonsEditor) {
    addonsEditor.innerHTML = addons.map((a, idx) => `
      <div style="background: #fff; border: 2px solid #000; padding: 10px; border-radius: 10px;">
        <label style="font-weight:700; font-size:0.85rem;">${a.name}</label>
        <input type="number" value="${a.price}" class="form-control" style="margin-top:6px; padding:6px;"
          onchange="updateAddonPrice(${idx}, this.value)" />
      </div>
    `).join("");
  }

  const ordersDiv = document.getElementById("admin-orders-list");
  if (ordersDiv) {
    ordersDiv.innerHTML = orders.length === 0
      ? "<p style='font-size:0.9rem;'>Belum ada pesanan masuk.</p>"
      : orders.map((o, idx) => `
        <div style="background:#fff; border:2px solid #000; padding:12px; border-radius:10px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <strong>${o.id} — ${o.customerName} (${o.whatsapp})</strong>
            <select onchange="updateOrderStatus(${idx}, this.value)" class="form-control" style="width: auto; padding: 4px 8px; font-size: 0.82rem;">
              ${["Menunggu konfirmasi", "Dikonfirmasi", "Sedang diproses", "Siap diambil / sedang diantar", "Selesai", "Dibatalkan"]
          .map((st) => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
          <div style="font-size:0.85rem; margin-top:6px;">Total: <b>${formatRupiah(o.total)}</b> • ${o.method}</div>
        </div>
      `).join("");
  }
}

function updateProductPrice(idx, val) {
  products[idx].price = Number(val);
  localStorage.setItem("lb_products", JSON.stringify(products));
  renderMenu();
  renderBuilderOptions();
}

function updateProductStock(idx, checked) {
  products[idx].inStock = checked;
  localStorage.setItem("lb_products", JSON.stringify(products));
  renderMenu();
  renderBuilderOptions();
}

function updateAddonPrice(idx, val) {
  addons[idx].price = Number(val);
  localStorage.setItem("lb_addons", JSON.stringify(addons));
  renderMenu();
  renderBuilderOptions();
}

function updateOrderStatus(idx, status) {
  orders[idx].status = status;
  localStorage.setItem("lb_orders", JSON.stringify(orders));
}

// INISIALISASI SAAT HALAMAN DIMUAT
document.addEventListener("DOMContentLoaded", () => {
  renderMenu();
  renderBuilderOptions();
  renderCart();
});