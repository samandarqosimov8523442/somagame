/* SomaGame — "PREMYERA" katalog, savat, to'lov va subtitr treklari */

/* ---------- Mahalliy xotira ---------- */

function loadStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* xotira yopiq bo'lsa ham ishlayveradi */
  }
}

/* ---------- Holat ---------- */

const state = {
  genre: null,
  query: "",
  sort: "popular",
  cart: loadStore("somagame_cart", []),
  cards: loadStore("somagame_cards", []),
  savedCard: null,
  currentGame: null,
  paying: false,
};

const IMG_BASE = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps";
const headerImg = (appid) => `${IMG_BASE}/${appid}/header.jpg`;

/* ---------- Elementlar ---------- */

const $ = (id) => document.getElementById(id);

const gamesGrid = $("gamesGrid");
const genreFilters = $("genreFilters");
const emptyState = $("emptyState");
const searchInput = $("searchInput");
const sortSelect = $("sortSelect");
const toastStack = $("toastStack");

const cartDrawer = $("cartDrawer");
const cartBtn = $("cartBtn");
const cartCount = $("cartCount");
const cartHeadCount = $("cartHeadCount");
const cartItems = $("cartItems");
const cartEmpty = $("cartEmpty");
const cartFoot = $("cartFoot");
const cartTotal = $("cartTotal");
const checkoutBtn = $("checkoutBtn");

const gameModal = $("gameModal");
const modalImg = $("modalImg");
const modalTitle = $("modalTitle");
const modalMeta = $("modalMeta");
const modalDesc = $("modalDesc");
const modalPrice = $("modalPrice");
const modalOldPrice = $("modalOldPrice");
const modalDiscount = $("modalDiscount");
const modalBuy = $("modalBuy");
const modalAddCart = $("modalAddCart");

const checkoutModal = $("checkoutModal");
const checkoutView = $("checkoutView");
const successView = $("successView");
const checkoutTotal = $("checkoutTotal");
const orderNumber = $("orderNumber");
const cardForm = $("cardForm");
const cardNumber = $("cardNumber");
const cardExpiry = $("cardExpiry");
const cardCvv = $("cardCvv");
const cardName = $("cardName");
const saveCard = $("saveCard");
const payBtn = $("payBtn");
const savedCardsWrap = $("savedCards");
const cardView = $("cardView");
const payView = $("payView");
const payOrderId = $("payOrderId");
const paymeLink = $("paymeLink");
const clickLink = $("clickLink");
const payWait = $("payWait");
const cardBrand = $("cardBrand");
const previewNumber = $("previewNumber");
const previewName = $("previewName");
const previewExpiry = $("previewExpiry");

/* ---------- Yordamchi funksiyalar ---------- */

const lang = () => SomaI18n.lang;

function formatNumber(n) {
  if (lang() === "en") return n.toLocaleString("en-US");
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const money = (n) => (n === 0 ? t("game.free") : `${formatNumber(n)} ${t("currency")}`);
const byId = (id) => GAMES.find((g) => g.id === id);
const discount = (game) =>
  game.oldPrice && game.price > 0 ? Math.round((1 - game.price / game.oldPrice) * 100) : 0;

function luhn(digits) {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

function guessBrand(digits) {
  if (/^8600/.test(digits)) return "UzCard";
  if (/^9860/.test(digits)) return "Humo";
  if (/^4/.test(digits)) return "Visa";
  if (/^5/.test(digits)) return "Mastercard";
  return "CARD";
}

function toast(message) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  toastStack.appendChild(el);
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

/* ---------- Janr filtrlari ---------- */

function renderFilters() {
  const genres = [...new Set(GAMES.flatMap((g) => g.genres))];
  const all = `<button class="chip${state.genre === null ? " active" : ""}" data-genre="" role="tab" aria-selected="${state.genre === null}">${t("filters.all")}</button>`;
  genreFilters.innerHTML =
    all +
    genres
      .map(
        (genre) =>
          `<button class="chip${genre === state.genre ? " active" : ""}" data-genre="${genre}" role="tab" aria-selected="${genre === state.genre}">${t(`genre.${genre}`)}</button>`
      )
      .join("");
}

genreFilters.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  state.genre = chip.dataset.genre || null;
  renderFilters();
  renderGames();
});

