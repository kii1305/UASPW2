(() => {
  const STORAGE_KEY = "kipay-state-v1";
  const LEGACY_STORAGE_KEY = "bayarkita-state-v1";
  const THEME_KEY = "kipay-theme-v1";
  const initialState = { transactions: [], paidBills: [], paidTuition: [], balance: 2450000 };
  let state = loadState();
  let currentView = "dashboard";
  let currentService = "pln";
  let currentBill = null;
  let currentStudent = null;
  let selectedProvider = "telkomsel";
  let selectedProductType = "pulsa";
  let selectedProduct = null;
  let pendingPayment = null;
  let selectedMethod = "";
  let selectedBank = "BCA";
  let selectedBalanceTopup = 100000;
  let modalReturnFocus = null;
  let toastTimer;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const money = (amount) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
  const formatDate = (date = new Date()) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(date);
  const pad = (value) => String(value).padStart(2, "0");

  function loadState() {
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      // Migrate saved transactions from the earlier BayarKita storage key.
      const saved = JSON.parse(current || localStorage.getItem(LEGACY_STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return { ...initialState };
      const restored = {
        transactions: Array.isArray(saved.transactions) ? saved.transactions : [],
        paidBills: Array.isArray(saved.paidBills) ? saved.paidBills : [],
        paidTuition: Array.isArray(saved.paidTuition) ? saved.paidTuition : [],
        balance: Number.isFinite(saved.balance) ? saved.balance : initialState.balance
      };
      if (!current) localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
      return restored;
    } catch (error) {
      console.warn("Data Kipay tidak dapat dibaca dari localStorage.", error);
      return { ...initialState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Data Kipay tidak dapat disimpan.", error);
      return false;
    }
  }

  function renderBalance() {
    $("#balance-value").textContent = new Intl.NumberFormat("id-ID").format(state.balance);
  }

  function applyTheme(theme) {
    const dark = theme === "dark";
    document.body.dataset.theme = dark ? "dark" : "light";
    $('meta[name="theme-color"]').content = dark ? "#111a16" : "#f5f7f6";
    const button = $("#theme-toggle");
    button.innerHTML = `<span aria-hidden="true">${dark ? "☀" : "☾"}</span>`;
    button.setAttribute("aria-label", dark ? "Aktifkan tema terang" : "Aktifkan tema gelap");
    button.title = dark ? "Aktifkan tema terang" : "Aktifkan tema gelap";
  }

  function toggleTheme() {
    const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    try {
      localStorage.setItem(THEME_KEY, nextTheme);
    } catch (error) {
      console.warn("Preferensi tema Kipay tidak dapat disimpan.", error);
      showToast("Preferensi tema tidak dapat disimpan.", "error");
    }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function showToast(message, type = "success") {
    const region = $("#toast-region");
    const icon = type === "error" ? "!" : type === "info" ? "i" : "✓";
    region.innerHTML = `<div class="toast toast-${type}"><span>${icon}</span><p>${escapeHTML(message)}</p><button aria-label="Tutup notifikasi">×</button></div>`;
    region.querySelector("button").addEventListener("click", () => { region.innerHTML = ""; });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { region.innerHTML = ""; }, 3400);
  }

  function setView(view) {
    const viewElement = $(`#view-${view}`);
    if (!viewElement) return;
    currentView = view;
    $$(".view").forEach((section) => {
      const active = section.id === `view-${view}`;
      section.hidden = !active;
      section.classList.toggle("active", active);
    });
    $$(".nav-link, .mobile-nav-link").forEach((button) => button.classList.toggle("active", button.dataset.viewLink === view));
    const labels = { dashboard: "Beranda", bills: "Bayar tagihan", tuition: "Biaya kuliah", topup: "Pulsa & data", history: "Riwayat transaksi" };
    $("#page-title").textContent = labels[view];
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (view === "history") renderHistory();
  }

  function serviceData() {
    return billData[currentService];
  }

  function selectService(service) {
    if (!billData[service]) return;
    currentService = service;
    currentBill = null;
    const data = serviceData();
    $$(".service-tab").forEach((button) => {
      const selected = button.dataset.service === service;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    $("#service-heading").textContent = service === "pln" ? "Tagihan listrik PLN" : data.label;
    $("#customer-label").textContent = data.customerLabel;
    $("#customer-number").placeholder = service === "seminar" ? "Contoh: SEMINAR2026A" : `Contoh: ${data.samples[0]}`;
    $("#customer-number").inputMode = service === "seminar" ? "text" : "numeric";
    $("#customer-number").maxLength = service === "seminar" ? 16 : 12;
    $("#sample-numbers").textContent = data.samples.slice(0, 3).join(" · ");
    $("#customer-error").textContent = "";
    $("#customer-number").removeAttribute("aria-invalid");
    $("#bill-result").innerHTML = `<div class="empty-result"><div class="empty-graphic"><span>▣</span><i>⌕</i></div><h3>Tagihanmu muncul di sini</h3><p>Masukkan ID pelanggan di samping untuk melihat rincian tagihan.</p></div>`;
  }

  function billKey(service, id) {
    return `${service}:${id}`;
  }

  function isBillPaid(service, id) {
    return state.paidBills.includes(billKey(service, id));
  }

  function isTuitionPaid(id, originalStatus) {
    return originalStatus === "paid" || state.paidTuition.includes(id);
  }

  function showBillResult(service, customerId, record) {
    const paid = isBillPaid(service, customerId);
    const total = record.amount + record.penalty;
    currentBill = { type: "bill", service, customerId, record, total, title: billData[service].label, reference: customerId, detail: record.name };
    $("#bill-result").innerHTML = `
      <div class="bill-result-card">
        <div class="result-topline"><span class="result-check">✓</span><span>TAGIHAN DITEMUKAN</span><span class="result-period">${escapeHTML(record.period)}</span></div>
        <h3>${escapeHTML(record.name)}</h3><p class="result-address">${escapeHTML(record.address)}</p>
        <div class="bill-number-line"><span>${escapeHTML(billData[service].customerLabel)}</span><strong>${escapeHTML(customerId)}</strong></div>
        <div class="bill-breakdown">
          <div><span>Tagihan pokok</span><strong>${money(record.amount)}</strong></div>
          <div><span>Denda keterlambatan</span><strong>${record.penalty ? money(record.penalty) : money(0)}</strong></div>
          <div class="bill-total"><span>Total pembayaran</span><strong>${money(total)}</strong></div>
        </div>
        <div class="due-line"><span>◷</span> Jatuh tempo <strong>${escapeHTML(record.due)}</strong></div>
        ${paid ? `<div class="already-paid"><span>✓</span> Tagihan ini sudah lunas</div>` : `<button class="button button-primary full-button open-payment" type="button">Pilih metode pembayaran <span>→</span></button>`}
      </div>`;
    const button = $(".open-payment", $("#bill-result"));
    if (button) button.addEventListener("click", () => openPayment(currentBill));
  }

  function setButtonLoading(button, loading, text) {
    if (!button) return;
    button.disabled = loading;
    if (loading) {
      button.dataset.originalText = button.innerHTML;
      button.innerHTML = `<span class="spinner"></span>${text}`;
    } else if (button.dataset.originalText) {
      button.innerHTML = button.dataset.originalText;
      delete button.dataset.originalText;
    }
  }

  async function checkBill(event) {
    event.preventDefault();
    const input = $("#customer-number");
    const value = input.value.trim().toUpperCase();
    const isSeminar = currentService === "seminar";
    const valid = isSeminar ? /^[A-Z0-9]{8,16}$/.test(value) : /^\d{8,12}$/.test(value);
    const error = $("#customer-error");
    if (!valid) {
      error.textContent = isSeminar ? "Masukkan kode referensi 8–16 karakter, hanya huruf dan angka." : "Masukkan nomor pelanggan berupa 8–12 digit angka.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    error.textContent = "";
    input.removeAttribute("aria-invalid");
    const button = $("#check-bill-button");
    setButtonLoading(button, true, "Mencari tagihan...");
    await new Promise((resolve) => setTimeout(resolve, 850));
    setButtonLoading(button, false);
    const record = serviceData().records[value];
    if (!record) {
      $("#bill-result").innerHTML = `<div class="lookup-error"><span>⌕</span><h3>Tagihan tidak ditemukan</h3><p>Nomor <strong>${escapeHTML(value)}</strong> belum terdaftar. Coba nomor demo yang tersedia.</p></div>`;
      showToast("Nomor pelanggan tidak ditemukan.", "error");
      return;
    }
    showBillResult(currentService, value, record);
  }

  function renderProviders() {
    $("#provider-grid").innerHTML = mobileProviders.map((provider, index) => {
      const selected = provider.id === selectedProvider;
      const tabbable = selected || (!selectedProvider && index === 0);
      return `
      <button type="button" class="provider-card ${selected ? "selected" : ""}" data-provider="${provider.id}" role="radio" aria-checked="${selected}" tabindex="${tabbable ? 0 : -1}">
        <span class="provider-mark provider-${provider.id}">${escapeHTML(provider.mark)}</span><span>${escapeHTML(provider.name)}</span><i>✓</i>
      </button>`;
    }).join("");
  }

  function renderProducts() {
    $("#product-grid").innerHTML = topupProducts[selectedProductType].map((product) => `
      <button type="button" class="product-card ${selectedProduct && selectedProduct.id === product.id ? "selected" : ""}" data-product="${product.id}">
        <strong>${escapeHTML(product.name)}</strong><span>${money(product.price)}</span>
      </button>`).join("");
  }

  function renderTuition(student) {
    currentStudent = student;
    const installments = student.installments.map((item) => {
      const paid = isTuitionPaid(item.id, item.status);
      return { ...item, paid };
    });
    const unpaidCount = installments.filter((item) => !item.paid).length;
    $("#tuition-results").innerHTML = `
      <div class="student-card">
        <div class="student-avatar">${escapeHTML(student.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase())}</div>
        <div><span>DATA MAHASISWA</span><h2>${escapeHTML(student.name)}</h2><p>${escapeHTML(student.program)} <i>·</i> NIM ${escapeHTML(student.nim)}</p></div>
        <div class="semester-tag">${escapeHTML(student.semester)}</div>
      </div>
      <div class="installment-panel">
        <div class="installment-heading"><div><h2>Tagihan semester</h2><p>Pilih satu atau beberapa tagihan untuk dibayar.</p></div><span class="count-pill">${unpaidCount} belum lunas</span></div>
        <div class="invoice-filter"><label class="field-label" for="invoice-filter-input">Cari nomor / kode tagihan</label><div class="input-wrap"><span class="input-leading">⌕</span><input id="invoice-filter-input" type="search" placeholder="Contoh: SPP-2026-001" aria-describedby="invoice-filter-status"></div><p class="invoice-filter-status" id="invoice-filter-status" role="status">Menampilkan semua tagihan semester.</p></div>
        <div class="table-wrap tuition-table-wrap"><table class="tuition-table"><thead><tr><th scope="col">PILIH</th><th scope="col">NO.</th><th scope="col">KODE TAGIHAN</th><th scope="col">DESKRIPSI</th><th scope="col">JUMLAH</th><th scope="col">STATUS</th></tr></thead>
          <tbody>${installments.map((item, index) => `<tr data-invoice="${escapeHTML(item.id.toLowerCase())}" data-description="${escapeHTML(item.desc.toLowerCase())}"><td>${item.paid ? `<span class="paid-check">✓</span>` : `<input class="installment-checkbox" type="checkbox" value="${escapeHTML(item.id)}" data-amount="${item.amount}" aria-label="Pilih ${escapeHTML(item.desc)}">`}</td><td class="installment-number">${index + 1}</td><td class="invoice-id">${escapeHTML(item.id)}</td><td>${escapeHTML(item.desc)}</td><td class="amount-cell">${money(item.amount)}</td><td><span class="status-pill ${item.paid ? "status-paid" : "status-unpaid"}">${item.paid ? "Lunas" : "Belum lunas"}</span></td></tr>`).join("")}</tbody>
        </table></div>
        <div class="tuition-paybar"><div class="selected-count">Belum ada tagihan dipilih</div><div class="tuition-total"><span>Total dipilih</span><strong>${money(0)}</strong></div><button class="button button-primary tuition-pay-button" type="button" disabled>Bayar tagihan <span>→</span></button></div>
      </div>`;
    $$(".installment-checkbox", $("#tuition-results")).forEach((checkbox) => checkbox.addEventListener("change", updateTuitionSelection));
    $("#invoice-filter-input").addEventListener("input", filterTuitionInvoices);
  }

  function filterTuitionInvoices() {
    const query = $("#invoice-filter-input").value.trim().toLowerCase();
    const rows = $$(".tuition-table tbody tr", $("#tuition-results"));
    let visibleCount = 0;
    rows.forEach((row) => {
      const matches = !query || row.dataset.invoice.includes(query) || row.dataset.description.includes(query);
      row.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    $("#invoice-filter-status").textContent = query
      ? `${visibleCount} tagihan cocok dengan pencarian.`
      : "Menampilkan semua tagihan semester.";
  }

  function updateTuitionSelection() {
    const selected = $$(".installment-checkbox:checked", $("#tuition-results"));
    const total = selected.reduce((sum, checkbox) => sum + Number(checkbox.dataset.amount), 0);
    $(".selected-count", $("#tuition-results")).textContent = `${selected.length} tagihan dipilih`;
    $(".tuition-total strong", $("#tuition-results")).textContent = money(total);
    const button = $(".tuition-pay-button", $("#tuition-results"));
    button.disabled = selected.length === 0;
    button.onclick = () => {
      const items = selected.map((checkbox) => currentStudent.installments.find((item) => item.id === checkbox.value)).filter(Boolean);
      openPayment({
        type: "tuition",
        title: `Biaya kuliah · ${items.length} tagihan`,
        total,
        reference: currentStudent.nim,
        detail: `${currentStudent.name} · ${currentStudent.semester}`,
        itemIds: items.map((item) => item.id),
        itemNames: items.map((item) => item.desc)
      });
    };
  }

  async function checkTuition(event) {
    event.preventDefault();
    const input = $("#nim-input");
    const nim = input.value.trim();
    const error = $("#nim-error");
    if (!/^\d{12}$/.test(nim)) {
      error.textContent = "NIM harus terdiri dari 12 digit angka.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    error.textContent = "";
    input.removeAttribute("aria-invalid");
    const button = $("#check-tuition-button");
    setButtonLoading(button, true, "Memverifikasi NIM...");
    await new Promise((resolve) => setTimeout(resolve, 700));
    setButtonLoading(button, false);
    const student = tuitionData[nim];
    if (!student) {
      $("#tuition-results").innerHTML = `<div class="tuition-empty"><span>⌕</span><strong>NIM tidak ditemukan</strong><p>Pastikan NIM sudah benar atau coba salah satu nomor demo.</p></div>`;
      showToast("NIM belum terdaftar di data simulasi.", "error");
      return;
    }
    renderTuition({ ...student, nim });
  }

  function getProviderForPhone(phone) {
    return mobileProviders.find((provider) => provider.prefixes.some((prefix) => phone.startsWith(prefix)));
  }

  function handlePhoneInput() {
    const input = $("#phone-input");
    const phone = input.value.replace(/\D/g, "").slice(0, 13);
    input.value = phone;
    const error = $("#phone-error");
    error.textContent = "";
    input.removeAttribute("aria-invalid");
    const provider = getProviderForPhone(phone);
    if (provider) {
      selectedProvider = provider.id;
      renderProviders();
    } else if (phone.length >= 4) {
      selectedProvider = null;
      renderProviders();
    }
    if (phone.length >= 10) {
      if (!/^08\d{8,11}$/.test(phone)) {
        error.textContent = "Nomor harus 10–13 digit dan diawali 08.";
        input.setAttribute("aria-invalid", "true");
      } else if (!provider) {
        error.textContent = "Prefix nomor belum didukung.";
        input.setAttribute("aria-invalid", "true");
      }
    }
  }

  async function submitTopup(event) {
    event.preventDefault();
    const phoneInput = $("#phone-input");
    const phone = phoneInput.value.trim();
    const phoneError = $("#phone-error");
    const productError = $("#product-error");
    phoneError.textContent = "";
    productError.textContent = "";
    if (!/^08\d{8,11}$/.test(phone)) {
      phoneError.textContent = "Nomor harus 10–13 digit dan diawali 08.";
      phoneInput.setAttribute("aria-invalid", "true");
      phoneInput.focus();
      return;
    }
    phoneInput.removeAttribute("aria-invalid");
    const detected = getProviderForPhone(phone);
    if (!detected) {
      phoneError.textContent = "Prefix nomor belum didukung. Pilih nomor dari provider yang tersedia.";
      phoneInput.setAttribute("aria-invalid", "true");
      phoneInput.focus();
      return;
    }
    selectedProvider = detected.id;
    renderProviders();
    if (!selectedProduct) {
      productError.textContent = "Pilih nominal atau paket data terlebih dahulu.";
      return;
    }
    const provider = mobileProviders.find((item) => item.id === selectedProvider);
    openPayment({
      type: "topup",
      title: selectedProductType === "pulsa" ? "Isi pulsa" : "Paket data",
      total: selectedProduct.price,
      reference: phone,
      detail: `${provider.name} · ${selectedProduct.name}`,
      product: selectedProduct,
      provider: provider.name,
      phone,
      productType: selectedProductType
    });
  }

  function openPayment(payment) {
    modalReturnFocus = document.activeElement;
    pendingPayment = payment;
    selectedMethod = "";
    renderPaymentModal();
    $("#modal-backdrop").hidden = false;
    document.body.classList.add("modal-open");
    $("#payment-modal").focus();
    $("#modal-close").focus();
  }

  function openHelpModal() {
    modalReturnFocus = document.activeElement;
    pendingPayment = null;
    $("#modal-content").innerHTML = `
      <div class="modal-kicker">PUSAT BANTUAN</div><h2 id="modal-title">Pertanyaan umum</h2><p class="modal-subtitle">Jawaban cepat untuk penggunaan Kipay.</p>
      <div class="faq-list">
        <article><h3>Apakah pembayaran ini sungguhan?</h3><p>Tidak. Kipay hanya simulasi frontend dan tidak menghubungi bank, kampus, atau operator.</p></article>
        <article><h3>Di mana data transaksi disimpan?</h3><p>Riwayat dan status pembayaran disimpan di localStorage browser pada perangkat ini.</p></article>
        <article><h3>Bagaimana mencoba aplikasi?</h3><p>Gunakan salah satu nomor pelanggan atau NIM demo yang tercantum di README.</p></article>
      </div>
      <button class="button button-primary full-button" id="faq-done" type="button">Mengerti</button>`;
    $("#modal-title").setAttribute("tabindex", "-1");
    $("#modal-backdrop").hidden = false;
    document.body.classList.add("modal-open");
    $("#modal-title").focus();
    $("#faq-done").addEventListener("click", closeModal);
  }

  function openBalanceTopup() {
    modalReturnFocus = document.activeElement;
    pendingPayment = null;
    selectedBalanceTopup = 100000;
    renderBalanceTopupModal();
    $("#modal-backdrop").hidden = false;
    document.body.classList.add("modal-open");
    $("#modal-close").focus();
  }

  function renderBalanceTopupModal() {
    const balanceChoices = [50000, 100000, 250000];
    $("#modal-content").innerHTML = `
      <div class="modal-kicker">SALDO SIMULASI</div><h2 id="modal-title">Top up saldo</h2><p class="modal-subtitle">Pilih nominal untuk menambah saldo demo di browser ini.</p>
      <div class="balance-choice-list">${balanceChoices.map((amount) => `<button class="balance-choice ${amount === selectedBalanceTopup ? "selected" : ""}" type="button" data-balance-amount="${amount}" aria-pressed="${amount === selectedBalanceTopup}">${money(amount)}</button>`).join("")}</div>
      <div class="balance-preview"><span>Saldo setelah top up</span><strong>${money(state.balance + selectedBalanceTopup)}</strong></div>
      <button class="button button-primary full-button" id="confirm-balance-topup" type="button">Tambahkan saldo simulasi</button>
      <p class="simulation-caption"><span>ⓘ</span> Saldo demo tidak memiliki nilai uang nyata.</p>`;
    $$(".balance-choice", $("#modal-content")).forEach((button) => button.addEventListener("click", () => {
      selectedBalanceTopup = Number(button.dataset.balanceAmount);
      renderBalanceTopupModal();
      $(`.balance-choice[data-balance-amount="${selectedBalanceTopup}"]`, $("#modal-content")).focus();
    }));
    $("#confirm-balance-topup").addEventListener("click", async () => {
      const confirmButton = $("#confirm-balance-topup");
      setButtonLoading(confirmButton, true, "Memperbarui saldo...");
      await new Promise((resolve) => setTimeout(resolve, 650));
      state.balance += selectedBalanceTopup;
      const transaction = {
        id: `KP${Date.now().toString().slice(-9)}`,
        type: "topup",
        title: "Top up saldo simulasi",
        detail: "Saldo Kipay",
        reference: "KP-SALDO",
        amount: selectedBalanceTopup,
        method: "Saldo Kipay",
        date: new Date().toISOString(),
        status: "Berhasil"
      };
      state.transactions.unshift(transaction);
      if (!saveState()) {
        state.balance -= selectedBalanceTopup;
        state.transactions.shift();
        setButtonLoading(confirmButton, false);
        showToast("Saldo simulasi gagal disimpan di browser.", "error");
        renderBalance();
        return;
      }
      renderBalance();
      renderRecentTransactions();
      if (currentView === "history") renderHistory();
      closeModal();
      showToast(`Saldo simulasi bertambah ${money(selectedBalanceTopup)}.`);
    });
  }

  function closeModal() {
    $("#modal-backdrop").hidden = true;
    document.body.classList.remove("modal-open");
    pendingPayment = null;
    if (modalReturnFocus && modalReturnFocus.isConnected) modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function paymentPreviewMarkup(payment) {
    return `<div class="modal-kicker">KONFIRMASI PEMBAYARAN</div><h2 id="modal-title">Periksa detail pembayaran</h2><p class="modal-subtitle">Pastikan seluruh informasi di bawah sudah benar.</p>
      <div class="payment-summary"><div class="summary-service-icon">${payment.type === "topup" ? "◉" : payment.type === "tuition" ? "▤" : "▣"}</div><div class="summary-copy"><strong>${escapeHTML(payment.title)}</strong><span>${escapeHTML(payment.detail || payment.reference)}</span></div><div class="summary-amount">${money(payment.total)}</div></div>
      <div class="payment-reference"><span>${payment.type === "topup" ? "Nomor tujuan" : payment.type === "tuition" ? "NIM" : "ID pelanggan"}</span><strong>${escapeHTML(payment.reference)}</strong></div>
      <h3 class="method-heading">Pilih metode pembayaran</h3>
      <div class="method-list">
        <button type="button" class="method-option ${selectedMethod === "va" ? "selected" : ""}" data-method="va"><span class="method-icon va-icon">▤</span><span><strong>Virtual Account</strong><small>Transfer melalui bank pilihan</small></span><i>✓</i></button>
        <button type="button" class="method-option ${selectedMethod === "qris" ? "selected" : ""}" data-method="qris"><span class="method-icon qris-icon">▦</span><span><strong>QRIS</strong><small>Scan dengan e-wallet atau mobile banking</small></span><i>✓</i></button>
        <button type="button" class="method-option ${selectedMethod === "teller" ? "selected" : ""}" data-method="teller"><span class="method-icon teller-icon">▣</span><span><strong>Teller / kasir</strong><small>Bayar di minimarket atau kantor layanan</small></span><i>✓</i></button>
      </div>
      ${selectedMethod ? paymentInstructionMarkup(payment) : `<div class="method-placeholder">Pilih salah satu metode untuk melihat instruksi pembayaran.</div>`}
      <button class="button button-primary full-button modal-pay-button" type="button" ${selectedMethod ? "" : "disabled"}>Bayar sekarang <span>→</span></button>
      <p class="simulation-caption"><span>ⓘ</span> Ini simulasi. Tidak ada dana sungguhan yang diproses.</p>`;
  }

  function qrMarkup() {
    let cells = "";
    for (let row = 0; row < 15; row += 1) {
      for (let col = 0; col < 15; col += 1) {
        const finder = (row < 5 && col < 5) || (row < 5 && col > 9) || (row > 9 && col < 5);
        const inFinder = finder && ((row % 10 === 0 || row % 10 === 4) || (col % 10 === 0 || col % 10 === 4) || (row % 10 >= 2 && row % 10 <= 2 && col % 10 >= 2 && col % 10 <= 2));
        const dark = finder ? inFinder : ((row * 7 + col * 11 + row * col) % 4 < 2);
        cells += `<i class="${dark ? "dark" : ""}"></i>`;
      }
    }
    return `<div class="fake-qr" aria-label="QRIS simulasi">${cells}</div>`;
  }

  function paymentInstructionMarkup(payment) {
    if (selectedMethod === "va") {
      const prefixes = { BCA: "8808", BNI: "8809", Mandiri: "8810" };
      const va = `${prefixes[selectedBank]}${String(Date.now()).slice(-10)}`;
      return `<div class="instruction-card"><div class="instruction-title"><span>▤</span><strong>Virtual Account <span id="va-bank-label">${selectedBank}</span></strong></div><label class="bank-picker" for="bank-select">Pilih bank<select id="bank-select" class="bank-select"><option ${selectedBank === "BCA" ? "selected" : ""}>BCA</option><option ${selectedBank === "BNI" ? "selected" : ""}>BNI</option><option ${selectedBank === "Mandiri" ? "selected" : ""}>Mandiri</option></select></label><span class="instruction-label">NOMOR VIRTUAL ACCOUNT</span><div class="copy-value"><span id="va-number">${va}</span><button type="button" class="copy-button" data-copy="${va}">Salin</button></div><p>Transfer tepat sebesar <strong>${money(payment.total)}</strong> melalui ATM, mobile banking, atau internet banking.</p></div>`;
    }
    if (selectedMethod === "qris") {
      return `<div class="instruction-card qris-instruction"><div class="qr-code" id="qris-code"></div><div><strong>QRIS Kipay · simulasi</strong><p>Kode QR ini berisi data demo, bukan kode pembayaran yang dapat ditransaksikan.</p><span class="countdown" id="qris-countdown">Berlaku 05:00</span></div></div>`;
    }
    const code = `KP${String(Date.now()).slice(-10)}`;
    return `<div class="instruction-card"><div class="instruction-title"><span>▣</span><strong>Kode pembayaran kasir</strong></div><span class="instruction-label">TUNJUKKAN KODE INI</span><div class="copy-value">${code}<button type="button" class="copy-button" data-copy="${code}">Salin</button></div><p>Bayar di kasir minimarket atau kantor layanan sebelum kode kedaluwarsa. Lokasi berikut adalah contoh simulasi.</p><div class="location-list"><span>⌖</span> Alfamart Dago, Jl. Ir. H. Juanda No. 88 · Indomaret Asia Afrika, Bandung</div></div>`;
  }

  function renderPaymentModal() {
    if (!pendingPayment) return;
    $("#modal-content").innerHTML = paymentPreviewMarkup(pendingPayment);
    $$(".method-option", $("#modal-content")).forEach((button) => button.addEventListener("click", () => {
      selectedMethod = button.dataset.method;
      renderPaymentModal();
      $(`.method-option[data-method="${selectedMethod}"]`, $("#modal-content")).focus();
    }));
    if (selectedMethod === "qris") {
      const qrTarget = $("#qris-code", $("#modal-content"));
      if (window.QRCode && qrTarget) {
        new window.QRCode(qrTarget, {
          text: `KIPAY-SIMULASI|${pendingPayment.reference}|${pendingPayment.total}`,
          width: 91,
          height: 91,
          colorDark: "#1f382c",
          colorLight: "#ffffff",
          correctLevel: window.QRCode.CorrectLevel.M
        });
      } else if (qrTarget) {
        qrTarget.innerHTML = `${qrMarkup()}<span class="qr-fallback">Pratinjau QR simulasi</span>`;
      }
    }
    const copyButton = $(".copy-button", $("#modal-content"));
    const bankSelect = $("#bank-select", $("#modal-content"));
    if (bankSelect) bankSelect.addEventListener("change", () => {
      selectedBank = bankSelect.value;
      const prefixes = { BCA: "8808", BNI: "8809", Mandiri: "8810" };
      const va = `${prefixes[selectedBank]}${String(Date.now()).slice(-10)}`;
      $("#va-bank-label", $("#modal-content")).textContent = selectedBank;
      $("#va-number", $("#modal-content")).textContent = va;
      copyButton.dataset.copy = va;
    });
    if (copyButton) copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(copyButton.dataset.copy);
        showToast("Kode pembayaran berhasil disalin.");
      } catch {
        showToast("Kode: " + copyButton.dataset.copy, "info");
      }
    });
    const payButton = $(".modal-pay-button", $("#modal-content"));
    if (payButton) payButton.addEventListener("click", processPayment);
    if (selectedMethod === "qris") startCountdown();
  }

  function startCountdown() {
    let seconds = 300;
    const countdown = $("#qris-countdown");
    if (!countdown) return;
    clearInterval(startCountdown.timer);
    startCountdown.timer = setInterval(() => {
      seconds = Math.max(0, seconds - 1);
      const target = $("#qris-countdown");
      if (!target || $("#modal-backdrop").hidden || selectedMethod !== "qris") {
        clearInterval(startCountdown.timer);
        return;
      }
      target.textContent = `Berlaku ${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
      if (!seconds) clearInterval(startCountdown.timer);
    }, 1000);
  }

  async function processPayment() {
    if (!pendingPayment || !selectedMethod) return;
    const button = $(".modal-pay-button", $("#modal-content"));
    setButtonLoading(button, true, "Memproses pembayaran...");
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const payment = pendingPayment;
    const transaction = {
      id: `KP${Date.now().toString().slice(-9)}`,
      type: payment.type,
      title: payment.title,
      detail: payment.detail || payment.reference,
      reference: payment.reference,
      amount: payment.total,
      method: { va: "Virtual Account", qris: "QRIS", teller: "Teller / kasir" }[selectedMethod],
      date: new Date().toISOString(),
      status: "Berhasil"
    };
    if (payment.type === "bill") {
      state.paidBills.push(billKey(payment.service, payment.customerId));
    } else if (payment.type === "tuition") {
      state.paidTuition.push(...payment.itemIds.filter((id) => !state.paidTuition.includes(id)));
    }
    state.transactions.unshift(transaction);
    const saved = saveState();
    renderReceipt(transaction);
    renderRecentTransactions();
    if (currentView === "history") renderHistory();
    if (currentView === "tuition" && currentStudent) renderTuition(currentStudent);
    if (payment.type === "bill" && currentView === "bills") showBillResult(payment.service, payment.customerId, payment.record);
    showToast(saved
      ? "Pembayaran berhasil disimulasikan."
      : "Pembayaran simulasi selesai, tetapi riwayat gagal disimpan di browser.", saved ? "success" : "error");
  }

  function renderReceipt(transaction) {
    const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" }).format(new Date(transaction.date));
    $("#modal-content").innerHTML = `
      <div class="receipt-success"><span>✓</span></div><div class="modal-kicker receipt-kicker">TRANSAKSI BERHASIL</div><h2 id="modal-title">Pembayaran selesai!</h2><p class="modal-subtitle">Terima kasih, transaksi kamu berhasil disimulasikan.</p>
      <div class="receipt-card"><div class="receipt-brand"><span class="brand-mark">k<span>.</span></span><strong>kipay<span>.</span></strong><small>BUKTI PEMBAYARAN</small></div><div class="receipt-divider"></div>
        <div class="receipt-row"><span>ID transaksi</span><strong>${escapeHTML(transaction.id)}</strong></div><div class="receipt-row"><span>Jenis transaksi</span><strong>${escapeHTML(transaction.title)}</strong></div>
        <div class="receipt-row"><span>Detail</span><strong>${escapeHTML(transaction.detail)}</strong></div><div class="receipt-row"><span>Metode pembayaran</span><strong>${escapeHTML(transaction.method)}</strong></div>
        <div class="receipt-row"><span>Tanggal</span><strong>${escapeHTML(dateTime)}</strong></div><div class="receipt-divider"></div><div class="receipt-total"><span>Total dibayar</span><strong>${money(transaction.amount)}</strong></div>
        <div class="receipt-watermark">SIMULASI — TIDAK ADA DANA SUNGGUHAN</div>
      </div><div class="receipt-actions"><button class="button button-outline" id="print-receipt">⌑ Cetak struk</button><button class="button button-primary" id="done-receipt">Selesai</button></div>`;
    $("#print-receipt").addEventListener("click", () => window.print());
    $("#done-receipt").addEventListener("click", closeModal);
    $("#modal-title").setAttribute("tabindex", "-1");
    $("#modal-title").focus();
  }

  function renderTransactionRow(transaction, compact = false) {
    const icon = transaction.type === "topup" ? "◉" : transaction.type === "tuition" ? "▤" : "▣";
    const date = formatDate(new Date(transaction.date));
    return `<div class="${compact ? "recent-row" : "history-row"}"><span class="transaction-icon ${transaction.type}">${icon}</span><div class="transaction-main"><strong>${escapeHTML(transaction.title)}</strong><span>${escapeHTML(transaction.detail)}</span></div><span class="transaction-date">${date}</span><span class="transaction-method">${escapeHTML(transaction.method)}</span><strong class="transaction-amount">${money(transaction.amount)}</strong><span class="status-pill status-paid">Berhasil</span></div>`;
  }

  function renderRecentTransactions() {
    const target = $("#recent-transactions");
    const transactions = state.transactions.slice(0, 3);
    target.innerHTML = transactions.length ? transactions.map((item) => renderTransactionRow(item, true)).join("") : `<div class="recent-empty"><span>◷</span><div><strong>Belum ada transaksi terbaru</strong><p>Tagihan yang berhasil dibayar akan tampil di sini.</p></div><button class="text-button" data-view-link="bills">Cek tagihan <span>→</span></button></div>`;
    const button = $(".recent-empty [data-view-link]", target);
    if (button) button.addEventListener("click", () => setView(button.dataset.viewLink));
  }

  function renderHistory() {
    const filter = $("#history-filter").value;
    const transactions = state.transactions.filter((item) => filter === "all" || item.type === filter);
    $("#history-count").textContent = String(state.transactions.length);
    $("#history-total").textContent = money(state.transactions.reduce((sum, item) => sum + item.amount, 0));
    $("#history-last").textContent = state.transactions.length ? formatDate(new Date(state.transactions[0].date)) : "—";
    renderSpendingChart();
    $("#history-body").innerHTML = transactions.map((item) => {
      const icon = item.type === "topup" ? "◉" : item.type === "tuition" ? "▤" : "▣";
      return `<tr><td><div class="history-transaction"><span class="transaction-icon ${item.type}">${icon}</span><span><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.id)}</small></span></div></td><td>${escapeHTML(item.reference)}</td><td>${formatDate(new Date(item.date))}</td><td>${escapeHTML(item.method)}</td><td class="amount-cell">${money(item.amount)}</td><td><span class="status-pill status-paid">Berhasil</span></td></tr>`;
    }).join("");
    $("#history-empty").hidden = transactions.length > 0;
    $(".table-wrap", $("#view-history")).hidden = transactions.length === 0;
  }

  function renderSpendingChart() {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const amount = state.transactions.reduce((sum, transaction) => {
        const transactionDate = new Date(transaction.date);
        return transactionDate.getFullYear() === date.getFullYear() && transactionDate.getMonth() === date.getMonth()
          ? sum + transaction.amount
          : sum;
      }, 0);
      return { label: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(date), amount };
    });
    const max = Math.max(...months.map((month) => month.amount), 1);
    $("#chart-total").textContent = money(months.reduce((sum, month) => sum + month.amount, 0));
    $("#spending-chart").setAttribute("aria-label", `Grafik pengeluaran enam bulan terakhir. ${months.map((month) => `${month.label}: ${money(month.amount)}`).join(", ")}`);
    $("#spending-chart").innerHTML = months.map((month) => {
      const height = month.amount ? Math.max(8, Math.round((month.amount / max) * 100)) : 3;
      return `<div class="chart-column" title="${escapeHTML(month.label)}: ${money(month.amount)}"><strong>${month.amount ? money(month.amount) : "—"}</strong><div class="chart-track"><i style="height:${height}%"></i></div><span>${escapeHTML(month.label)}</span></div>`;
    }).join("");
  }

  function bindEvents() {
    $$(".nav-link, .mobile-nav-link, [data-view-link]").forEach((button) => button.addEventListener("click", (event) => {
      event.preventDefault();
      setView(button.dataset.viewLink);
    }));
    $$(".service-tab").forEach((button) => button.addEventListener("click", () => selectService(button.dataset.service)));
    $$("[data-open-service]").forEach((button) => button.addEventListener("click", () => {
      setView("bills");
      selectService(button.dataset.openService);
    }));
    $("#bill-form").addEventListener("submit", checkBill);
    $("#customer-number").addEventListener("input", () => {
      $("#customer-error").textContent = "";
      $("#customer-number").removeAttribute("aria-invalid");
    });
    $("#clear-customer").addEventListener("click", () => { $("#customer-number").value = ""; $("#customer-number").focus(); });
    $("#tuition-form").addEventListener("submit", checkTuition);
    $("#nim-input").addEventListener("input", () => {
      $("#nim-error").textContent = "";
      $("#nim-input").removeAttribute("aria-invalid");
    });
    $$("[data-fill-nim]").forEach((button) => button.addEventListener("click", () => {
      $("#nim-input").value = button.dataset.fillNim;
      $("#tuition-form").requestSubmit();
    }));
    $("#provider-grid").addEventListener("click", (event) => {
      const button = event.target.closest("[data-provider]");
      if (!button) return;
      selectedProvider = button.dataset.provider;
      renderProviders();
      $(`[data-provider="${selectedProvider}"]`, $("#provider-grid")).focus();
    });
    $("#provider-grid").addEventListener("keydown", (event) => {
      const direction = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      const currentIndex = mobileProviders.findIndex((provider) => provider.id === selectedProvider);
      const startIndex = currentIndex < 0 ? 0 : currentIndex;
      const nextIndex = (startIndex + direction + mobileProviders.length) % mobileProviders.length;
      selectedProvider = mobileProviders[nextIndex].id;
      renderProviders();
      $(`[data-provider="${selectedProvider}"]`, $("#provider-grid")).focus();
    });
    $("#product-grid").addEventListener("click", (event) => {
      const button = event.target.closest("[data-product]");
      if (!button) return;
      selectedProduct = topupProducts[selectedProductType].find((item) => item.id === button.dataset.product) || null;
      $("#product-error").textContent = "";
      renderProducts();
    });
    $$(".product-switch-button").forEach((button) => button.addEventListener("click", () => {
      selectedProductType = button.dataset.productType;
      selectedProduct = null;
      $$(".product-switch-button").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      renderProducts();
    }));
    $("#phone-input").addEventListener("input", handlePhoneInput);
    $("#topup-form").addEventListener("submit", submitTopup);
    $("#history-filter").addEventListener("change", renderHistory);
    $("#clear-history").addEventListener("click", () => {
      if (!state.transactions.length) {
        showToast("Riwayat transaksi masih kosong.", "info");
        return;
      }
      if (!window.confirm("Hapus semua riwayat transaksi dari perangkat ini? Tagihan yang sudah lunas tetap berstatus lunas.")) return;
      const previousTransactions = state.transactions;
      state.transactions = [];
      if (!saveState()) {
        state.transactions = previousTransactions;
        renderHistory();
        showToast("Riwayat gagal dihapus dari penyimpanan browser.", "error");
        return;
      }
      renderHistory();
      renderRecentTransactions();
      showToast("Riwayat transaksi berhasil dihapus.", "info");
    });
    $("#modal-close").addEventListener("click", closeModal);
    $("#modal-backdrop").addEventListener("click", (event) => {
      if (event.target === $("#modal-backdrop")) closeModal();
    });
    document.addEventListener("keydown", (event) => {
      if ($("#modal-backdrop").hidden) return;
      if (event.key === "Escape") {
        closeModal();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = $$("button:not(:disabled), select, input, [tabindex='0']", $("#payment-modal")).filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    $("#add-balance").addEventListener("click", openBalanceTopup);
    $("#notifications-button").addEventListener("click", () => showToast("Belum ada notifikasi baru.", "info"));
    $$("[data-open-help]").forEach((button) => button.addEventListener("click", openHelpModal));
    $("#theme-toggle").addEventListener("click", toggleTheme);
  }

  let savedTheme = "light";
  try {
    savedTheme = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch (error) {
    console.warn("Preferensi tema Kipay tidak dapat dibaca.", error);
  }
  applyTheme(savedTheme);
  renderProviders();
  renderProducts();
  renderBalance();
  bindEvents();
  $("#dashboard-date").textContent = new Intl.DateTimeFormat("id-ID", {
    weekday: "long", day: "2-digit", month: "long", year: "numeric"
  }).format(new Date()).toUpperCase();
  renderRecentTransactions();
})();
