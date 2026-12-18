(() => {
  "use strict";

  const STORAGE_KEY = "inventory_app_data_v1";
  const THEME_KEY = "inventory_app_theme_v1";

  const DEMO_ITEMS = [
    {
      id: "1715000000001",
      sku: "ART-101",
      name: "Кофе в зернах Арабика 1кг",
      category: "Сырье",
      qty: 4,
      minQty: 5,
      price: 1200
    },
    {
      id: "1715000000002",
      sku: "ART-102",
      name: "Молоко 3.2% 1л",
      category: "Сырье",
      qty: 18,
      minQty: 12,
      price: 115
    },
    {
      id: "1715000000003",
      sku: "PKG-204",
      name: "Стакан бумажный 350мл (50 шт)",
      category: "Упаковка",
      qty: 2,
      minQty: 5,
      price: 290
    },
    {
      id: "1715000000004",
      sku: "PKG-205",
      name: "Крышка с питейником 90мм",
      category: "Упаковка",
      qty: 0,
      minQty: 4,
      price: 340
    },
    {
      id: "1715000000005",
      sku: "SYR-301",
      name: "Сироп Карамель 1л",
      category: "Сырье",
      qty: 6,
      minQty: 3,
      price: 580
    },
    {
      id: "1715000000006",
      sku: "CON-410",
      name: "Фильтры бумажные V60 (100 шт)",
      category: "Расходники",
      qty: 3,
      minQty: 3,
      price: 420
    },
    {
      id: "1715000000007",
      sku: "PRD-501",
      name: "Дрип-пакет Эфиопия (10 шт)",
      category: "Готовая продукция",
      qty: 14,
      minQty: 6,
      price: 650
    }
  ];

  const state = {
    items: [],
    search: "",
    category: "all",
    statusView: "all", // all | low | out | ok
    sortBy: "name",
    sortDir: "asc",
    lastDeleted: null
  };

  const el = {
    sidebarNav: document.getElementById("sidebarNav"),
    navCountAll: document.getElementById("navCountAll"),
    navCountLow: document.getElementById("navCountLow"),
    navCountOut: document.getElementById("navCountOut"),
    navCountOk: document.getElementById("navCountOk"),

    themeToggle: document.getElementById("sidebar-theme-toggle"),
    themeIcon: document.getElementById("themeIcon"),
    themeLabel: document.getElementById("themeLabel"),
    navBtnDemo: document.getElementById("navBtnDemo"),
    navBtnExport: document.getElementById("navBtnExport"),

    kpiTotalItems: document.getElementById("kpiTotalItems"),
    kpiOkBar: document.getElementById("kpiOkBar"),
    kpiOkPct: document.getElementById("kpiOkPct"),

    kpiTotalValue: document.getElementById("kpiTotalValue"),
    kpiDonutArc: document.getElementById("kpiDonutArc"),
    kpiDonutText: document.getElementById("kpiDonutText"),
    kpiCatCount: document.getElementById("kpiCatCount"),

    kpiLowCount: document.getElementById("kpiLowCount"),
    kpiLowBar: document.getElementById("kpiLowBar"),
    kpiLowPct: document.getElementById("kpiLowPct"),

    kpiTotalUnits: document.getElementById("kpiTotalUnits"),
    kpiStockHealthBar: document.getElementById("kpiStockHealthBar"),
    kpiOutText: document.getElementById("kpiOutText"),

    categoryBars: document.getElementById("categoryBars"),
    thresholdBars: document.getElementById("thresholdBars"),

    searchInput: document.getElementById("searchInput"),
    btnClearSearch: document.getElementById("btnClearSearch"),
    categoryFilter: document.getElementById("categoryFilter"),
    lowStockOnly: document.getElementById("lowStockOnly"),
    lowOnlyChip: document.getElementById("lowOnlyChip"),
    visibleCountLabel: document.getElementById("visibleCountLabel"),

    tableScroll: document.getElementById("tableScroll"),
    inventoryBody: document.getElementById("inventoryBody"),
    emptyState: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptyDesc: document.getElementById("emptyDesc"),
    emptyActions: document.getElementById("emptyActions"),

    btnAddItem: document.getElementById("btnAddItem"),
    btnLoadDemo: document.getElementById("btnLoadDemo"),
    btnExportCsv: document.getElementById("btnExportCsv"),

    modalBackdrop: document.getElementById("itemModalBackdrop"),
    modalTitle: document.getElementById("modalTitle"),
    btnCloseModal: document.getElementById("btnCloseModal"),
    btnCancelModal: document.getElementById("btnCancelModal"),
    itemForm: document.getElementById("itemForm"),

    fieldId: document.getElementById("fieldId"),
    fieldName: document.getElementById("fieldName"),
    fieldSku: document.getElementById("fieldSku"),
    fieldCategory: document.getElementById("fieldCategory"),
    fieldQty: document.getElementById("fieldQty"),
    fieldMinQty: document.getElementById("fieldMinQty"),
    fieldPrice: document.getElementById("fieldPrice"),

    errName: document.getElementById("errName"),
    errSku: document.getElementById("errSku"),
    errCategory: document.getElementById("errCategory"),
    errQty: document.getElementById("errQty"),
    errMinQty: document.getElementById("errMinQty"),
    errPrice: document.getElementById("errPrice"),

    toastContainer: document.getElementById("notification-container")
  };

  const currencyFmt = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  const numberFmt = new Intl.NumberFormat("ru-RU");

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = String(raw.name ?? "").trim();
    const sku = String(raw.sku ?? "").trim();
    const category = String(raw.category ?? "Без категории").trim() || "Без категории";
    const qty = Math.max(0, Math.floor(Number(raw.qty) || 0));
    const minQty = Math.max(0, Math.floor(Number(raw.minQty) || 0));
    const price = Math.max(0, Number(raw.price) || 0);
    const id = raw.id ? String(raw.id) : String(Date.now()) + Math.random().toString(36).slice(2, 6);

    if (!name && !sku) return null;
    return { id, sku: sku || "—", name: name || "Без названия", category, qty, minQty, price };
  }

  function loadItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.items = [];
        return;
      }
      const parsed = JSON.parse(raw);
      state.items = Array.isArray(parsed) ? parsed.map(normalizeItem).filter(Boolean) : [];
    } catch (err) {
      console.error("Ошибка чтения localStorage:", err);
      state.items = [];
    }
  }

  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch (err) {
      console.error("Ошибка сохранения в localStorage:", err);
      showToast("Не удалось сохранить данные в браузере");
    }
  }

  function applyTheme(isDark) {
    document.body.classList.toggle("dark-theme", isDark);
    el.themeIcon.textContent = isDark ? "☀️" : "🌙";
    el.themeLabel.textContent = isDark ? "Светлая тема" : "Тёмная тема";
  }

  function initTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      applyTheme(saved === "dark");
    } catch {
      applyTheme(false);
    }
  }

  function toggleTheme() {
    const nextDark = !document.body.classList.contains("dark-theme");
    applyTheme(nextDark);
    try {
      localStorage.setItem(THEME_KEY, nextDark ? "dark" : "light");
    } catch {
      // ignore
    }
  }

  function getFilteredItems() {
    const q = state.search.trim().toLowerCase();

    const filtered = state.items.filter((item) => {
      if (state.category !== "all" && item.category !== state.category) {
        return false;
      }
      if (state.statusView === "low" && item.qty > item.minQty) {
        return false;
      }
      if (state.statusView === "out" && item.qty !== 0) {
        return false;
      }
      if (state.statusView === "ok" && item.qty <= item.minQty) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.sku} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = state.sortDir === "asc" ? 1 : -1;
    filtered.sort((a, b) => {
      switch (state.sortBy) {
        case "sku":
          return a.sku.localeCompare(b.sku, "ru") * dir;
        case "category":
          return a.category.localeCompare(b.category, "ru") * dir;
        case "qty":
          return (a.qty - b.qty) * dir;
        case "price":
          return (a.price - b.price) * dir;
        case "total":
          return (a.qty * a.price - b.qty * b.price) * dir;
        case "name":
        default:
          return a.name.localeCompare(b.name, "ru") * dir;
      }
    });

    return filtered;
  }

  function renderKPIsAndSidebar() {
    const totalItems = state.items.length;
    let totalUnits = 0;
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;
    const categories = new Set();

    for (const item of state.items) {
      totalUnits += item.qty;
      totalValue += item.qty * item.price;
      categories.add(item.category);
      if (item.qty === 0) {
        outCount++;
        lowCount++;
      } else if (item.qty <= item.minQty) {
        lowCount++;
      }
    }

    const okCount = totalItems - lowCount;
    const okPct = totalItems > 0 ? Math.round((okCount / totalItems) * 100) : 0;
    const lowPct = totalItems > 0 ? Math.round((lowCount / totalItems) * 100) : 0;
    const nonZeroPct = totalItems > 0 ? Math.round(((totalItems - outCount) / totalItems) * 100) : 0;

    el.navCountAll.textContent = totalItems;
    el.navCountLow.textContent = lowCount;
    el.navCountOut.textContent = outCount;
    el.navCountOk.textContent = okCount;

    el.sidebarNav.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === state.statusView);
    });
    el.lowStockOnly.checked = state.statusView === "low";
    el.lowOnlyChip.classList.toggle("active", state.statusView === "low");

    el.kpiTotalItems.textContent = numberFmt.format(totalItems);
    el.kpiOkBar.style.width = `${okPct}%`;
    el.kpiOkPct.textContent = `${okPct}%`;

    el.kpiTotalValue.textContent = currencyFmt.format(totalValue);
    const circumference = 2 * Math.PI * 19;
    const dash = (okPct / 100) * circumference;
    el.kpiDonutArc.setAttribute("stroke-dasharray", `${dash.toFixed(2)} ${circumference.toFixed(2)}`);
    el.kpiDonutText.textContent = `${okPct}%`;
    el.kpiCatCount.textContent = `${categories.size} кат.`;

    el.kpiLowCount.textContent = numberFmt.format(lowCount);
    el.kpiLowCount.classList.toggle("expense", lowCount > 0);
    el.kpiLowBar.style.width = `${lowPct}%`;
    el.kpiLowPct.textContent = `${lowPct}%`;

    el.kpiTotalUnits.textContent = numberFmt.format(totalUnits);
    el.kpiStockHealthBar.style.width = `${nonZeroPct}%`;
    el.kpiOutText.textContent = outCount > 0 ? `${outCount} с нулем` : "Без нулей";
  }

  function renderAnalytics() {
    if (state.items.length === 0) {
      el.categoryBars.innerHTML = `<div class="card-subtitle">Добавьте товары или загрузите демо-данные</div>`;
      el.thresholdBars.innerHTML = `<div class="card-subtitle">Добавьте товары или загрузите демо-данные</div>`;
      return;
    }

    const catTotals = new Map();
    for (const item of state.items) {
      catTotals.set(item.category, (catTotals.get(item.category) || 0) + item.qty * item.price);
    }
    const sortedCats = Array.from(catTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const maxCatVal = Math.max(1, ...sortedCats.map((c) => c[1]));

    el.categoryBars.innerHTML = sortedCats.map(([cat, val]) => {
      const pct = Math.round((val / maxCatVal) * 100);
      return `
        <div class="top-category-item">
          <div class="top-category-header">
            <span class="top-category-name">${escapeHtml(cat)}</span>
            <span class="top-category-stats">${currencyFmt.format(val)}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${pct}%;"></div>
          </div>
        </div>
      `;
    }).join("");

    const ranked = [...state.items]
      .sort((a, b) => {
        const rA = a.minQty > 0 ? a.qty / a.minQty : a.qty + 1;
        const rB = b.minQty > 0 ? b.qty / b.minQty : b.qty + 1;
        return rA - rB;
      })
      .slice(0, 5);

    el.thresholdBars.innerHTML = ranked.map((item) => {
      const scaleMax = Math.max(1, item.qty, item.minQty * 1.5);
      const factPct = Math.min(100, Math.round((item.qty / scaleMax) * 100));
      const minPct = Math.min(98, Math.round((item.minQty / scaleMax) * 100));
      const isLow = item.qty <= item.minQty;
      const fillClass = isLow ? "danger" : "light";

      return `
        <div class="top-category-item">
          <div class="top-category-header">
            <span class="top-category-name">${escapeHtml(item.name)}</span>
            <span class="top-category-stats">${numberFmt.format(item.qty)} / ${numberFmt.format(item.minQty)}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill ${fillClass}" style="width: ${factPct}%;"></div>
            ${item.minQty > 0 ? `<div class="threshold-mark" style="left: ${minPct}%;" title="Мин. порог: ${item.minQty}"></div>` : ""}
          </div>
        </div>
      `;
    }).join("");
  }

  function renderCategorySelect() {
    const categories = Array.from(new Set(state.items.map((i) => i.category))).sort((a, b) =>
      a.localeCompare(b, "ru")
    );
    const current = state.category;

    el.categoryFilter.innerHTML = `<option value="all">Все категории</option>` +
      categories.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join("");

    if (categories.includes(current)) {
      el.categoryFilter.value = current;
    } else {
      state.category = "all";
      el.categoryFilter.value = "all";
    }
  }

  function renderSortIndicators() {
    document.querySelectorAll("thead th.sortable").forEach((th) => {
      const ind = th.querySelector(".sort-ind");
      if (th.dataset.sort === state.sortBy) {
        ind.textContent = state.sortDir === "asc" ? "▲" : "▼";
      } else {
        ind.textContent = "";
      }
    });
  }

  function renderTable() {
    const visible = getFilteredItems();
    el.visibleCountLabel.textContent = `Показано: ${visible.length} из ${state.items.length}`;
    renderSortIndicators();

    if (visible.length === 0) {
      el.tableScroll.hidden = true;
      el.emptyState.hidden = false;

      if (state.items.length === 0) {
        el.emptyTitle.textContent = "Склад пока пуст";
        el.emptyDesc.textContent = "Добавьте первый товар вручную или загрузите готовый набор демо-данных для тестирования.";
        el.emptyActions.innerHTML = `
          <button type="button" class="btn btn-primary" data-empty-action="add">+ Добавить товар</button>
          <button type="button" class="btn" data-empty-action="demo">Загрузить демо-данные</button>
        `;
      } else {
        el.emptyTitle.textContent = "Ничего не найдено";
        el.emptyDesc.textContent = "Измените поисковый запрос или сбросьте фильтры.";
        el.emptyActions.innerHTML = `
          <button type="button" class="btn" data-empty-action="reset">Сбросить фильтры</button>
        `;
      }
      el.inventoryBody.innerHTML = "";
      return;
    }

    el.tableScroll.hidden = false;
    el.emptyState.hidden = true;

    el.inventoryBody.innerHTML = visible.map((item) => {
      const total = item.qty * item.price;
      const isOut = item.qty === 0;
      const isLow = !isOut && item.qty <= item.minQty;
      const rowClass = isOut ? "row-out" : isLow ? "row-low" : "";

      let statusHtml = `<span class="status-pill status-ok">В норме</span>`;
      if (isOut) {
        statusHtml = `<span class="status-pill status-out">Нет в наличии</span>`;
      } else if (isLow) {
        statusHtml = `<span class="status-pill status-low">Заканчивается</span>`;
      }

      return `
        <tr class="${rowClass}" data-id="${escapeHtml(item.id)}">
          <td><span class="sku-code">${escapeHtml(item.sku)}</span></td>
          <td><div class="item-name">${escapeHtml(item.name)}</div></td>
          <td><span class="cat-pill">${escapeHtml(item.category)}</span></td>
          <td class="center">
            <div class="qty-control">
              <button
                type="button"
                class="qty-btn"
                data-action="dec"
                data-id="${escapeHtml(item.id)}"
                ${item.qty <= 0 ? "disabled" : ""}
                title="Списать 1 ед."
                aria-label="Уменьшить остаток на 1"
              >−</button>
              <span class="qty-val">${numberFmt.format(item.qty)}</span>
              <button
                type="button"
                class="qty-btn"
                data-action="inc"
                data-id="${escapeHtml(item.id)}"
                title="Добавить 1 ед."
                aria-label="Увеличить остаток на 1"
              >+</button>
            </div>
            <div class="min-qty-sub">порог: ${numberFmt.format(item.minQty)}</div>
          </td>
          <td class="num">${currencyFmt.format(item.price)}</td>
          <td class="num"><strong>${currencyFmt.format(total)}</strong></td>
          <td class="center">${statusHtml}</td>
          <td class="center">
            <div class="row-actions">
              <button
                type="button"
                class="btn btn-ghost btn-icon"
                data-action="edit"
                data-id="${escapeHtml(item.id)}"
                title="Редактировать"
                aria-label="Редактировать товар"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                </svg>
              </button>
              <button
                type="button"
                class="btn btn-danger-ghost btn-icon"
                data-action="delete"
                data-id="${escapeHtml(item.id)}"
                title="Удалить"
                aria-label="Удалить товар"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  function renderAll() {
    renderKPIsAndSidebar();
    renderAnalytics();
    renderCategorySelect();
    renderTable();
  }

  function adjustQty(id, delta) {
    const item = state.items.find((i) => i.id === id);
    if (!item) return;
    const nextQty = Math.max(0, item.qty + delta);
    if (nextQty === item.qty) return;
    item.qty = nextQty;
    saveItems();
    renderAll();
  }

  function deleteItem(id) {
    const index = state.items.findIndex((i) => i.id === id);
    if (index === -1) return;
    const [removed] = state.items.splice(index, 1);
    state.lastDeleted = { item: removed, index };
    saveItems();
    renderAll();
    showToast(`Удалено: ${removed.name}`, true);
  }

  function undoLastDelete() {
    if (!state.lastDeleted) return;
    const { item, index } = state.lastDeleted;
    state.items.splice(Math.min(index, state.items.length), 0, item);
    state.lastDeleted = null;
    saveItems();
    renderAll();
  }

  function loadDemoData() {
    if (state.items.length > 0) {
      const confirmed = window.confirm("Текущий список товаров будет заменен демо-данными. Продолжить?");
      if (!confirmed) return;
    }
    state.items = DEMO_ITEMS.map((item) => ({ ...item }));
    state.search = "";
    state.category = "all";
    state.statusView = "all";
    el.searchInput.value = "";
    el.btnClearSearch.classList.remove("visible");
    saveItems();
    renderAll();
    showToast("Демо-данные загружены");
  }

  function exportCsv() {
    const rowsToExport = getFilteredItems();
    if (rowsToExport.length === 0) {
      showToast("Нет данных для экспорта");
      return;
    }

    const headers = ["ID", "Артикул", "Название", "Категория", "Остаток", "Мин. порог", "Цена за ед.", "Стоимость"];
    const csvEscape = (val) => {
      const str = String(val ?? "");
      if (/[;"\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [
      headers.map(csvEscape).join(";"),
      ...rowsToExport.map((item) => [
        item.id,
        item.sku,
        item.name,
        item.category,
        item.qty,
        item.minQty,
        item.price,
        (item.qty * item.price).toFixed(2)
      ].map(csvEscape).join(";"))
    ];

    const bom = "\uFEFF";
    const blob = new Blob([bom + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `inventory_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`Экспортировано позиций: ${rowsToExport.length}`);
  }

  function clearFormErrors() {
    [el.errName, el.errSku, el.errCategory, el.errQty, el.errMinQty, el.errPrice].forEach((node) => {
      node.classList.remove("visible");
    });
  }

  function openModal(item = null) {
    clearFormErrors();
    if (item) {
      el.modalTitle.textContent = "Редактировать товар";
      el.fieldId.value = item.id;
      el.fieldName.value = item.name;
      el.fieldSku.value = item.sku;
      el.fieldCategory.value = item.category;
      el.fieldQty.value = String(item.qty);
      el.fieldMinQty.value = String(item.minQty);
      el.fieldPrice.value = String(item.price);
    } else {
      el.modalTitle.textContent = "Новый товар";
      el.fieldId.value = "";
      el.itemForm.reset();
      el.fieldQty.value = "0";
      el.fieldMinQty.value = "5";
    }
    el.modalBackdrop.classList.add("open");
    setTimeout(() => el.fieldName.focus(), 30);
  }

  function closeModal() {
    el.modalBackdrop.classList.remove("open");
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    clearFormErrors();

    const id = el.fieldId.value.trim();
    const name = el.fieldName.value.trim();
    const sku = el.fieldSku.value.trim();
    const category = el.fieldCategory.value.trim();
    const qty = Number(el.fieldQty.value);
    const minQty = Number(el.fieldMinQty.value);
    const price = Number(el.fieldPrice.value);

    let valid = true;
    if (!name) { el.errName.classList.add("visible"); valid = false; }
    if (!sku) { el.errSku.classList.add("visible"); valid = false; }
    if (!category) { el.errCategory.classList.add("visible"); valid = false; }
    if (!Number.isFinite(qty) || qty < 0) { el.errQty.classList.add("visible"); valid = false; }
    if (!Number.isFinite(minQty) || minQty < 0) { el.errMinQty.classList.add("visible"); valid = false; }
    if (!Number.isFinite(price) || price < 0) { el.errPrice.classList.add("visible"); valid = false; }

    if (!valid) return;

    const payload = {
      id: id || String(Date.now()),
      sku,
      name,
      category,
      qty: Math.floor(qty),
      minQty: Math.floor(minQty),
      price: Math.round(price * 100) / 100
    };

    if (id) {
      const idx = state.items.findIndex((i) => i.id === id);
      if (idx !== -1) {
        state.items[idx] = payload;
        showToast("Товар обновлен");
      }
    } else {
      state.items.unshift(payload);
      showToast("Товар добавлен");
    }

    saveItems();
    closeModal();
    renderAll();
  }

  function showToast(message, withUndo = false) {
    const toast = document.createElement("div");
    toast.className = "toast";

    const textSpan = document.createElement("span");
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    if (withUndo) {
      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "toast-undo";
      undoBtn.textContent = "Отменить";
      undoBtn.addEventListener("click", () => {
        undoLastDelete();
        toast.remove();
      });
      toast.appendChild(undoBtn);
    }

    el.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), withUndo ? 5000 : 2800);
  }

  function bindEvents() {
    el.btnAddItem.addEventListener("click", () => openModal());
    el.btnLoadDemo.addEventListener("click", loadDemoData);
    el.btnExportCsv.addEventListener("click", exportCsv);
    el.navBtnDemo.addEventListener("click", loadDemoData);
    el.navBtnExport.addEventListener("click", exportCsv);
    el.themeToggle.addEventListener("click", toggleTheme);

    el.btnCloseModal.addEventListener("click", closeModal);
    el.btnCancelModal.addEventListener("click", closeModal);
    el.modalBackdrop.addEventListener("click", (e) => {
      if (e.target === el.modalBackdrop) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && el.modalBackdrop.classList.contains("open")) closeModal();
    });
    el.itemForm.addEventListener("submit", handleFormSubmit);

    el.sidebarNav.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-view]");
      if (!btn) return;
      state.statusView = btn.dataset.view;
      renderKPIsAndSidebar();
      renderTable();
    });

    el.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      el.btnClearSearch.classList.toggle("visible", state.search.length > 0);
      renderTable();
    });

    el.btnClearSearch.addEventListener("click", () => {
      state.search = "";
      el.searchInput.value = "";
      el.btnClearSearch.classList.remove("visible");
      renderTable();
      el.searchInput.focus();
    });

    el.categoryFilter.addEventListener("change", (e) => {
      state.category = e.target.value;
      renderTable();
    });

    el.lowStockOnly.addEventListener("change", (e) => {
      state.statusView = e.target.checked ? "low" : "all";
      renderKPIsAndSidebar();
      renderTable();
    });

    document.querySelectorAll("thead th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.dataset.sort;
        if (state.sortBy === key) {
          state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        } else {
          state.sortBy = key;
          state.sortDir = "asc";
        }
        renderTable();
      });
    });

    el.inventoryBody.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      if (action === "inc") adjustQty(id, 1);
      else if (action === "dec") adjustQty(id, -1);
      else if (action === "edit") {
        const item = state.items.find((i) => i.id === id);
        if (item) openModal(item);
      } else if (action === "delete") {
        deleteItem(id);
      }
    });

    el.emptyActions.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-empty-action]");
      if (!btn) return;
      const action = btn.dataset.emptyAction;
      if (action === "add") openModal();
      else if (action === "demo") loadDemoData();
      else if (action === "reset") {
        state.search = "";
        state.category = "all";
        state.statusView = "all";
        el.searchInput.value = "";
        el.btnClearSearch.classList.remove("visible");
        renderAll();
      }
    });
  }

  initTheme();
  loadItems();
  bindEvents();
  renderAll();
})();