/* ---------- Saralash va qidiruv ---------- */

function visibleGames() {
  let list = GAMES.filter((g) => {
    const matchesGenre = state.genre === null || g.genres.includes(state.genre);
    const q = state.query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.genres.some((genre) => t(`genre.${genre}`).toLowerCase().includes(q)) ||
      g.genres.some((genre) => genre.toLowerCase().includes(q));
    return matchesGenre && matchesQuery;
  });

  switch (state.sort) {
    case "rating":
      list = [...list].sort((a, b) => b.rating - a.rating);
      break;
    case "new":
      list = [...list].sort((a, b) => b.year - a.year);
      break;
    case "az":
      list = [...list].sort((a, b) => a.title.localeCompare(b.title, lang()));
      break;
    default:
      list = [...list].sort((a, b) => b.downloads - a.downloads);
  }
  return list;
}

/* ---------- O'yin kartalari ---------- */

function cardTemplate(game, index) {
  const frame = String(index + 1).padStart(2, "0");
  const badge = game.badge ? `<span class="card-badge">${SomaI18n.badgeLabel(game.badge)}</span>` : "";
  const quote = SomaI18n.gameQuote(game);

  return `
    <article class="game-card" data-game="${game.id}" tabindex="0" role="button">
      <div class="card-media">
        <img src="${headerImg(game.appid)}" alt="${t("modal.cover", { game: game.title })}" loading="lazy" />
        <span class="frame-no">FR · ${frame}</span>
        ${badge}
        <span class="card-cc">CC · ${lang().toUpperCase()}</span>
        ${quote ? `<p class="card-quote">${quote}</p>` : ""}
      </div>
      <div class="card-body">
        <h3 class="card-title">${game.title}</h3>
        <div class="card-genres">${game.genres.map((g) => `<span>${t(`genre.${g}`)}</span>`).join("")}</div>
        <div class="card-foot">
          <span class="foot-left">
            <span class="rating">★ ${game.rating.toFixed(1)}</span>
            <span class="card-votes">${t("card.votes")}</span>
          </span>
          <span class="card-status">${t("card.status")}</span>
        </div>
      </div>
    </article>`;
}

function renderGames() {
  const list = visibleGames();
  gamesGrid.innerHTML = list.map(cardTemplate).join("");
  emptyState.hidden = list.length > 0;
  gamesGrid.hidden = list.length === 0;
}

gamesGrid.addEventListener("click", (e) => {
  const card = e.target.closest(".game-card");
  if (card) openGameModal(card.dataset.game);
});

gamesGrid.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest(".game-card");
  if (card) {
    e.preventDefault();
    openGameModal(card.dataset.game);
  }
});

searchInput.addEventListener("input", (e) => {
  state.query = e.target.value;
  renderGames();
});

sortSelect.addEventListener("change", (e) => {
  state.sort = e.target.value;
  renderGames();
});

$("resetFilters").addEventListener("click", () => {
  state.genre = null;
  state.query = "";
  searchInput.value = "";
  renderFilters();
  renderGames();
});

/* ---------- Savat ---------- */

const cartGames = () => state.cart.map(byId).filter(Boolean);
const cartSum = () => cartGames().reduce((sum, g) => sum + g.price, 0);

function renderCart() {
  const items = cartGames();

  cartCount.textContent = items.length;
  cartCount.hidden = items.length === 0;
  cartHeadCount.textContent = `(${items.length})`;
  cartEmpty.hidden = items.length > 0;
  cartFoot.hidden = items.length === 0;

  cartItems.innerHTML = items
    .map(
      (g) => `
      <div class="cart-item">
        <img src="${headerImg(g.appid)}" alt="" />
        <div class="ci-info">
          <h4>${g.title}</h4>
          <span>${money(g.price)}</span>
        </div>
        <button class="icon-btn ci-remove" data-remove="${g.id}" aria-label="${t("cart.removeAria", { game: g.title })}">✕</button>
      </div>`
    )
    .join("");

  cartTotal.textContent = money(cartSum());
}

function addToCart(id) {
  if (state.cart.includes(id)) {
    toast(t("toast.inCart"));
    return;
  }
  state.cart.push(id);
  saveStore("somagame_cart", state.cart);
  renderCart();
  toast(t("toast.added"));
}

cartItems.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove]");
  if (!btn) return;
  state.cart = state.cart.filter((id) => id !== btn.dataset.remove);
  saveStore("somagame_cart", state.cart);
  renderCart();
});

function openCart() {
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeCart() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  if (checkoutModal.hidden) document.body.style.overflow = "";
}

cartBtn.addEventListener("click", openCart);
cartDrawer.addEventListener("click", (e) => {
  if (e.target.closest("[data-close-cart]")) closeCart();
});

/* ---------- O'yin modali ---------- */

let lastFocused = null;

function openGameModal(id) {
  const game = byId(id);
  if (!game) return;

  state.currentGame = game;
  lastFocused = document.activeElement;

  modalImg.src = headerImg(game.appid);
  modalImg.alt = t("modal.cover", { game: game.title });
  modalTitle.textContent = game.title;
  modalMeta.innerHTML = [
    `<span class="accent">★ ${game.rating.toFixed(1)}</span>`,
    `<span>${game.year}</span>`,
    ...game.genres.map((g) => `<span>${t(`genre.${g}`)}</span>`),
    `<span class="accent">${t("card.status")}</span>`,
  ].join("");
  modalDesc.textContent = SomaI18n.gameDesc(game);

  modalPrice.textContent = t("modal.planPrice", { price: money(game.price) });
  modalOldPrice.textContent = "";
  modalOldPrice.hidden = true;
  modalDiscount.textContent = "";
  modalDiscount.hidden = true;
  modalBuy.textContent = t("modal.vote");
  modalAddCart.textContent = t("modal.ask");
  modalBuy.href = `https://t.me/somagame_uz_bot?start=vote_${game.id}`;
  modalAddCart.href = "https://t.me/somagame_uz_bot";

  gameModal.hidden = false;
  document.body.style.overflow = "hidden";
  gameModal.querySelector(".modal-close").focus();
}

function closeGameModal() {
  gameModal.hidden = true;
  if (checkoutModal.hidden && !cartDrawer.classList.contains("open")) document.body.style.overflow = "";
  if (lastFocused && lastFocused.focus) lastFocused.focus();
}

gameModal.addEventListener("click", (e) => {
  if (e.target.closest("[data-close-modal]")) closeGameModal();
});

/* Modal tugmalari havola — savatga qo'shish yo'q */
document.querySelectorAll("[data-hero-game]").forEach((btn) => {
  btn.addEventListener("click", () => {
    setDemoIndex(0);
    openGameModal(btn.dataset.heroGame);
  });
});

/* ---------- To'lov konfiguratsiyasi ---------- */

let paymentConfig = { demo: true };
let pollTimer = null;

fetch("/api/config")
  .then((res) => (res.ok ? res.json() : null))
  .then((cfg) => {
    if (cfg) paymentConfig = cfg;
  })
  .catch(() => {
    /* statik rejim: demo to'lov */
  });

/* ---------- To'lov ---------- */

function updatePreview() {
  previewNumber.textContent = cardNumber.value || "•••• •••• •••• ••••";
  previewName.textContent = cardName.value.trim().toUpperCase() || t("card.holderPh");
  previewExpiry.textContent = cardExpiry.value || "MM/YY";

  if (state.savedCard !== null) {
    cardBrand.textContent = (state.cards[state.savedCard]?.brand || "CARD").toUpperCase();
  } else {
    const digits = cardNumber.value.replace(/\D/g, "");
    cardBrand.textContent = digits.length >= 2 ? guessBrand(digits) : t("card.brand");
  }
}

function renderSavedCards() {
  savedCardsWrap.innerHTML = state.cards.length
    ? `
      <h4>${t("card.savedTitle")}</h4>
      <div class="saved-list">
        ${state.cards
          .map(
            (c, i) => `
          <div class="saved-card${state.savedCard === i ? " active" : ""}">
            <button type="button" class="sc-pick" data-pick="${i}">
              <span class="sc-brand">${c.brand}</span>
              <span class="sc-mask">•••• ${c.last4}</span>
              <span class="sc-exp">${c.expiry}</span>
            </button>
            <button type="button" class="sc-del" data-del="${i}" aria-label="${t("card.delAria")}">✕</button>
          </div>`
          )
          .join("")}
      </div>`
    : "";
}

function clearCardFields() {
  cardNumber.value = "";
  cardExpiry.value = "";
  cardCvv.value = "";
  cardName.value = "";
  [cardNumber, cardExpiry, cardName].forEach((el) => (el.readOnly = false));
}

function openCheckout() {
  if (state.cart.length === 0) {
    toast(t("toast.cartEmpty"));
    return;
  }
  closeCart();
  state.savedCard = null;
  clearCardFields();
  ["errNumber", "errExpiry", "errCvv", "errName"].forEach((id) => ($(id).textContent = ""));
  [cardNumber, cardExpiry, cardCvv, cardName].forEach((el) => el.classList.remove("invalid"));
  renderSavedCards();
  updatePreview();
  checkoutTotal.textContent = money(cartSum());
  checkoutView.hidden = false;
  successView.hidden = true;

  const real = !paymentConfig.demo;
  cardView.hidden = real;
  payView.hidden = !real;
  if (real) startRealPayment();

  checkoutModal.hidden = false;
  document.body.style.overflow = "hidden";
  if (!real) cardNumber.focus();
}

function closeCheckout() {
  checkoutModal.hidden = true;
  stopPolling();
  state.savedCard = null;
  clearCardFields();
  checkoutView.hidden = false;
  successView.hidden = true;
  if (!cartDrawer.classList.contains("open") && gameModal.hidden) document.body.style.overflow = "";
}

/* Haqiqiy to'lov: buyurtma yaratish va to'lov havolalari */

async function startRealPayment() {
  payOrderId.textContent = "…";
  paymeLink.hidden = true;
  clickLink.hidden = true;
  payWait.hidden = false;

  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: state.cart }),
    });
    if (!res.ok) throw new Error();
    const order = await res.json();

    payOrderId.textContent = order.orderId;
    if (order.paymeUrl) {
      paymeLink.href = order.paymeUrl;
      paymeLink.hidden = false;
    }
    if (order.clickUrl) {
      clickLink.href = order.clickUrl;
      clickLink.hidden = false;
    }
    startPolling(order.orderId);
  } catch {
    toast(t("toast.payServer"));
    payWait.hidden = true;
  }
}

function startPolling(orderId) {
  stopPolling();
  pollTimer = setInterval(async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.status === "paid") {
        stopPolling();
        orderNumber.textContent = `${t("success.order")} ${orderId}`;
        state.cart = [];
        saveStore("somagame_cart", state.cart);
        renderCart();
        checkoutView.hidden = true;
        successView.hidden = false;
      }
    } catch {
      /* keyingi urinishda */
    }
  }, 3000);
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

checkoutBtn.addEventListener("click", openCheckout);

checkoutModal.addEventListener("click", (e) => {
  if (e.target.closest("[data-close-checkout]")) closeCheckout();
});

/* Karta kiritish maydonlari */

cardNumber.addEventListener("input", () => {
  if (state.savedCard !== null) return;
  const digits = cardNumber.value.replace(/\D/g, "").slice(0, 16);
  cardNumber.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  updatePreview();
});

cardExpiry.addEventListener("input", () => {
  if (state.savedCard !== null) return;
  let d = cardExpiry.value.replace(/\D/g, "").slice(0, 4);
  if (d.length >= 3) d = `${d.slice(0, 2)}/${d.slice(2)}`;
  cardExpiry.value = d;
  updatePreview();
});

cardCvv.addEventListener("input", () => {
  cardCvv.value = cardCvv.value.replace(/\D/g, "").slice(0, 3);
});

cardName.addEventListener("input", () => {
  if (state.savedCard !== null) return;
  cardName.value = cardName.value.replace(/[^\p{L}\s'.-]/gu, "").toUpperCase();
  updatePreview();
});

/* Saqlangan kartalar bilan ishlash */

savedCardsWrap.addEventListener("click", (e) => {
  const pick = e.target.closest("[data-pick]");
  const del = e.target.closest("[data-del]");

  if (pick) {
    const i = Number(pick.dataset.pick);
    if (state.savedCard === i) {
      state.savedCard = null;
      clearCardFields();
    } else {
      state.savedCard = i;
      const c = state.cards[i];
      cardNumber.value = `•••• •••• •••• ${c.last4}`;
      cardExpiry.value = c.expiry;
      cardName.value = c.holder;
      [cardNumber, cardExpiry, cardName].forEach((el) => (el.readOnly = true));
    }
    cardCvv.value = "";
    renderSavedCards();
    updatePreview();
    return;
  }

  if (del) {
    const i = Number(del.dataset.del);
    if (state.savedCard === i) {
      state.savedCard = null;
      clearCardFields();
    } else if (state.savedCard !== null && state.savedCard > i) {
      state.savedCard--;
    }
    state.cards.splice(i, 1);
    saveStore("somagame_cards", state.cards);
    renderSavedCards();
    updatePreview();
    toast(t("toast.cardDeleted"));
  }
});

/* Tekshirish */

function setError(input, errEl, message) {
  errEl.textContent = message;
  input.classList.toggle("invalid", Boolean(message));
  return !message;
}

function validateCard() {
  let ok = true;
  const digits = cardNumber.value.replace(/\D/g, "");

  if (state.savedCard === null) {
    ok =
      setError(cardNumber, $("errNumber"), digits.length !== 16 || !luhn(digits) ? t("err.number") : "") && ok;

    const [mm, yy] = cardExpiry.value.split("/");
    const expired = !mm || !yy || +mm < 1 || +mm > 12 || new Date(2000 + +yy, +mm) <= new Date();
    ok = setError(cardExpiry, $("errExpiry"), expired ? t("err.expiry") : "") && ok;
    ok = setError(cardName, $("errName"), cardName.value.trim().length < 3 ? t("err.name") : "") && ok;
  } else {
    setError(cardNumber, $("errNumber"), "");
    setError(cardExpiry, $("errExpiry"), "");
    setError(cardName, $("errName"), "");
  }

  ok = setError(cardCvv, $("errCvv"), !/^\d{3}$/.test(cardCvv.value) ? t("err.cvv") : "") && ok;
  return ok;
}

cardForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (state.paying) return;
  if (!validateCard()) return;

  state.paying = true;
  payBtn.disabled = true;
  payBtn.innerHTML = `<span class="spinner"></span> ${t("card.paying")}`;

  setTimeout(() => {
    if (saveCard.checked && state.savedCard === null) {
      const digits = cardNumber.value.replace(/\D/g, "");
      state.cards.unshift({
        brand: guessBrand(digits),
        last4: digits.slice(-4),
        holder: cardName.value.trim().toUpperCase(),
        expiry: cardExpiry.value,
      });
      saveStore("somagame_cards", state.cards);
    }

    orderNumber.textContent = `${t("success.order")} SG-${Math.floor(100000 + Math.random() * 900000)}`;
    state.cart = [];
    saveStore("somagame_cart", state.cart);
    renderCart();

    checkoutView.hidden = true;
    successView.hidden = false;

    state.paying = false;
    payBtn.disabled = false;
    payBtn.textContent = t("card.pay");
  }, 1400);
});

/* ---------- Klaviatura ---------- */

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!checkoutModal.hidden) closeCheckout();
  else if (!gameModal.hidden) closeGameModal();
  else if (cartDrawer.classList.contains("open")) closeCart();
});

/* ---------- Jonli subtitr demosi ---------- */

const DEMO_KEYS = ["demo.1", "demo.2", "demo.3"];
const subtitleBand = document.querySelector(".subtitle-band");
const demoLang = $("demoLang");
const demoSrc = $("demoSrc");
const demoType = $("demoType");
const demoToggle = $("demoToggle");

let demoIndex = 0;
let demoTyping = null;
let demoRotate = null;
let demoOn = true;

function typeDemo() {
  clearInterval(demoTyping);
  const full = t(`${DEMO_KEYS[demoIndex]}.tr`);
  demoSrc.textContent = t(`${DEMO_KEYS[demoIndex]}.src`);
  demoType.textContent = "";
  let i = 0;
  demoTyping = setInterval(() => {
    demoType.textContent = full.slice(0, ++i);
    if (i >= full.length) clearInterval(demoTyping);
  }, 28);
}

function setDemoIndex(next) {
  demoIndex = ((next % DEMO_KEYS.length) + DEMO_KEYS.length) % DEMO_KEYS.length;
  if (demoOn) typeDemo();
}

function startDemoRotation() {
  clearInterval(demoRotate);
  demoRotate = setInterval(() => setDemoIndex(demoIndex + 1), 7200);
}

function refreshDemo() {
  demoLang.textContent = lang().toUpperCase();
  if (demoOn) typeDemo();
}

if (demoToggle) {
  demoToggle.addEventListener("click", () => {
    demoOn = !demoOn;
    subtitleBand.classList.toggle("off", !demoOn);
    demoToggle.setAttribute("aria-pressed", String(demoOn));
    if (demoOn) typeDemo();
    else clearInterval(demoTyping);
  });
}

/* ---------- Titrlar tasmasi (marquee) ---------- */

function renderTicker() {
  const items = [
    "SOMAGAME PREMIERE",
    "MINECRAFT · O'ZBEKCHA",
    "1177 SATR",
    "MOD EMAS · BAN YO'Q",
    "JAVA 1.20 – 1.21.8",
    "BEPUL",
    ...GAMES.slice(0, 6).map((g) => g.title.toUpperCase()),
    "@SOMAGAME_UZ_BOT",
  ];
  const track = $("tickerTrack");
  if (!track) return;
  const html = items.map((label, i) => `<span class="ticker-item${i % 4 === 1 ? " hot" : ""}">${label}</span>`).join("");
  track.innerHTML = html + html;
}

/* ---------- Plyonka progressi ---------- */

const filmBar = $("filmBar");
function updateFilmBar() {
  if (!filmBar) return;
  const h = document.documentElement.scrollHeight - window.innerHeight;
  const p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
  filmBar.style.width = `${p * 100}%`;
}
window.addEventListener("scroll", updateFilmBar, { passive: true });
window.addEventListener("resize", updateFilmBar);

/* ---------- Scroll reveal ---------- */

const revealObserver =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      )
    : null;

function observeReveals() {
  if (revealObserver) document.body.classList.add("reveal-ready");
  document.querySelectorAll(".reveal").forEach((el) => {
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add("in");
  });
}

/* ---------- Til almashganda ---------- */

window.addEventListener("somagame:lang", () => {
  renderFilters();
  renderGames();
  renderCart();
  refreshDemo();
  if (!gameModal.hidden && state.currentGame) openGameModal(state.currentGame.id);
  if (!checkoutModal.hidden) {
    if (state.paying) payBtn.innerHTML = `<span class="spinner"></span> ${t("card.paying")}`;
    else payBtn.textContent = t("card.pay");
    renderSavedCards();
    updatePreview();
    const lastOrder = orderNumber.textContent.replace(/^.*?SG-/, "SG-");
    if (successView.hidden === false && lastOrder.startsWith("SG-")) {
      orderNumber.textContent = `${t("success.order")} ${lastOrder}`;
    }
  }
  updateFilmBar();
});

/* ---------- Ishga tushirish ---------- */

renderFilters();
renderGames();
renderCart();
renderTicker();
refreshDemo();
startDemoRotation();
observeReveals();
updateFilmBar();
