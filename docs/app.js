// MONEO — персональный финансовый помощник (часть 1)
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { categorize, EXPENSE_KEYS, INCOME_KEYS, TRANSFER_KEYS } from "./categorize.js?v=24";
import { CATS, t, setLang, getLang, locale, catName, catEmoji, catKey, vocative, setCustomCats, isCustom, catTop, catParent } from "./i18n.js?v=24";
import { logoDomain, logoUrl } from "./logos.js?v=24";

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

// ---------- состояние ----------
const S = { user: null, accounts: [], tx: [], goals: [], moves: [], rules: [], subs: [], debts: [], debtMoves: [], cats: [], funds: [], fundMoves: [],
  settings: { budget: 0, save_pct: 10, lang: "uk", display_name: "Вікторія", savings_plan: 0 }, rates: null };
const UI = { view: "home", homeRange: "today", anRange: "m1", moneyTab: "accounts", subsTab: "active",
  q: "", fAcc: "", fCat: "", fKind: "", sort: "date", hideTotal: false, anOff: 0, calOff: 0 };

// ---------- помощники ----------
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SYM = { UAH: "₴", USD: "$", EUR: "€", PLN: "zł", GBP: "£" };
const CURS = ["UAH", "USD", "EUR", "PLN", "GBP"];
const fmt = (n, cur = "UAH", dec = 2) => Number(n || 0).toLocaleString(locale(), { minimumFractionDigits: dec, maximumFractionDigits: dec }) + " " + (SYM[cur] ?? cur);
const fmt0 = (n, cur = "UAH") => fmt(Math.round(n || 0), cur, 0);
const num = (v) => { const n = parseFloat(String(v ?? "").replace(/[\s ]/g, "").replace("−", "-").replace(",", ".")); return isFinite(n) ? n : 0; };
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const localDay = (iso) => ymd(new Date(iso));
const todayStr = () => ymd(new Date());
const startOfMonth = (d = new Date(), k = 0) => new Date(d.getFullYear(), d.getMonth() + k, 1);
const daysInMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
const fdate = (iso, o = { day: "numeric", month: "long" }) => new Date(iso).toLocaleDateString(locale(), o);
const ftime = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
const round50 = (n) => Math.max(0, Math.round(n / 50) * 50);
function toast(s) { const el = $("toast"); el.textContent = s; el.classList.remove("hidden"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add("hidden"), 3000); }
async function fnError(e) { try { const j = await e.context.json(); return j.error || e.message; } catch { return e.message; } }
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------- иконки ----------
const P = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
  chart: '<path d="M5 20V12M10 20V5M15 20v-9M20 20v-5"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 9h15a3 3 0 0 0 0 0"/><path d="M6 6V5a2 2 0 0 1 2-2h9"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10"/>',
  swap: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>', up: '<path d="M7 17 17 7M9 7h8v8"/>', down: '<path d="M7 7l10 10M17 9v8H9"/>',
  chev: '<path d="m9 6 6 6-6 6"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6Z"/><path d="m9 12 2 2 4-4"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  coins: '<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5S14.5 12.4 14.5 11V7"/><path d="M9.5 15.4c.6 1.2 2.9 2.1 5.5 2.1 3 0 5.5-1.1 5.5-2.5v-4c0-1.2-1.8-2.2-4.3-2.4"/>',
  back: '<path d="m15 6-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};
Object.assign(P, {
  pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
  dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  minus: '<path d="M5 12h14"/>', upr: '<path d="M7 17 17 7M9 7h8v8"/>', dnr: '<path d="M7 7l10 10M17 9v8H9"/>',
  calen: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  chat: '<path d="M5 18.5V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8.5z"/><path d="M9 9.5h6M9 12.5h4"/>',
  rcpt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 11.5h6M9 15h3"/>',
  swap2: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
});
const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

// Пушистый зайчик, выглядывающий из-за карточки
const BUNNY = `<img class="bunny" src="bunny.png" alt="">`;

const CI = {
  groceries: '<path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  cafe: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H16"/>',
  transport: '<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M8 17v3M16 17v3"/>',
  health: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
  beauty: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  clothes: '<path d="M8 4 4 6.5l1.8 4L8 9.5V20h8V9.5l2.2 1 1.8-4L16 4a4 4 0 0 1-8 0Z"/>',
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
  utilities: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/>',
  subscriptions: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  travel: '<path d="M21 4 3 11l7 2.5L12.5 21 21 4ZM10 13.5 21 4"/>',
  education: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5ZM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5Z"/>',
  gifts: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18M12 9v11M12 9S10.5 4 8 5s.5 4 4 4ZM12 9s1.5-5 4-4-.5 4-4 4Z"/>',
  pets: '<circle cx="7" cy="10" r="1.8"/><circle cx="10.5" cy="6.5" r="1.8"/><circle cx="14.5" cy="6.5" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M12 12c-3 0-5.5 3.5-5.5 5.5 0 1.5 1.2 2.5 2.7 2.5 1 0 1.8-.6 2.8-.6s1.8.6 2.8.6c1.5 0 2.7-1 2.7-2.5C17.5 15.5 15 12 12 12Z"/>',
  fun: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M8 5v14M16 5v14M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5"/>',
  delivery: '<path d="M12 3 4 7v10l8 4 8-4V7Z"/><path d="m4 7 8 4 8-4M12 11v10"/>',
  shopping: '<path d="M6 8h12l-1 12H7Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  transfers: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
  finance: '<path d="M3 9.5 12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  cash: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  other: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  salary: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17"/>',
  scholarship: '<path d="m2.5 9.5 9.5-4.5 9.5 4.5-9.5 4.5Z"/><path d="M6.5 11.5v4c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4"/>',
  sidejob: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  cashback: '<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5S14.5 12.4 14.5 11V7M9.5 15.4c.6 1.2 2.9 2.1 5.5 2.1 3 0 5.5-1.1 5.5-2.5v-4"/>',
  transfers_in: '<path d="M7 7l10 10M17 9v8H9"/>', gift_in: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18M12 9v11"/>',
  refund: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', other_in: '<path d="M12 5v14M5 12h14"/>',
  own: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
  savings: '<path d="M5 11a6 5 0 0 1 11-2.5h2.5l-1 2.5c.9.7 1.5 1.6 1.5 2.5h1.5v3H19c-.7 1-1.7 1.6-3 2v2h-2.5v-1.5h-3V21H8v-2.3A5.5 5 0 0 1 5 14V11Z"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6Z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5Z"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>', rule: '<path d="M4 6h16M4 12h10M4 18h6"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', out: '<path d="M14 4h5v16h-5M10 12h9M7 8l-4 4 4 4"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4M12 7.5v1.5M12 15.5V17"/>',
  layers: '<path d="m12 4 8.5 4.5L12 13 3.5 8.5Z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>',
};
const svgI = (body, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
CI.scan = P.scan; CI.mic = P.mic; CI.edit = '<path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>';
Object.assign(CI, { parents: CI.gifts, debt: CI.transfers, calen: P.calen, chat: P.chat, rcpt: P.rcpt });
// Категорії — смайлик на пастельному фоні (як у банку); службові значки — лінійні іконки
const EMO_BG = { groceries: "#eaf4dc", cafe: "#f9e7d6", transport: "#dcecf1", health: "#f8e0e0", beauty: "#f7e2ee", clothes: "#e7e2f6", home: "#ebe8de", utilities: "#e0e9f8",
  subscriptions: "#e9e4f6", travel: "#dcf1f6", education: "#f0e8dc", gifts: "#f6e0ef", pets: "#f2ece2", fun: "#e3e3f8", delivery: "#efefef", shopping: "#f7e4ee", transfers: "#e4e7ee",
  finance: "#e6e6e9", cash: "#e2e8f2", other: "#efeff1", salary: "#e8f0e2", scholarship: "#ece6f6", sidejob: "#f6efdc", cashback: "#f7f0d8", transfers_in: "#e2eef4", gift_in: "#f7e2ee",
  parents: "#f6e6ee", refund: "#e2ecf6", other_in: "#e8f2e4", own: "#e8e8ee", savings: "#f8e6ec", debt: "#f3ece0" };
function cic(key, cls = "") {
  const ck = CATS[key] ? key : catKey(key);
  if ((CATS[key] || ck !== "other") && !isCustom(key)) return `<div class="cic emo ${cls}" style="background:${EMO_BG[ck] || "#efeff1"}">${esc(catEmoji(ck))}</div>`;
  if (isCustom(key) && catKey(key) !== "other") return `<div class="cic ${cls}" style="font-size:${cls.includes("lg") ? 26 : 19}px">${esc(catEmoji(key))}</div>`; const k = CI[key] ? key : CI[catKey(key)] ? catKey(key) : "other"; return `<div class="cic ${cls}">${svgI(CI[k], cls.includes("lg") ? 28 : 20)}</div>`; }
function logo(text, cat, big = false) {
  const d = logoDomain(text);
  if (!d) return cic(catKey(cat), big ? "lg" : "");
  return `<div class="logo${big ? " lg" : ""}"><img src="${esc(logoUrl(d))}" alt="" loading="lazy" data-fbc="${esc(catKey(cat))}" data-big="${big ? 1 : ""}"></div>`;
}
// если логотип не загрузился — иконка категории
document.addEventListener("error", (e) => { const im = e.target; if (im.tagName === "IMG" && im.dataset.fbc) im.parentNode.outerHTML = cic(im.dataset.fbc, im.dataset.big ? "lg" : ""); }, true);

// ---------- загрузка ----------
async function fetchAll(table, order) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select("*").order(order, { ascending: false }).range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}
async function load() {
  try {
    const [accounts, tx, goals, moves, rules, subs, st] = await Promise.all([
      fetchAll("accounts", "created_at"), fetchAll("transactions", "occurred_at"), fetchAll("goals", "created_at"),
      fetchAll("goal_moves", "created_at"), fetchAll("category_rules", "created_at"), fetchAll("subscriptions", "created_at"),
      sb.from("settings").select("*").maybeSingle(),
    ]);
    // Борги (частина 2) — якщо таблиць ще немає, просто порожньо
    const [debts, debtMoves, cats, funds, fundMoves] = await Promise.all([fetchAll("debts", "created_at").catch(() => []), fetchAll("debt_moves", "created_at").catch(() => []), fetchAll("categories", "created_at").catch(() => []), fetchAll("funds", "created_at").catch(() => []), fetchAll("fund_moves", "occurred_at").catch(() => [])]);
    Object.assign(S, { accounts: accounts.reverse(), tx, goals: goals.reverse(), moves, rules, subs, debts, debtMoves, cats: cats.reverse(), funds: funds.reverse(), fundMoves });
    setCustomCats(S.cats);
    setTimeout(() => syncFunds().catch(() => {}), 0);
    if (st.data) S.settings = { ...S.settings, ...st.data };
    setLang(S.settings.lang);
    await advanceSubs();
  } catch (e) { toast(e.message); }
  render();
  loadRates();
}
async function loadRates() {
  const c = store.get("rates", null);
  if (c && Date.now() - c.at < 30 * 60 * 1000) { S.rates = c.data; return; }
  const { data } = await sb.functions.invoke("rates").catch(() => ({}));
  if (data && data.rates) { S.rates = data; store.set("rates", { at: Date.now(), data }); render(); }
  else if (c) S.rates = c.data;
}
async function saveSettings(patch) {
  S.settings = { ...S.settings, ...patch };
  const { owner, ...rest } = S.settings;
  const { error } = await sb.from("settings").upsert({ ...rest, owner: S.user.id });
  if (error) toast(error.message);
}

// ---------- финансовая логика ----------
const accById = (id) => S.accounts.find((a) => a.id === id);
const live = () => S.accounts.filter((a) => !a.archived);
const fundAccIds = () => new Set(S.funds.map((f) => f.account_id).filter(Boolean));
// рахунки-фонди (напр. конверт з грошима від батьків) не входять у загальний баланс і бюджет
const bankAccs = () => { const fa = fundAccIds(); return live().filter((a) => a.bank !== "jar" && a.bank !== "cash" && !fa.has(a.id)); };
const cashAccs = () => live().filter((a) => a.bank === "cash");
const isCashTx = (tx) => accById(tx.account_id)?.bank === "cash";
function rate(cur) {
  if (!cur || cur === "UAH") return 1;
  const r = S.rates?.rates?.[cur];
  if (!r) return null;
  return r.nbu || r.cross || (r.buy && r.sell ? (r.buy + r.sell) / 2 : null);
}
const uah = (amount, cur) => { const r = rate(cur); return r == null ? 0 : Number(amount) * r; };
function balance(a) {
  if ((a.bank === "mono" || a.bank === "jar" || a.synced_at) && a.balance != null) return Number(a.balance);
  return Number(a.opening_balance || 0) + S.tx.filter((x) => x.account_id === a.id).reduce((s, x) => s + Number(x.amount), 0);
}
const inRange = (x, from, to) => { const d = new Date(x.occurred_at); return d >= from && d < to; };
const expUAH = (list) => -list.filter((x) => x.kind === "expense").reduce((s, x) => s + uah(x.amount, x.currency), 0);
const incUAH = (list) => list.filter((x) => x.kind === "income").reduce((s, x) => s + uah(x.amount, x.currency), 0);
const monthTx = (k = 0) => S.tx.filter((x) => inRange(x, startOfMonth(new Date(), k), startOfMonth(new Date(), k + 1)));

// Рахунки, куди я відкладаю: за замовчуванням банки Monobank і резерви (готівка); можна додати валютні картки, конверт тощо
const saveAccIds = () => new Set(Array.isArray(S.settings.save_accs) ? S.settings.save_accs : S.accounts.filter((a) => a.bank === "jar" || a.bank === "cash").map((a) => a.id));
const savedMoves = (k = 0) => { const ids = saveAccIds(); return monthTx(k).filter((x) => x.amount > 0 && ids.has(x.account_id) && x.kind !== "income" || x.amount > 0 && catKey(x.category) === "savings" && ids.has(x.account_id)); };
function savedThisMonth() {
  const jars = savedMoves().reduce((s, x) => s + uah(x.amount, x.currency), 0);
  const from = startOfMonth();
  const goals = S.moves.filter((x) => new Date(x.created_at) >= from).reduce((s, x) => s + Number(x.amount), 0);
  return Math.max(0, jars + goals);
}
const subMonthly = (s) => isRem(s) ? 0 : uah(s.amount, s.currency) * (s.period === "week" ? 4.33 : s.period === "year" ? 1 / 12 : 1);
function addPeriod(dateStr, period) {
  if (period === "day") { const x = new Date(dateStr + "T12:00"); x.setDate(x.getDate() + 1); return ymd(x); }
  if (period === "once") return dateStr;
  const d = new Date(dateStr + "T12:00");
  if (period === "week") d.setDate(d.getDate() + 7); else if (period === "year") d.setFullYear(d.getFullYear() + 1); else d.setMonth(d.getMonth() + 1);
  return ymd(d);
}
async function advanceSubs() { // прошедшие даты списаний переносим на следующий период
  const today = todayStr();
  // списання вже прийшло з банку (за 7 днів до дати або пізніше) — переносимо дату, щоб не врахувати двічі
  for (const s of S.subs.filter((x) => x.status === "active" && !isRem(x) && x.pattern && x.next_date && x.next_date >= today)) {
    const from = new Date(s.next_date + "T00:00"); from.setDate(from.getDate() - 7);
    const paid = S.tx.some((x) => x.kind === "expense" && new Date(x.occurred_at) >= from && (normName(x.description) === s.pattern || normName(x.description).includes(s.pattern)));
    if (paid) { s.next_date = addPeriod(s.next_date, s.period); await sb.from("subscriptions").update({ next_date: s.next_date }).eq("id", s.id); }
  }
  for (const s of S.subs.filter((x) => x.status === "active" && !isRem(x) && x.next_date && x.next_date < today)) {
    let d = s.next_date; while (d < today) d = addPeriod(d, s.period);
    s.next_date = d; await sb.from("subscriptions").update({ next_date: d }).eq("id", s.id);
  }
}
function upcomingSubs(untilStr) {
  const today = todayStr();
  return S.subs.filter((s) => s.status === "active" && s.next_date && s.next_date >= today && s.next_date <= untilStr)
    .sort((a, b) => a.next_date.localeCompare(b.next_date));
}

// Сколько можно тратить: бюджет − потрачено − будущие подписки месяца − ещё не отложенное по плану
function budgetCalc() {
  const now = new Date(), budget = Number(S.settings.budget || 0);
  const m = monthTx().filter((x) => !isCashTx(x));
  const today = todayStr();
  const spent = expUAH(m), spentToday = expUAH(m.filter((x) => localDay(x.occurred_at) === today));
  const monthEnd = ymd(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  const subsLeft = upcomingSubs(monthEnd).reduce((s, x) => s + uah(x.amount, x.currency), 0);
  const saveLeft = Math.max(0, Number(S.settings.savings_plan || 0) - savedThisMonth());
  const daysLeft = daysInMonth(now) - now.getDate() + 1;
  const availMonth = budget - spent - subsLeft - saveLeft;
  const dailyLimit = Math.max(0, (budget - (spent - spentToday) - subsLeft - saveLeft) / daysLeft);
  const wd = (now.getDay() + 6) % 7; // 0 = понедельник
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - wd);
  const spentWeek = expUAH(m.filter((x) => new Date(x.occurred_at) >= weekStart));
  const weekLimit = dailyLimit * Math.min(7 - wd, daysLeft) + (spentWeek - spentToday);
  return { budget, spent, spentToday, subsLeft, saveLeft, daysLeft, availMonth, dailyLimit, spentWeek, weekLimit };
}

// Рекомендации по накоплениям за последние 3 полных месяца
function savingsPlan() {
  const months = [-3, -2, -1].map((k) => monthTx(k).filter((x) => !isCashTx(x)));
  const withData = months.filter((m) => m.length);
  if (!withData.length) return null;
  const inc = withData.reduce((s, m) => s + incUAH(m), 0) / withData.length;
  const exp = withData.reduce((s, m) => s + expUAH(m), 0) / withData.length;
  const free = inc - exp;
  if (inc <= 0) return null;
  const base = free > 0 ? free : inc * 0.1;
  return { inc, exp, min: round50(Math.max(inc * 0.05, base * 0.3)), want: round50(base * 0.6), max: round50(base * 0.85) };
}

// Поиск подписок: одинаковый продавец, похожая сумма, интервал ~месяц или ~год
const SUB_SERVICES = /netflix|spotify|youtube|google\s*(one|play|storage)|apple\.com|icloud|itunes|apple music|chatgpt|openai|anthropic|claude|midjourney|notion|canva|adobe|figma|duolingo|megogo|sweet\.?tv|kyivstar\s*tv|київстар\s*тб|oll\.tv|takflix|deezer|tidal|boosty|patreon|twitch|discord|telegram premium|xbox|playstation|psn|nintendo|steam\s*sub|microsoft|office\s*365|dropbox|proton|nordvpn|expressvpn|surfshark|linkedin|tinder|bumble|strava|headspace|calm|readymag|grammarly|yandex\s*plus|vodafone|kyivstar|київстар|lifecell|лайфсел|водафон/i;
const DIGITAL_MCC = new Set([4899, 5815, 5816, 5817, 5818, 4814]);
const normName = (s) => String(s || "").toLowerCase().replace(/[0-9*#№.,:;()+\-_/\\]+/g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 3).join(" ");
function detectSubs() {
  const since = new Date(Date.now() - 400 * 864e5);
  const known = S.subs.map((s) => s.pattern).filter(Boolean);
  const NOT_SUBS = new Set(["groceries", "cafe", "transport", "health", "beauty", "clothes", "delivery", "gifts", "cash", "transfers"]);
  const groups = {};
  for (const x of S.tx) {
    if (x.kind !== "expense" || new Date(x.occurred_at) < since) continue;
    const k = normName(x.description); if (!k || k.length < 3) continue;
    (groups[k] ||= []).push(x);
  }
  const found = [];
  for (const [k, list] of Object.entries(groups)) {
    if (known.some((p) => p === k || k.includes(p) || p.includes(k))) continue;
    // відомі сервіси-підписки (або MCC цифрових сервісів) — достатньо одного списання
    const svc = SUB_SERVICES.test(k + " " + (list[0].description || "")) || DIGITAL_MCC.has(Number(list[0].mcc));
    if (list.length < 2 && !svc) continue;
    if (list.length === 1 || (svc && new Set(list.map((x) => localDay(x.occurred_at).slice(0, 7))).size === 1 && list.length <= 2)) {
      const last = list[0];
      if (Date.now() - new Date(last.occurred_at) > 45 * 864e5) continue; // давнє одноразове — не підписка
      found.push({ name: last.description, amount: Math.abs(last.amount), currency: last.currency, period: "month", pattern: k,
        next_date: addPeriod(localDay(last.occurred_at), "month"), account_id: last.account_id, category: "subscriptions" });
      continue;
    }
    if (NOT_SUBS.has(catKey(list[0].category)) && !/premium|plus|pro\b|підписк|подписк|subscription/i.test(k)) continue;
    // подписка списывается раз в период: если в каком-то месяце больше 1 списания — это обычные покупки
    const perMonth = {}; list.forEach((x) => { const m = localDay(x.occurred_at).slice(0, 7); perMonth[m] = (perMonth[m] || 0) + 1; });
    if (Object.values(perMonth).some((c) => c > 1)) continue;
    list.sort((a, b) => new Date(a.occurred_at) - new Date(b.occurred_at));
    const amts = list.map((x) => Math.abs(x.amount)), med = amts.slice().sort((a, b) => a - b)[Math.floor(amts.length / 2)];
    const similar = list.filter((x) => Math.abs(Math.abs(x.amount) - med) <= med * 0.1);
    if (similar.length < 2) continue;
    const gaps = similar.slice(1).map((x, i) => (new Date(x.occurred_at) - new Date(similar[i].occurred_at)) / 864e5);
    const monthly = gaps.filter((g) => g >= 25 && g <= 36).length, yearly = gaps.filter((g) => g >= 340 && g <= 390).length;
    const months = new Set(similar.map((x) => localDay(x.occurred_at).slice(0, 7))).size;
    let period = null;
    if (monthly >= 1 && months >= 2 && monthly >= gaps.length / 2) period = "month";
    else if (yearly >= 1) period = "year";
    if (!period) continue;
    const last = similar[similar.length - 1];
    found.push({ name: last.description, amount: Math.abs(last.amount), currency: last.currency, period, pattern: k,
      next_date: addPeriod(localDay(last.occurred_at), period), account_id: last.account_id, category: catKey(last.category) });
  }
  return found;
}

// Що рахувати в загальному балансі
function totalPickSheet() {
  const sel = Array.isArray(S.settings.total_accs) ? new Set(S.settings.total_accs) : new Set(bankAccs().map((a) => a.id));
  const groups = [[t("accounts"), live().filter((a) => a.bank !== "jar" && a.bank !== "cash")], [t("jars"), live().filter((a) => a.bank === "jar")], [t("reserves"), live().filter((a) => a.bank === "cash")]];
  openSheet(`<h2>${t("total_pick")}</h2><p class="mut" style="margin:0 0 6px;font-size:13.5px">${t("total_pick_hint")}</p>
    ${groups.filter(([, l]) => l.length).map(([g, l]) => `<label class="l">${esc(g)}</label>${l.map((a) => `<label class="check" style="margin:4px 0"><input type="checkbox" class="tp" value="${esc(a.id)}" ${sel.has(a.id) ? "checked" : ""}> ${esc(a.name)} <span class="mut" style="margin-left:auto">${fmt0(balance(a), a.currency)}</span></label>`).join("")}`).join("")}
    <div class="row" style="margin-top:16px"><button class="btn pri" style="flex:1" id="tpS">${t("save")}</button><button class="btn soft" id="tpAll">${t("total_all")}</button></div>`, () => {
    $("tpS").onclick = async () => { await saveSettings({ total_accs: [...document.querySelectorAll(".tp:checked")].map((i) => i.value) }); closeSheet(); toast(t("saved")); render(); };
    $("tpAll").onclick = async () => { await saveSettings({ total_accs: null }); closeSheet(); toast(t("saved")); render(); };
  });
}

// ---------- аналіз Monobank: історія за 3 місяці (ліміт банку — 1 запит на хвилину) ----------
async function monoScan(start = false) {
  let st = store.get("monoScan", null);
  if (start) {
    const cards = S.accounts.filter((a) => a.bank === "mono" && a.external_id && !a.archived);
    const jobs = []; for (const back of [0, 1, 2]) for (const c of cards) jobs.push({ acc: c.external_id, back, name: c.name });
    st = { jobs, i: 0, next: 0 }; store.set("monoScan", st);
  }
  if (!st || st.i >= st.jobs.length || UI.scanning) return;
  UI.scanning = true;
  const show = (extra = "") => { openSheet(`<h2>${t("scan_mono")}</h2><p class="mut">${t("scan_mono_hint")}</p>
    <div class="bar" style="margin:14px 0"><i id="scanBar" style="width:${(st.i / st.jobs.length) * 100}%"></i></div><p id="scanP" class="num">${st.i} / ${st.jobs.length} ${extra}</p>`); };
  show(); start = false;
  try {
    while (st.i < st.jobs.length) {
      const wait = st.next - Date.now();
      for (let s = Math.ceil(wait / 1000); s > 0; s--) { if ($("scanP")) $("scanP").textContent = `${st.i} / ${st.jobs.length} · ${t("scan_wait_s", { s })}`; await new Promise((r) => setTimeout(r, 1000)); if (document.hidden) { UI.scanning = false; return; } }
      const j = st.jobs[st.i];
      if ($("scanP")) $("scanP").textContent = `${st.i + 1} / ${st.jobs.length} · ${j.name}`;
      const { error } = await sb.functions.invoke("mono-setup", { body: { action: "history", account: j.acc, back: j.back } });
      if (error && !/429|Too many/i.test(await fnError(error))) toast(await fnError(error));
      if (!error) st.i++;
      st.next = Date.now() + 61_000; store.set("monoScan", st);
      if ($("scanBar")) $("scanBar").style.width = `${(st.i / st.jobs.length) * 100}%`;
    }
    store.set("monoScan", null); UI.scanning = false;
    await load(); closeSheet(); Object.assign(UI, { view: "subs", subsTab: "found" }); render(); toast(t("scan_done", { n: detectSubs().length }));
  } catch (e) { UI.scanning = false; toast(String(e.message || e)); }
}

// ---------- ліміти на категорії ----------
const catLimits = () => S.settings.cat_limits || {};
function limitStatus(k = 0) {
  const lim = catLimits(), spent = {};
  monthTx(k).filter((x) => x.kind === "expense").forEach((x) => { const c = catTop(x.category); spent[c] = (spent[c] || 0) - uah(x.amount, x.currency); });
  return Object.entries(lim).filter(([, v]) => Number(v) > 0)
    .map(([c, v]) => ({ c, limit: Number(v), spent: spent[c] || 0, p: (spent[c] || 0) / Number(v) }))
    .sort((x, y) => y.p - x.p);
}
const limColor = (p) => (p > 1 ? "over" : p >= 0.8 ? "near" : "");
function limitRow(l) {
  const left = l.limit - l.spent;
  return `<div class="op lim" data-act="limits" role="button">${cic(l.c)}<div class="t"><b>${esc(catName(l.c))}</b>
    <span class="${limColor(l.p)}">${left >= 0 ? t("limit_left", { a: fmt0(left) }) : t("limit_over", { a: fmt0(-left) })}</span>
    <div class="bar ${limColor(l.p)}" style="height:6px;margin-top:6px"><i style="width:${Math.min(100, l.p * 100)}%"></i></div></div>
    <div class="s num" style="font-size:14px">${fmt0(l.spent)} <span class="mut">/ ${fmt0(l.limit)}</span></div></div>`;
}
function limitsSheet() {
  const lim = catLimits();
  // підказка: середня сума за 3 повні попередні місяці, округлена до 100
  const avg = {};
  [-1, -2, -3].forEach((k) => monthTx(k).filter((x) => x.kind === "expense").forEach((x) => { const c = catTop(x.category); avg[c] = (avg[c] || 0) - uah(x.amount, x.currency) / 3; }));
  const keys = keysFor("expense").sort((x, y) => (Number(lim[y]) > 0) - (Number(lim[x]) > 0) || (avg[y] || 0) - (avg[x] || 0));
  openSheet(`<h2>${t("limits")}</h2><p class="mut" style="margin:0 0 10px;font-size:13.5px">${t("limits_hint")}</p>
    ${keys.map((c) => `<div class="op" style="padding:6px 0">${cic(c)}<div class="t"><b>${esc(catName(c))}</b>${avg[c] ? `<span>${t("avg3")} ${fmt0(avg[c])}</span>` : ""}</div>
      <input class="limin num" data-c="${esc(c)}" inputmode="decimal" placeholder="${avg[c] ? Math.ceil(avg[c] / 100) * 100 : "—"}" value="${Number(lim[c]) > 0 ? lim[c] : ""}" style="width:110px;text-align:right"></div>`).join("")}
    <button class="btn pri w" style="margin-top:16px" id="limGo">${t("save")}</button>`, () => {
    $("limGo").onclick = async () => {
      const out = {};
      document.querySelectorAll(".limin").forEach((i) => { const v = num(i.value); if (v > 0) out[i.dataset.c] = v; });
      await saveSettings({ cat_limits: out }); closeSheet(); toast(t("saved")); render();
    };
  });
}

function notifications() {
  const out = [];
  const today = todayStr();
  for (const r of S.subs.filter((s) => isRem(s) && s.status === "active" && s.next_date)) {
    const from = new Date(r.next_date + "T12:00"); from.setDate(from.getDate() - Number(r.remind_days ?? 1));
    if (ymd(from) <= today) out.push([r.next_date < today ? "❗" : "⏰", t("n_rem", { n: r.name, d: fdate(r.next_date + "T12:00", { day: "numeric", month: "long" }) })]);
  }
  for (const l of limitStatus()) {
    if (l.p > 1) out.push(["⛔", t("n_limit_over", { c: catName(l.c), a: fmt0(l.spent - l.limit) })]);
    else if (l.p >= 0.9) out.push(["🟠", t("n_limit_near", { c: catName(l.c), p: Math.round(l.p * 100) })]);
  }
  const soon = ymd(new Date(Date.now() + 3 * 864e5));
  for (const s of upcomingSubs(soon)) out.push(["🔔", t("n_sub_soon", { n: s.name, d: fdate(s.next_date + "T12:00"), a: fmt(s.amount, s.currency) })]);
  const f = detectSubs().length; if (f) out.push(["✨", t("n_found", { n: f })]);
  const b = budgetCalc(); if (b.budget > 0 && b.spent > b.budget) out.push(["⚠️", t("n_budget", { a: fmt0(b.spent - b.budget) })]);
  const mono = S.accounts.filter((a) => a.bank === "mono");
  if (mono.length && mono.every((a) => !a.synced_at || Date.now() - new Date(a.synced_at) > 3 * 864e5)) out.push(["🔄", t("n_sync")]);
  return out;
}

// ---------- отрисовка ----------
function render() {
  const nav = [["home", "home", "nav_home"], ["analytics", "chart", "nav_an"], ["money", "wallet", "nav_money"], ["subs", "cal", "nav_subs"], ["more", "grid", "nav_more"]];
  $("nav").innerHTML = nav.map(([v, i, k]) => `<button data-nav="${v}" class="${UI.view === v ? "on" : ""}">${ic(i, 23)}<span>${t(k)}</span></button>`).join("");
  $("view").innerHTML = { home: homeView, analytics: anView, money: moneyView, subs: subsView, more: moreView }[UI.view]();
  requestAnimationFrame(shapeAvail);
  if (UI.page && UI.page.type !== "new") renderPage();
}

function opRow(x, showAcc = true) {
  const a = accById(x.account_id), c = catKey(x.category);
  const name = x.description || catName(c);
  const when = localDay(x.occurred_at) === todayStr() ? t("today") + ", " + ftime(x.occurred_at) : fdate(x.occurred_at, { day: "numeric", month: "short" }) + ", " + ftime(x.occurred_at);
  return `<div class="op ${esc(x.kind)}" data-tx="${esc(x.id)}" role="button" tabindex="0">${logo(name, c)}
    <div class="t"><b>${esc(name)}</b><span>${esc(catName(c))} · ${esc(when)}${showAcc && a ? " · " + esc(a.name) : ""}</span></div>
    <div class="s num ${x.amount > 0 && x.kind !== "transfer" ? "plus" : ""}">${x.amount > 0 ? "+" : "−"}${fmt(Math.abs(x.amount), x.currency)}</div></div>`;
}

function homeView() {
  const h = new Date().getHours();
  const greet = t(h < 11 ? "morning" : h < 18 ? "day" : "evening");
  const b = budgetCalc();
  const m = monthTx().filter((x) => !isCashTx(x));
  const notif = notifications().length;
  let card;
  if (!b.budget) {
    card = `<div class="lbl">${svgI(P.spark, 18)} ${t("avail_today")}</div><p style="margin:8px 0 12px;font-weight:500">${t("no_budget")}</p>
      <button class="btn soft sm" data-act="edit-budget">${t("set_budget")}</button>`;
  } else {
    const r = UI.homeRange;
    const [lbl, avail, spent, limit] = r === "today" ? ["avail_today", b.dailyLimit - b.spentToday, b.spentToday, b.dailyLimit]
      : r === "week" ? ["avail_week", b.weekLimit - b.spentWeek, b.spentWeek, b.weekLimit]
      : ["avail_month", b.budget - b.spent, b.spent, b.budget];
    const used = limit > 0 ? spent / limit : 1;
    card = `<button class="info" data-act="avail-info" aria-label="info">i</button>
      <div class="lbl"><span style="color:#f9c3d4">${svgI(P.spark, 20)}</span> ${t(lbl)}</div>
      <div class="big num" style="${avail < 0 ? "color:#ffd1da" : ""}">${fmt(avail)}</div>
      <div class="bar ${used > 1 ? "over" : ""}"><i style="width:${Math.min(100, used * 100)}%"></i></div>
      <div style="margin-top:9px;font-size:14px;color:var(--wt)">${t("spent_of", { a: fmt0(spent), b: fmt0(limit) })}</div>`;
  }
  const plan = savingsPlan();
  const last = S.tx.slice(0, 5);
  const ups = upcomingSubs(ymd(new Date(Date.now() + 31 * 864e5))).slice(0, 3);
  return `
  <header class="top appear"><div><div class="hello">${esc(greet)}, ${esc(vocative(S.settings.display_name || ""))} 👋</div>
    <div class="date">${esc(new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase()))}</div></div>
    <div class="row" style="gap:8px"><button class="iconbtn gc" data-act="search" aria-label="${t("search")}">${ic("search")}</button>
    <button class="iconbtn gc" data-act="notifs" aria-label="${t("notifs")}">${ic("bell")}${notif ? '<i class="dot"></i>' : ""}</button></div></header>
  <div class="seg gc inline">${["today", "week", "month"].map((r) => `<button data-range="${r}" class="${UI.homeRange === r ? "on" : ""}">${t(r)}</button>`).join("")}</div>
  <div class="avail-wrap appear">${BUNNY}<section class="gc avail" id="avail"><div class="outline"></div>${card}</section></div>
  <div class="two appear">
    <div class="g stat tint-g"><div class="ic">${ic("up", 20)}</div><div><small>${t("income_m")}</small><b class="num">${fmt0(incUAH(m))}</b></div></div>
    <div class="g stat tint-p"><div class="ic">${ic("down", 20)}</div><div><small>${t("expense_m")}</small><b class="num">${fmt0(expUAH(m))}</b></div></div>
  </div>
  <div class="quick">${[["add", "plus", "q_add"], ["voice", "mic", "q_voice"], ["scan", "scan", "q_scan"], ["conv", "swap", "q_conv"]]
    .map(([a, i, k]) => `<button data-act="${a}"><span class="qi gc">${ic(i, 26)}</span>${t(k)}</button>`).join("")}</div>
  ${(() => { const ls = limitStatus(); return ls.length ? `<section class="g card appear"><div class="list-h"><h2>${t("limits_short")}</h2><button class="link" data-act="limits">${t("edit")} ${ic("chev", 16)}</button></div>${ls.slice(0, 4).map(limitRow).join("")}</section>` : ""; })()}
  <button class="g afford" data-act="afford">${svgI(P.spark, 18)} ${t("can_afford")}</button>
  <section class="g card appear"><div class="list-h"><h2>${t("last_ops")}</h2><button class="link" data-act="all-ops">${t("all")} ${ic("chev", 16)}</button></div>
    ${last.length ? last.map((x) => opRow(x, false)).join("") : `<div class="empty">${t("nothing_yet")}</div>`}</section>
  <section class="g card appear"><div class="list-h"><h2>${t("upcoming")}</h2><button class="link" data-nav="subs">${t("all")} ${ic("chev", 16)}</button></div>
    ${ups.length ? ups.map(subRow).join("") : `<div class="empty">${t("nothing_yet")}</div>`}</section>`;
}

// Карточка «доступно»: правый верхний край плавно поднимается — на этой ступеньке сидит зайчик
function shapeAvail() {
  const el = $("avail"); if (!el) return;
  const W = el.offsetWidth, H = el.offsetHeight, b = 16, R = 26, x1 = W * 0.5, x2 = W * 0.7;
  const d = `M0 ${b + R} Q0 ${b} ${R} ${b} L${x1} ${b} C${x1 + (x2 - x1) * 0.55} ${b} ${x1 + (x2 - x1) * 0.45} 0 ${x2} 0 L${W - R} 0 Q${W} 0 ${W} ${R} L${W} ${H - R} Q${W} ${H} ${W - R} ${H} L${R} ${H} Q0 ${H} 0 ${H - R} Z`;
  el.style.clipPath = `path('${d}')`; el.style.webkitClipPath = `path('${d}')`;
  el.querySelector(".outline").innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="ol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></linearGradient></defs><path d="${d}" fill="none" stroke="url(#ol)" stroke-width="3"/></svg>`;
}
window.addEventListener("resize", () => shapeAvail());

function subRow(s) {
  if (isRem(s)) return remRow(s);
  return `<div class="op" data-sub="${esc(s.id)}" role="button">${logo(s.name, s.category)}
    <div class="t"><b>${esc(s.name)}</b><span>${s.next_date ? esc(t("next_charge", { d: fdate(s.next_date + "T12:00", { day: "numeric", month: "short" }) })) : ""}</span></div>
    <div class="s num">${fmt(s.amount, s.currency, Number(s.amount) % 1 ? 2 : 0)}</div></div>`;
}

// --- аналитика ---
function anPeriod() {
  const k = { m1: 1, m3: 3, m6: 6, y: 12 }[UI.anRange];
  if (UI.anRange === "m1") { const o = UI.anOff; return [startOfMonth(new Date(), o), startOfMonth(new Date(), o + 1), startOfMonth(new Date(), o - 1), startOfMonth(new Date(), o)]; }
  return [startOfMonth(new Date(), -(k - 1)), startOfMonth(new Date(), 1), startOfMonth(new Date(), -(2 * k - 1)), startOfMonth(new Date(), -(k - 1))];
}
const PAL = ["#c96f8c", "#e7a3b8", "#b9a3d6", "#8fb7c9", "#e8c28f", "#9cc7a6", "#d9b8c4", "#a7a0a3"];
function anView() {
  const [from, to, pFrom, pTo] = anPeriod();
  const list = S.tx.filter((x) => inRange(x, from, to));
  const prev = S.tx.filter((x) => inRange(x, pFrom, pTo));
  const exp = expUAH(list), inc = incUAH(list), pexp = expUAH(prev), ex = list.filter((x) => x.kind === "expense");
  const byCat = (l) => { const o = {}; l.filter((x) => x.kind === "expense").forEach((x) => { const c = catTop(x.category); o[c] = (o[c] || 0) - uah(x.amount, x.currency); }); return o; };
  const cur = byCat(list), pr = byCat(prev);
  const cats = Object.entries(cur).sort((a, b) => b[1] - a[1]);
  let acc = 0; const R = 46, C = 2 * Math.PI * R;
  const arcs = cats.slice(0, 8).map(([c, v], i) => { const len = exp ? (v / exp) * C : 0; const s = `<circle r="${R}" cx="64" cy="64" fill="none" stroke="${PAL[i]}" stroke-width="20" stroke-dasharray="${Math.max(0, len - 1.5)} ${C - len + 1.5}" stroke-dashoffset="${-acc}" transform="rotate(-90 64 64)"/>`; acc += len; return s; }).join("");
  const merch = {}; ex.forEach((x) => { const k = normName(x.description) || "—"; (merch[k] ||= { n: x.description, s: 0, c: 0, cat: x.category }); merch[k].s -= uah(x.amount, x.currency); merch[k].c++; });
  const top = Object.values(merch).sort((a, b) => b.s - a.s).slice(0, 6);
  const months = [-5, -4, -3, -2, -1, 0].map((k) => ({ k, d: startOfMonth(new Date(), k + (UI.anRange === "m1" ? UI.anOff : 0)), v: expUAH(monthTx(k + (UI.anRange === "m1" ? UI.anOff : 0))) }));
  const mx = Math.max(1, ...months.map((m) => m.v));
  // Інсайти: смайлик + коротка жива фраза
  const ins = [];
  for (const [c, v] of cats.slice(0, 4)) { const p = pr[c] || 0; if (p > 200 && Math.abs(v - p) / p >= 0.15) ins.push([v > p ? "📈" : "🎉", `${catEmoji(c)} ` + t(v > p ? "cat_up" : "cat_down", { c: catName(c), p: Math.round(Math.abs(v - p) / p * 100) })]); }
  if (cats[0] && exp && cats[0][1] / exp >= 0.25) ins.push(["🍰", t("share_i", { c: `${catEmoji(cats[0][0])} ${catName(cats[0][0])}`, p: Math.round(cats[0][1] / exp * 100) })]);
  if (top[0]) ins.push(["👑", t("top_merch_i", { m: top[0].n, a: fmt0(top[0].s) })]);
  const small = ex.filter((x) => Math.abs(uah(x.amount, x.currency)) < 100);
  if (small.length >= 5) ins.push(["☕", t("small_buys", { n: small.length, a: fmt0(-small.reduce((s, x) => s + uah(x.amount, x.currency), 0)) })]);
  const maxBuy = ex.slice().sort((a, b) => uah(a.amount, a.currency) - uah(b.amount, b.currency))[0];
  if (maxBuy) ins.push(["💸", t("max_buy", { m: maxBuy.description || catName(maxBuy.category), a: fmt(Math.abs(maxBuy.amount), maxBuy.currency) })]);
  const days = {}; ex.forEach((x) => { const d = localDay(x.occurred_at); days[d] = (days[d] || 0) - uah(x.amount, x.currency); });
  const maxDay = Object.entries(days).sort((a, b) => b[1] - a[1])[0];
  if (maxDay) ins.push(["🛍️", t("max_day", { d: fdate(maxDay[0] + "T12:00"), a: fmt0(maxDay[1]) })]);
  { // вихідні проти буднів (середнє за день)
    const we = [0, 0], wd = [0, 0];
    Object.entries(days).forEach(([d, v]) => { const g = [0, 6].includes(new Date(d + "T12:00").getDay()) ? we : wd; g[0] += v; g[1]++; });
    if (we[1] >= 2 && wd[1] >= 3) { const p = Math.round(((we[0] / we[1]) / (wd[0] / wd[1]) - 1) * 100); if (p >= 20) ins.push(["🥳", t("weekend_i", { p })]); }
    if (UI.anRange === "m1" && UI.anOff === 0) { const n = new Date().getDate() - Object.keys(days).length; if (n >= 3) ins.push(["🌿", t("no_spend_i", { n })]); }
  }
  const delta = pexp ? Math.round((exp - pexp) / pexp * 100) : null;
  const deltaTxt = delta == null ? "" : ` · ${getLang() === "uk" ? (delta <= 0 ? "на " + Math.abs(delta) + " % менше" : "на " + delta + " % більше") : (delta <= 0 ? "на " + Math.abs(delta) + " % меньше" : "на " + delta + " % больше")}`;
  const mName = from.toLocaleDateString(locale(), { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase());
  return `
  <header class="top"><h1>${t("an_title")}</h1><button class="iconbtn gc" data-act="search" aria-label="${t("search")}">${ic("search")}</button></header>
  <div class="seg gc">${[["m1", "month"], ["m3", "m3"], ["m6", "m6"], ["y", "year"]].map(([r, k]) => `<button data-anr="${r}" class="${UI.anRange === r ? "on" : ""}">${t(k)}</button>`).join("")}</div>
  ${UI.anRange === "m1" ? `<div class="monthnav"><button class="gc" data-anoff="-1" aria-label="prev">${ic("back", 18)}</button><span>${esc(mName)}</span><button class="gc" data-anoff="1" aria-label="next" ${UI.anOff >= 0 ? "disabled style='opacity:.4'" : ""}>${ic("chev", 18)}</button></div>` : ""}
  <section class="gc an-top appear" style="margin-bottom:12px"><div>
      <div class="row" style="gap:7px;color:var(--wt)"><span style="color:#f9c3d4">${svgI(P.spark, 18)}</span>${t("spent")}</div>
      <div class="big num">${fmt0(exp)}</div><div style="font-size:13.5px;color:var(--wt)">${ex.length} ${t("ops_count").toLowerCase()}${esc(deltaTxt)}</div></div>
    <svg viewBox="0 0 128 128" width="128" height="128" aria-hidden="true"><circle r="${R}" cx="64" cy="64" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="20"/>${arcs}
      <circle r="30" cx="64" cy="64" fill="rgba(255,255,255,.35)"/><g transform="translate(52 52)" stroke="#fff" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${CI.groceries}</g></svg></section>
  <section class="g card appear">
    ${cats.length ? cats.map(([c, v], i) => `<div class="cbar" data-cat="${esc(c)}">${cic(c)}<div class="t"><b>${esc(catName(c))}${UI.anRange === "m1" && Number(catLimits()[c]) > 0 ? ` <small class="${limColor(v / catLimits()[c])}" style="font-weight:500">· ${t("of_limit", { a: fmt0(catLimits()[c]) })}</small>` : ""}</b><div class="m"><i style="width:${(v / cats[0][1]) * 100}%;background:${PAL[i] || PAL[7]}"></i></div>${subLine(c, list)}</div>
      <span class="p">${Math.round(v / exp * 100)} %</span><span class="s num">${fmt0(v)}</span></div>`).join("") : `<div class="empty">${t("empty_ops")}</div>`}</section>
  <section class="g card appear"><h2 style="margin-bottom:6px">${t("months_cmp")}</h2><div class="bars">${months.map((m) => `<div class="${m.k === 0 ? "cur" : ""}"><span class="num">${m.v >= 1000 ? Math.round(m.v / 100) / 10 + "k" : Math.round(m.v)}</span><i style="height:${Math.max(4, (m.v / mx) * 100)}px"></i>${esc(m.d.toLocaleDateString(locale(), { month: "short" }).replace(".", ""))}</div>`).join("")}</div></section>
  <section class="g card appear"><h2 style="margin-bottom:6px">${t("top_merch")}</h2>
    ${top.map((m) => `<div class="op" data-q="${esc(m.n)}">${logo(m.n, m.cat)}<div class="t"><b>${esc(m.n)}</b><span>${m.c} · ${exp ? Math.round(m.s / exp * 100) : 0} %</span></div><div class="s num">${fmt0(m.s)}</div><span class="chev">${ic("chev", 16)}</span></div>`).join("") || `<div class="empty">${t("empty_ops")}</div>`}</section>
  <section class="g card appear"><h2 style="margin-bottom:6px">${t("insights")}</h2>
    ${ins.length ? ins.map(([e, s]) => `<div class="ins"><span class="e">${e}</span><span>${esc(s)}</span></div>`).join("") : `<div class="empty">${t("no_data")}</div>`}</section>`;
}

// --- деньги ---
function syncedLabel(a) {
  if (!a.synced_at) return a.bank === "mono" ? t("never") : "";
  return t("synced", { t: fdate(a.synced_at, { day: "numeric", month: "short" }) + " " + ftime(a.synced_at) });
}
function moneyView() {
  const tabs = `<div class="seg gc">${[["accounts", "accounts"], ["reserves", "reserves"], ["ops", "operations"]].map(([v, k]) => `<button data-mtab="${v}" class="${UI.moneyTab === v ? "on" : ""}">${t(k)}</button>`).join("")}</div>`;
  return `<header class="top"><h1>${t("money")}</h1><div class="row" style="gap:8px"><button class="iconbtn gc" data-act="search" aria-label="${t("search")}">${ic("search")}</button><button class="iconbtn gc" data-act="add" aria-label="${t("q_add")}">${ic("plus")}</button></div></header>${tabs}` +
    (UI.moneyTab === "accounts" ? accountsTab() : UI.moneyTab === "reserves" ? reservesTab() : opsTab());
}
const BANKLOGO = { mono: '<div class="logo" style="background:#111;color:#fff;font-size:11px;font-weight:700">mono</div>', privat: '<div class="logo" style="background:#e9f5e1;color:#4a9a2a;font-weight:800;font-size:13px">P24</div>' };
function accountsTab() {
  const banks = bankAccs(), cash = cashAccs();
  // Гривня окремо від валют: складати валюти за сьогоднішнім курсом — означає показати суму, якої немає
  const sum = (l) => l.filter((a) => a.currency === "UAH").reduce((s, a) => s + balance(a), 0);
  const fx = (l) => { const o = {}; l.filter((a) => a.currency !== "UAH").forEach((a) => (o[a.currency] = (o[a.currency] || 0) + balance(a))); return Object.entries(o).map(([c, v]) => fmt0(v, c)).join(" · "); };
  // у загальний баланс — вибрані рахунки (за замовчуванням усі картки банків; резерви й фонди — ні)
  const sel = S.settings.total_accs;
  const totList = Array.isArray(sel) ? live().filter((a) => sel.includes(a.id)) : banks;
  const total = sum(totList), totFx = fx(totList);
  const hide = (v) => (UI.hideTotal ? "•••" : v);
  const mono = banks.filter((a) => a.bank === "mono"), priv = banks.filter((a) => a.bank === "privat"), oth = banks.filter((a) => a.bank === "other");
  const sumRow = (lg, name, l, tab) => `<div class="op" ${tab}>${lg}<div class="t"><b>${name}</b>${fx(l) ? `<span class="num">${hide(fx(l))}</span>` : ""}</div><div class="s num">${hide(fmt0(sum(l)))}</div><span class="chev">${ic("chev", 16)}</span></div>`;
  const cards = (l, lg) => l.map((a) => `<div class="op" data-acc="${esc(a.id)}" role="button">${lg}<div class="t"><b>${esc(a.name)}</b><span>${esc(a.currency)}${syncedLabel(a) ? " · " + esc(syncedLabel(a)) : ""}</span></div><div class="s num">${hide(fmt(balance(a), a.currency))}</div></div>`).join("");
  const jars = live().filter((a) => a.bank === "jar");
  return `<section class="gc card appear"><div class="between"><span style="color:var(--wt)">${t("total")}</span><div class="row" style="gap:4px"><button class="iconbtn" data-act="total-pick" style="width:36px;height:36px;color:#fff" aria-label="choose">${ic("pencil", 18)}</button><button class="iconbtn" data-act="hide" style="width:36px;height:36px;color:#fff" aria-label="eye">${ic("eye", 20)}</button></div></div>
    ${Array.isArray(S.settings.total_accs) ? `<div style="font-size:12.5px;color:var(--wt2)">${esc(t("total_sel", { n: S.settings.total_accs.filter((id) => accById(id)).length }))}</div>` : ""}
    <div class="num" style="font-size:36px;font-weight:600;letter-spacing:-.03em">${hide(fmt0(total))}</div>
    ${totFx ? `<div class="fxline" data-act="fx-info" role="button"><span>${t("fx_sep")} ⓘ</span><b class="num">${hide(totFx)}</b></div>` : ""}</section>
    ${planCard()}
    <section class="g card appear">
      ${mono.length ? sumRow(BANKLOGO.mono, "Monobank", mono, 'data-mtab="accounts"') : ""}
      ${priv.length ? sumRow(BANKLOGO.privat, "PrivatBank", priv, 'data-mtab="accounts"') : ""}
      ${sumRow(cic("cash"), t("cash_total"), cash, 'data-mtab="reserves"')}</section>
    <section class="g card appear"><h2 style="margin-bottom:4px">${t("accounts")}</h2>${cards(mono, BANKLOGO.mono)}${cards(priv, BANKLOGO.privat)}${cards(oth, cic("card"))}</section>
    ${jars.length ? `<section class="g card appear"><h2 style="margin-bottom:4px">${t("jars")}</h2>${jars.map((j) => goalRow(j.name, balance(j), Number(j.goal || 0), j.currency, cic("savings"))).join("")}</section>` : ""}
    ${debtsCard()}`;
}

// ---------- свої категорії ----------
function catsSheet() {
  const block = (kind) => keysFor(kind).filter((k) => isCustom(k) || subsOf(k).length).map((k) =>
    `<div class="op" ${isCustom(k) ? `data-act="edit-cat" data-id="${esc(k)}"` : ""} role="button">${cic(k)}<div class="t"><b>${esc(catName(k))}</b>
      ${subsOf(k).length ? `<span>${subsOf(k).map((s) => `${esc(s.emoji || "")} ${esc(s.name)}`).join(" · ")}</span>` : ""}</div>${isCustom(k) ? `<span class="chev">${ic("chev", 16)}</span>` : ""}</div>
     ${subsOf(k).map((s) => `<div class="op" data-act="edit-cat" data-id="${esc(s.key)}" role="button" style="padding-left:26px">${cic(s.key)}<div class="t"><b>${esc(s.name)}</b><span>↳ ${esc(catName(k))}</span></div><span class="chev">${ic("chev", 16)}</span></div>`).join("")}`).join("");
  const exp = block("expense"), inc = block("income");
  openSheet(`<h2>${t("cats_my")}</h2><p class="mut" style="margin:0 0 10px;font-size:13.5px">${t("cat_hint")}</p>
    ${exp ? `<h2 style="font-size:16px;margin-top:6px">${t("expense")}</h2>${exp}` : ""}
    ${inc ? `<h2 style="font-size:16px;margin-top:10px">${t("income1")}</h2>${inc}` : ""}
    ${!exp && !inc ? `<div class="empty">${t("nothing_yet")}</div>` : ""}
    <button class="btn pri w" style="margin-top:16px" data-act="new-cat">${ic("plus", 18)} ${t("cat_new")}</button>`);
}
const EMOJIS = ["🛍️", "🍫", "☕", "🎮", "📱", "🧴", "💅", "🏋️", "🎨", "📚", "🚕", "🍕", "🎁", "🐱", "💊", "🏠", "✈️", "🎵", "💼", "🧾"];
function catEditSheet(key) {
  const c = key ? S.cats.find((x) => x.key === key) : { name: "", emoji: "🏷️", kind: "expense", parent: UI.newCatParent || null };
  const st = { kind: c.kind };
  const parents = (kind) => opt("", c.parent || "", t("cat_top")) + keysFor(kind).filter((k) => k !== key && !catParent(k)).map((k) => opt(k, c.parent || "", catEmoji(k) + " " + catName(k))).join("");
  openSheet(`<h2>${key ? t("cat_edit") : t("cat_new")}</h2>
    <div class="seg g" id="cK">${[["expense", "expense"], ["income", "income1"]].map(([v, l]) => `<button type="button" data-v="${v}" class="${v === st.kind ? "on" : ""}">${t(l)}</button>`).join("")}</div>
    <div class="grid2" style="grid-template-columns:76px minmax(0,1fr)"><div><label class="l" for="cE">${t("cat_emoji")}</label><input id="cE" value="${esc(c.emoji || "")}" maxlength="4" style="text-align:center;font-size:22px"></div>
      <div><label class="l" for="cN">${t("cat_name")}</label><input id="cN" value="${esc(c.name)}" placeholder="Кава"></div></div>
    <div class="chips" id="cEs">${EMOJIS.map((e) => `<button type="button" data-e="${e}">${e}</button>`).join("")}</div>
    <label class="l" for="cP">${t("cat_parent")}</label><select id="cP">${parents(st.kind)}</select>
    <div class="row" style="margin-top:16px"><button class="btn pri" style="flex:1" id="cGo">${t("save")}</button>${key ? `<button class="btn soft" id="cDel" style="color:var(--red)">${t("delete")}</button>` : ""}</div>
    ${key ? `<p class="mut" style="font-size:12.5px;margin-top:8px">${t("cat_del_hint")}</p>` : ""}`, () => {
    $("cK").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.kind = b.dataset.v; [...$("cK").children].forEach((y) => y.classList.toggle("on", y === b)); c.parent = null; $("cP").innerHTML = parents(st.kind); };
    $("cEs").onclick = (e) => { const b = e.target.closest("button"); if (b) $("cE").value = b.dataset.e; };
    $("cGo").onclick = async () => {
      const name = $("cN").value.trim(); if (!name) return $("cN").focus();
      const row = { name, emoji: $("cE").value.trim() || "🏷️", kind: st.kind, parent: $("cP").value || null };
      const q = key ? sb.from("categories").update(row).eq("key", key)
        : sb.from("categories").insert({ ...row, owner: S.user.id, key: "c_" + Math.random().toString(36).slice(2, 8) });
      const { error } = await q; if (error) return toast(error.message);
      UI.newCatParent = null; closeSheet(); toast(t("saved")); await load(); catsSheet();
    };
    if (key) confirmBtn($("cDel"), async () => {
      const to = c.parent || (c.kind === "income" ? "other_in" : "other");
      await sb.from("transactions").update({ category: to }).eq("category", key);
      await sb.from("category_rules").update({ category: to }).eq("category", key);
      await sb.from("categories").update({ parent: c.parent || null }).eq("parent", key);
      await sb.from("categories").delete().eq("key", key);
      closeSheet(); toast(t("deleted")); await load(); catsSheet();
    });
  });
}

// ---------- нагадування ----------
const isRem = (s) => s.kind === "reminder";
function icsFor(s) {
  const d = (s.next_date || todayStr()).replace(/-/g, ""), nd = addPeriod(s.next_date || todayStr(), "day").replace(/-/g, "");
  const rr = { week: "WEEKLY", month: "MONTHLY", year: "YEARLY" }[s.period];
  const days = Number(s.remind_days ?? 1), trig = days ? `-PT${days * 24 - 9}H` : "PT9H"; // о 9:00
  const txt = (v) => String(v).replace(/[,;\\]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const title = txt(s.name + (Number(s.amount) > 0 ? ` — ${fmt(s.amount, s.currency, 0)}` : ""));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MONEO//UA", "BEGIN:VEVENT", `UID:${s.id || Date.now()}@moneo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${nd}`, `SUMMARY:${title}`, ...(rr ? [`RRULE:FREQ=${rr}`] : []), ...(s.note ? [`DESCRIPTION:${txt(s.note)}`] : []),
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, `TRIGGER:${trig}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
function addToCalendar(s) {
  const url = "data:text/calendar;charset=utf-8," + encodeURIComponent(icsFor(s));
  const aEl = document.createElement("a"); aEl.href = url; aEl.download = (s.name || "moneo").replace(/[^\p{L}\d ]/gu, "") + ".ics"; document.body.appendChild(aEl); aEl.click(); aEl.remove();
}
function remRow(s) {
  const amt = Number(s.amount) > 0 ? fmt(s.amount, s.currency, Number(s.amount) % 1 ? 2 : 0) : "";
  return `<div class="op" data-sub="${esc(s.id)}" role="button"><div class="cic">⏰</div>
    <div class="t"><b>${esc(s.name)}</b><span>${s.next_date ? esc(fdate(s.next_date + "T12:00", { day: "numeric", month: "short" })) : ""} · ${esc(t("p_" + s.period))}</span></div>
    <div class="s num">${amt}</div></div>`;
}
function remSheet(r = null) {
  const s = r || { name: "", amount: "", currency: "UAH", period: "month", next_date: todayStr(), remind_days: 1, note: "" };
  openSheet(`<div class="row" style="margin-bottom:8px"><div class="cic lg" style="font-size:26px">⏰</div><h2 style="flex:1">${esc(s.name || t("rem_new"))}</h2></div>
    <label class="l" for="mN">${t("title")}</label><input id="mN" value="${esc(s.name)}" placeholder="Оплатити гуртожиток">
    <div class="grid2"><div><label class="l" for="mD">${t("rem_when")}</label><input id="mD" type="date" value="${esc(s.next_date || "")}"></div>
      <div><label class="l" for="mP">${t("period")}</label><select id="mP">${["once", "week", "month", "year"].map((p) => opt(p, s.period, t("p_" + p))).join("")}</select></div></div>
    <div class="grid2"><div><label class="l" for="mR">${t("rem_days")}</label><select id="mR">${[0, 1, 2, 3, 7].map((d) => opt(String(d), String(s.remind_days ?? 1), t("rem_d" + d))).join("")}</select></div>
      <div><label class="l" for="mA">${t("rem_amount_opt")}</label><input id="mA" inputmode="decimal" value="${Number(s.amount) > 0 ? esc(s.amount) : ""}"></div></div>
    <label class="l" for="mNote">${t("comment")}</label><input id="mNote" value="${esc(s.note || "")}">
    <button class="btn soft w" style="margin-top:14px" id="mCal">📅 ${t("rem_cal")}</button>
    <div class="row" style="margin-top:10px"><button class="btn pri" style="flex:1" id="mSave">${t("save")}</button>
      ${r ? `<button class="btn soft" id="mDone">✓ ${t("rem_done")}</button><button class="btn soft" id="mDel" style="color:var(--red)">${ic("x", 18)}</button>` : ""}</div>`, () => {
    const read = () => ({ name: $("mN").value.trim(), amount: Math.abs(num($("mA").value)) || 0, currency: "UAH", next_date: $("mD").value || todayStr(), period: $("mP").value,
      remind_days: Number($("mR").value), note: $("mNote").value.trim() || null });
    $("mCal").onclick = () => { const v = read(); if (!v.name) return $("mN").focus(); addToCalendar({ ...s, ...v }); };
    $("mSave").onclick = async () => {
      const row = read(); if (!row.name) return $("mN").focus();
      const q = r ? sb.from("subscriptions").update(row).eq("id", r.id)
        : sb.from("subscriptions").insert({ ...row, owner: S.user.id, kind: "reminder", category: "other", status: "active" });
      const { error } = await q; if (error) return toast(error.message);
      closeSheet(); toast(t("saved")); load();
    };
    if (r) {
      $("mDone").onclick = async () => {
        const upd = r.period === "once" ? { status: "archived" } : { next_date: addPeriod(r.next_date || todayStr(), r.period) };
        await sb.from("subscriptions").update(upd).eq("id", r.id); closeSheet(); toast(t("saved")); load();
      };
      confirmBtn($("mDel"), async () => { await sb.from("subscriptions").delete().eq("id", r.id); closeSheet(); toast(t("deleted")); load(); });
    }
  });
}

// ---------- свій значок: емодзі або фото ----------
const ICONS = ["💰", "🛡️", "✈️", "🏖️", "🏠", "🚗", "💻", "📱", "🎓", "💍", "🎁", "👗", "🐶", "🎮", "🎸", "📷", "🏋️", "🍼", "💊", "🌍", "⭐", "💖", "🐷", "🧸"];
const iconHtml = (icon, cls = "") => !icon ? "" : icon.startsWith("data:") ? `<div class="cic ${cls} photo"><img src="${esc(icon)}" alt=""></div>` : `<div class="cic ${cls}" style="font-size:${cls.includes("lg") ? 26 : 20}px">${esc(icon)}</div>`;
function iconPicker(cur) {
  return `<label class="l">${t("icon")}</label><div class="iconpick" id="icP">
    <button type="button" class="${!cur ? "on" : ""}" data-i="">—</button>
    ${ICONS.map((e) => `<button type="button" data-i="${e}" class="${cur === e ? "on" : ""}">${e}</button>`).join("")}
    <button type="button" data-i="photo" class="${cur?.startsWith("data:") ? "on" : ""}">${cur?.startsWith("data:") ? `<img src="${esc(cur)}">` : "📷"}</button>
    <input id="icE" placeholder="${esc(t("icon_own"))}" maxlength="4" value="${cur && !cur.startsWith("data:") && !ICONS.includes(cur) ? esc(cur) : ""}"></div>`;
}
function bindIconPicker(st) {
  $("icP").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.i === "photo") {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
      inp.onchange = async () => { if (!inp.files[0]) return; st.icon = await squarePhoto(inp.files[0]); b.innerHTML = `<img src="${st.icon}">`; [...$("icP").querySelectorAll("button")].forEach((y) => y.classList.toggle("on", y === b)); };
      return inp.click();
    }
    st.icon = b.dataset.i || null; $("icE").value = "";
    [...$("icP").querySelectorAll("button")].forEach((y) => y.classList.toggle("on", y === b));
  };
  $("icE").oninput = () => { st.icon = $("icE").value.trim() || null; [...$("icP").querySelectorAll("button")].forEach((y) => y.classList.remove("on")); };
}
// фото → квадрат 160×160 JPEG (≈10 КБ), щоб зберігати прямо в базі
async function squarePhoto(file) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const s = Math.min(img.width, img.height), c = document.createElement("canvas"); c.width = c.height = 160;
  c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
  return c.toDataURL("image/jpeg", 0.8);
}

// ---------- фонди («Гроші від батьків») ----------
const fundMovesOf = (f) => S.fundMoves.filter((m) => m.fund_id === f.id);
const sumM = (l, type, kind) => l.filter((m) => m.type === type && (!kind || m.out_kind === kind)).reduce((s, m) => s + uah(m.amount, m.currency), 0);
const fundBalance = (f) => { const acc = f.account_id && accById(f.account_id); if (acc) return uah(balance(acc), acc.currency);
  const l = fundMovesOf(f); return sumM(l, "in") - sumM(l, "out") + sumM(l, "return"); };
// Рухи рахунку-фонду підтягуються самі: зняття → «На життя» (можна змінити), поповнення → «Надійшло» або «Повернення», якщо є борг
const pairOf = (x) => S.tx.find((y) => y.id !== x.id && y.account_id !== x.account_id && Number(y.amount) === -Number(x.amount) && Math.abs(new Date(y.occurred_at) - new Date(x.occurred_at)) <= 10 * 60_000);
async function applyOutKind(m, kind) { // картка, на яку прийшли гроші з фонду: на життя/подарунок — дохід «Від батьків», з поверненням — борг
  if (!m.pair_tx_id) return;
  await sb.from("transactions").update(kind === "loan" ? { kind: "transfer", category: "debt" } : { kind: "income", category: "parents" }).eq("id", m.pair_tx_id);
}
async function syncFunds() {
  let changed = false;
  for (const f of S.funds.filter((x) => x.account_id)) {
    const have = new Map(S.fundMoves.filter((m) => m.fund_id === f.id && m.tx_id).map((m) => [m.tx_id, m]));
    const txs = S.tx.filter((x) => x.account_id === f.account_id).sort((a, b) => new Date(a.occurred_at) - new Date(b.occurred_at));
    for (const x of txs) {
      const m = have.get(x.id), pair = pairOf(x);
      if (m) { // друга половина переказу прийшла пізніше
        if (!m.pair_tx_id && pair) { m.pair_tx_id = pair.id; await sb.from("fund_moves").update({ pair_tx_id: pair.id }).eq("id", m.id);
          if (m.type === "out") await applyOutKind(m, m.out_kind); else if (m.type === "return") await sb.from("transactions").update({ kind: "transfer", category: "debt" }).eq("id", pair.id); changed = true; }
        continue;
      }
      const amount = Math.abs(Number(x.amount));
      const row = { owner: S.user.id, fund_id: f.id, amount, currency: x.currency, occurred_at: x.occurred_at, purpose: x.description || null, tx_id: x.id, pair_tx_id: pair?.id || null };
      if (x.amount < 0) Object.assign(row, { type: "out", out_kind: "living" });
      else Object.assign(row, { type: pair && fundDebt(f) > 0 ? "return" : "in" });
      const { data, error } = await sb.from("fund_moves").insert(row).select().single(); if (error) break;
      S.fundMoves.push(data); changed = true;
      await sb.from("transactions").update({ kind: "transfer", category: "own" }).eq("id", x.id).neq("kind", "transfer");
      if (row.type === "out") await applyOutKind(data, "living");
      if (row.type === "return" && pair) await sb.from("transactions").update({ kind: "transfer", category: "debt" }).eq("id", pair.id);
    }
  }
  if (changed) load();
}
const fundDebt = (f) => { const l = fundMovesOf(f); return Math.max(0, sumM(l, "out", "loan") - sumM(l, "return")); };
const OUTK = { loan: "fk_loan", gift: "fk_gift", living: "fk_living" };
function fundsCard() {
  return `<section class="g card appear"><div class="between" style="margin-bottom:2px"><div><h2>${t("funds")}</h2><div class="mut" style="font-size:13px">${t("funds_sub")}</div></div>
      <button class="iconbtn" style="width:34px;height:34px;color:var(--rose-d)" data-act="new-fund" aria-label="+">${ic("plus", 20)}</button></div>
    ${S.funds.map((f) => `<div class="op" data-fund="${esc(f.id)}" role="button">${cic("parents")}<div class="t"><b>${esc(f.name)}</b><span>${f.account_id ? "🔗 " + esc(accById(f.account_id)?.name || "") + " · " : ""}${fundDebt(f) ? esc(t("fund_owe", { a: fmt0(fundDebt(f)) })) : esc(t("fund_moves_n", { n: fundMovesOf(f).length }))}</span></div>
      <div class="s num">${fmt0(fundBalance(f))}</div><span class="chev">${ic("chev", 16)}</span></div>`).join("") || `<div class="empty">${t("nothing_yet")}</div>`}</section>`;
}
async function openParentsFund() {
  closeSheet();
  let f = S.funds[0];
  if (!f) {
    const { data, error } = await sb.from("funds").insert({ owner: S.user.id, name: t("fund_default") }).select().single();
    if (error) return toast(error.message); await load(); f = S.funds.find((x) => x.id === data.id) || data;
  }
  fundSheet(f.id);
}
function newFundSheet() {
  openSheet(`<h2>${t("fund_new")}</h2><label class="l" for="fN">${t("title")}</label><input id="fN" value="${esc(S.funds.length ? "" : t("fund_default"))}" placeholder="${esc(t("fund_default"))}">
    <button class="btn pri w" style="margin-top:16px" id="fGo">${t("save")}</button>`, () => {
    $("fGo").onclick = async () => { const name = $("fN").value.trim(); if (!name) return $("fN").focus();
      const { data, error } = await sb.from("funds").insert({ owner: S.user.id, name }).select().single(); if (error) return toast(error.message);
      closeSheet(); await load(); fundSheet(data.id); };
  });
}
function fundSheet(id) { openPage({ type: "fund", id }); }
function fundPage(id) {
  const f = S.funds.find((x) => x.id === id); if (!f) return null;
  const acc = f.account_id && accById(f.account_id);
  const moves = fundMovesOf(f).slice().sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at));
  const hist = moves.map((m) => {
    const kind = m.type === "in" ? "add" : m.type === "return" ? "ret" : "take";
    const title = m.type === "in" ? `${t("fm_in")}${m.person ? " · " + m.person : ""}` : m.type === "return" ? t("h_ret") : `${t("a_take")} · ${t(OUTK[m.out_kind] || "fk_living")}`;
    return histRow(kind, title, m.occurred_at, m.purpose, m.type === "out" ? -m.amount : Number(m.amount), m.currency, `data-fm="${esc(m.id)}" role="button"`);
  }).join("");
  const l = fundMovesOf(f);
  const details = `${kv(t("fund_debt"), `<b class="num">${fmt0(fundDebt(f))}</b>`)}${kv(t("fm_in"), fmt0(sumM(l, "in")))}${kv(t("fk_living"), fmt0(sumM(l, "out", "living")))}${kv(t("fk_gift"), fmt0(sumM(l, "out", "gift")))}${kv(t("fk_loan"), fmt0(sumM(l, "out", "loan")))}
    <label class="l" for="fAcc">${t("fund_link")}</label><select id="fAcc"><option value="">${esc(t("fund_link_none"))}</option>${live().filter((x) => x.bank !== "cash").map((x) => opt(x.id, f.account_id || "", `${x.name} · ${x.currency}`)).join("")}</select>
    <p class="mut" style="font-size:12.5px;margin:6px 0 0">${t("fund_link_hint")}</p>
    <button class="btn soft w" style="margin-top:14px;color:var(--red)" id="fDel">${t("delete")}</button>`;
  return {
    title: t("fund1"), right: [{ id: "pEdit", icon: "pencil" }, { id: "pMore", icon: "dots" }],
    html: walletHtml({ icon: cic("parents", "lg round"), name: f.name,
      sub: fundDebt(f) ? t("fund_owe", { a: fmt0(fundDebt(f)) }) : acc ? "🔗 " + acc.name : t("funds_sub"),
      amount: fmt(fundBalance(f), acc?.currency || f.currency || "UAH"),
      actions: [{ id: "aIn", icon: "plus", label: t("a_add") }, { id: "aOut", icon: "minus", label: t("a_take") }, { id: "aRet", icon: "swap2", label: t("a_ret") }],
      history: (acc ? `<p class="mut" style="font-size:12.5px;margin:0 0 6px">🔗 ${esc(t("fund_linked_info", { a: acc.name }))}</p>` : "") + hist, details }),
    bind: () => {
      bindWallet();
      const linkedHint = () => openSheet(`<h2>🔗 ${esc(acc.name)}</h2><p>${esc(t("fund_linked_do"))}</p>`);
      $("aIn").onclick = () => (acc ? linkedHint() : fundMoveSheet(f, "in"));
      $("aOut").onclick = () => (acc ? linkedHint() : fundMoveSheet(f, "out"));
      $("aRet").onclick = () => (acc ? linkedHint() : fundMoveSheet(f, "return"));
      $("pMore").onclick = () => { UI.wpTab = "d"; renderPage(); };
      $("pEdit").onclick = () => openSheet(`<h2>${t("edit")}</h2><label class="l" for="fRn">${t("title")}</label><input id="fRn" value="${esc(f.name)}">
        <button class="btn pri w" style="margin-top:14px" id="fRs">${t("save")}</button>`, () => {
        $("fRs").onclick = async () => { const name = $("fRn").value.trim(); if (!name) return $("fRn").focus(); await sb.from("funds").update({ name }).eq("id", f.id); closeSheet(); toast(t("saved")); load(); }; });
      $("pageEl").addEventListener("click", (e) => { const r = e.target.closest("[data-fm]"); if (r) fundMoveEdit(f, r.dataset.fm); });
      $("fAcc").onchange = async () => { await sb.from("funds").update({ account_id: $("fAcc").value || null }).eq("id", f.id); toast(t("saved")); load(); };
      confirmBtn($("fDel"), async () => { await sb.from("funds").delete().eq("id", f.id); closePage(); toast(t("deleted")); load(); });
    },
  };
}
// Змінити рух фонду: призначення зняття, коментар, від кого
function fundMoveEdit(f, id) {
  const m = S.fundMoves.find((x) => x.id === id); if (!m) return;
  const st = { kind: m.out_kind || "living", type: m.type };
  openSheet(`<h2>${m.type === "out" ? t("fm_out") : m.type === "return" ? t("fm_return") : t("fm_in")} · ${fmt(m.amount, m.currency, 0)}</h2>
    <p class="mut" style="margin:0 0 8px">${esc(fdate(m.occurred_at, { day: "numeric", month: "long" }))}</p>
    ${m.type !== "out" ? `<div class="seg g" id="mT">${[["in", "fm_in"], ["return", "fm_return"]].map(([v, l]) => `<button type="button" data-v="${v}" class="${v === st.type ? "on" : ""}">${t(l)}</button>`).join("")}</div>` : ""}
    ${m.type === "out" ? `<label class="l">${t("fm_kind")}</label><div class="chips" id="mK">${Object.entries(OUTK).map(([k, l]) => `<button type="button" data-k="${k}" class="${k === st.kind ? "on" : ""}">${t(l)}</button>`).join("")}</div>
      <p class="mut" style="font-size:12.5px;margin:6px 0 0" id="mKh">${t(OUTK[st.kind] + "_h")}</p>` : `<label class="l" for="mP">${t("fm_from")}</label><input id="mP" value="${esc(m.person || "")}">`}
    <label class="l" for="mN">${t("fm_purpose")}</label><input id="mN" value="${esc(m.purpose || "")}">
    <div class="row" style="margin-top:16px"><button class="btn pri" style="flex:1" id="mS">${t("save")}</button><button class="btn soft" id="mX" style="color:var(--red)">${t("delete")}</button></div>`, () => {
    if ($("mK")) $("mK").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.kind = b.dataset.k; [...$("mK").children].forEach((y) => y.classList.toggle("on", y === b)); $("mKh").textContent = t(OUTK[st.kind] + "_h"); };
    if ($("mT")) $("mT").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.type = b.dataset.v; [...$("mT").children].forEach((y) => y.classList.toggle("on", y === b)); };
    $("mS").onclick = async () => {
      const upd = { purpose: $("mN").value.trim() || null };
      if (m.type === "out") upd.out_kind = st.kind; else { upd.person = $("mP").value.trim() || null; upd.type = st.type; }
      await sb.from("fund_moves").update(upd).eq("id", m.id);
      if (m.type === "out") await applyOutKind(m, st.kind);
      else if (m.pair_tx_id) await sb.from("transactions").update(st.type === "return" ? { kind: "transfer", category: "debt" } : { kind: "transfer", category: "own" }).eq("id", m.pair_tx_id);
      closeSheet(); toast(t("saved")); load();
    };
    confirmBtn($("mX"), async () => { await sb.from("fund_moves").delete().eq("id", m.id); closeSheet(); load(); });
  });
}
// Надійшло / Зняти / Повернути. fromTx — операція з банку, з якої прийшли гроші
function fundMoveSheet(f, type, fromTx = null) {
  const st = { kind: "living" };
  const linked = new Set(S.fundMoves.map((m) => m.tx_id).filter(Boolean));
  const incomes = S.tx.filter((x) => x.amount > 0 && x.kind !== "transfer" && !linked.has(x.id) && Date.now() - new Date(x.occurred_at) < 45 * 864e5).slice(0, 15);
  const accs = live().filter((a) => a.bank !== "jar");
  const people = [...new Set(["Тато", "Мама", ...S.fundMoves.map((m) => m.person).filter(Boolean)])];
  const title = { in: t("fm_in"), out: t("fm_out_btn"), return: t("fm_return_btn") }[type];
  openSheet(`<h2>${title} · ${esc(f.name)}</h2>
    <div class="grid2" style="grid-template-columns:minmax(0,1fr) 96px"><div><label class="l" for="mA">${t("amount")}</label><input id="mA" class="num" inputmode="decimal" value="${fromTx ? Math.abs(fromTx.amount) : type === "return" ? Math.round(fundDebt(f)) : ""}"></div>
      <div><label class="l" for="mC">${t("currency")}</label><select id="mC">${CURS.map((c) => opt(c, fromTx?.currency || f.currency || "UAH", c)).join("")}</select></div></div>
    <label class="l" for="mD">${t("date")}</label><input id="mD" type="date" value="${esc(fromTx ? localDay(fromTx.occurred_at) : todayStr())}">
    ${type === "in" ? `<label class="l" for="mP">${t("fm_from")}</label><input id="mP" value="Тато"><div class="chips" id="mPc">${people.map((p) => `<button type="button" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>
      <label class="l" for="mTx">${t("fm_where")}</label><select id="mTx">${fromTx ? opt(fromTx.id, fromTx.id, `${fmt(fromTx.amount, fromTx.currency)} · ${fromTx.description || ""}`) : ""}
        ${!fromTx ? `<option value="">${esc(t("debt_no_tx"))}</option>${incomes.map((x) => opt(x.id, "", `🏦 +${fmt(x.amount, x.currency, 0)} · ${fdate(x.occurred_at, { day: "numeric", month: "short" })} · ${(x.description || "").slice(0, 30)}`)).join("")}
        ${accs.map((a) => opt("new:" + a.id, "", `＋ ${t("fm_new_on")} ${a.name}`)).join("")}` : ""}</select>` : ""}
    ${type === "out" ? `<label class="l">${t("fm_kind")}</label><div class="chips" id="mK">${Object.entries(OUTK).map(([k, l]) => `<button type="button" data-k="${k}" class="${k === st.kind ? "on" : ""}">${t(l)}</button>`).join("")}</div>
      <p class="mut" style="font-size:12.5px;margin:6px 0 0" id="mKh">${t("fk_living_h")}</p>` : ""}
    ${type === "return" ? `<label class="l" for="mAcc">${t("debt_acc_out")}</label><select id="mAcc">${accOptions(store.get("lastAcc", ""), true)}</select>` : ""}
    <label class="l" for="mN">${t("fm_purpose")}</label><input id="mN" placeholder="${esc(type === "out" ? t("fm_purpose_ph") : "")}">
    <button class="btn pri w" style="margin-top:16px" id="mGo">${t("save")}</button>`, () => {
    if ($("mPc")) $("mPc").onclick = (e) => { const b = e.target.closest("button"); if (b) $("mP").value = b.dataset.p; };
    if ($("mK")) $("mK").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.kind = b.dataset.k; [...$("mK").children].forEach((y) => y.classList.toggle("on", y === b)); $("mKh").textContent = t(OUTK[st.kind] + "_h"); };
    $("mGo").onclick = async () => {
      const amount = num($("mA").value); if (!(amount > 0)) return $("mA").focus();
      const currency = $("mC").value, occurred_at = new Date(($("mD").value || todayStr()) + "T12:00").toISOString(), purpose = $("mN").value.trim() || null;
      const row = { owner: S.user.id, fund_id: f.id, type, amount, currency, occurred_at, purpose };
      if (type === "in") {
        row.person = $("mP").value.trim() || null;
        const v = $("mTx").value;
        if (v.startsWith("new:")) {
          const acc = accById(v.slice(4));
          const { data, error } = await sb.from("transactions").insert({ owner: S.user.id, account_id: acc.id, amount, currency, description: `${f.name}${row.person ? ": " + row.person : ""}`,
            kind: "income", category: "parents", source: "manual", note: purpose, occurred_at }).select("id").single();
          if (error) return toast(error.message); row.tx_id = data.id;
        } else if (v) { row.tx_id = v; await sb.from("transactions").update({ kind: "income", category: "parents" }).eq("id", v); }
      }
      if (type === "out") row.out_kind = st.kind;
      if (type === "return" && $("mAcc").value) {
        const acc = accById($("mAcc").value); store.set("lastAcc", acc.id);
        const { data, error } = await sb.from("transactions").insert({ owner: S.user.id, account_id: acc.id, amount: -amount, currency: acc.currency, description: `${t("fm_return")}: ${f.name}`,
          kind: "transfer", category: "debt", source: "manual", note: purpose, occurred_at }).select("id").single();
        if (error) return toast(error.message); row.tx_id = data.id;
      }
      const { error } = await sb.from("fund_moves").insert(row); if (error) return toast(error.message);
      closeSheet(); closeSheet(); toast(t("saved")); load();
    };
  });
}

// ---------- борги / гроші від батьків ----------
const debtPaid = (d) => S.debtMoves.filter((m) => m.debt_id === d.id).reduce((s, m) => s + Number(m.amount), 0);
const debtLeft = (d) => Math.max(0, Number(d.amount) - debtPaid(d));
const openDebts = (dir) => S.debts.filter((d) => !d.closed_at && (!dir || d.direction === dir));
function debtsCard() {
  const open = openDebts();
  const owe = open.filter((d) => d.direction === "owe").reduce((s, d) => s + uah(debtLeft(d), d.currency), 0);
  const owed = open.filter((d) => d.direction === "owed").reduce((s, d) => s + uah(debtLeft(d), d.currency), 0);
  const closed = S.debts.filter((d) => d.closed_at).slice(0, 3);
  return `<section class="g card appear"><div class="between" style="margin-bottom:2px"><div><h2>${t("debts")}</h2><div class="mut" style="font-size:13px">${t("debts_sub")}</div></div>
      <button class="iconbtn" style="width:34px;height:34px;color:var(--rose-d)" data-act="new-debt" aria-label="${t("debt_new")}">${ic("plus", 20)}</button></div>
    ${owe || owed ? `<div class="row" style="gap:8px;margin:8px 0 4px">${owe ? `<div class="stat tint-p" style="flex:1"><span>${t("debt_i_owe")}</span><b class="num">${fmt0(owe)}</b></div>` : ""}${owed ? `<div class="stat tint-g" style="flex:1"><span>${t("debt_they_owe")}</span><b class="num">${fmt0(owed)}</b></div>` : ""}</div>` : ""}
    ${open.map((d) => debtRow(d)).join("") || `<div class="empty">${t("debt_none")}</div>`}
    ${closed.map((d) => debtRow(d)).join("")}</section>`;
}
function debtRow(d) {
  const paid = debtPaid(d), total = Number(d.amount), p = Math.min(1, paid / total);
  const sub = d.closed_at ? t("debt_closed") : `${d.direction === "owe" ? t("debt_owe") : t("debt_owed")} · ${t("debt_left")} ${fmt0(debtLeft(d), d.currency)}`;
  return `<div class="op" data-debt="${esc(d.id)}" role="button" style="${d.closed_at ? "opacity:.55" : ""}">${cic(/мам|тат|бат|пап|родит/i.test(d.person) ? "parents" : "debt")}
    <div class="t"><b>${esc(d.person)}</b><span>${esc(sub)}</span><div class="bar" style="height:5px;margin-top:6px"><i style="width:${p * 100}%"></i></div></div>
    <div class="s num" style="font-size:14px">${fmt0(paid, d.currency)} / ${fmt0(total, d.currency)}</div><span class="chev">${ic("chev", 16)}</span></div>`;
}
const accOptions = (cur, withNone) => (withNone ? `<option value="">${esc(t("debt_no_tx"))}</option>` : "") +
  live().filter((a) => a.bank !== "jar").map((a) => opt(a.id, cur, `${a.name} · ${a.currency}`)).join("");
async function closeIfPaid(debtId) {
  const d = S.debts.find((x) => x.id === debtId); if (!d) return;
  const { data } = await sb.from("debt_moves").select("amount").eq("debt_id", debtId);
  const paid = (data ?? []).reduce((s, m) => s + Number(m.amount), 0);
  await sb.from("debts").update({ closed_at: paid >= Number(d.amount) - 0.009 ? new Date().toISOString() : null }).eq("id", debtId);
}
// Новий борг (з нуля або з операції-надходження/списання)
function newDebtSheet(fromTx) {
  const st = { dir: fromTx ? (fromTx.amount > 0 ? "owe" : "owed") : "owe" };
  const people = [...new Set(S.debts.map((d) => d.person))].slice(0, 6);
  openSheet(`<h2>${t("debt_new")}</h2>
    <div class="seg g" id="dDir">${[["owe", "debt_owe"], ["owed", "debt_owed"]].map(([v, l]) => `<button type="button" data-v="${v}" class="${v === st.dir ? "on" : ""}">${t(l)}</button>`).join("")}</div>
    <label class="l" for="dP">${t("debt_person")}</label><input id="dP" placeholder="Тато" value="">
    <div class="chips" id="dPc">${[...new Set(["Тато", "Мама", ...people])].map((p) => `<button type="button" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>
    <div class="grid2"><div><label class="l" for="dA">${t("amount")}</label><input id="dA" inputmode="decimal" value="${fromTx ? Math.abs(fromTx.amount) : ""}"></div>
      <div><label class="l" for="dC">${t("currency")}</label><select id="dC">${CURS.map((c) => opt(c, fromTx?.currency || "UAH", c)).join("")}</select></div></div>
    ${fromTx ? "" : `<label class="l" for="dAcc" id="dAccL">${t("debt_acc_in")}</label><select id="dAcc">${accOptions("", true)}</select>`}
    <label class="l" for="dN">${t("comment")}</label><input id="dN">
    <button class="btn pri w" style="margin-top:16px" id="dGo">${t("save")}</button>`, () => {
    $("dDir").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.dir = b.dataset.v;
      $("dDir").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); if ($("dAccL")) $("dAccL").textContent = t(st.dir === "owe" ? "debt_acc_in" : "debt_acc_out"); };
    $("dPc").onclick = (e) => { const b = e.target.closest("button"); if (b) $("dP").value = b.dataset.p; };
    $("dGo").onclick = async () => {
      const person = $("dP").value.trim(); if (!person) return $("dP").focus();
      const amount = num($("dA").value); if (!(amount > 0)) return $("dA").focus();
      const { data: d, error } = await sb.from("debts").insert({ owner: S.user.id, person, direction: st.dir, amount, currency: $("dC").value, note: $("dN").value.trim() || null }).select().single();
      if (error) return toast(error.message);
      const desc = `${t("debts")}: ${person}`;
      if (fromTx) await sb.from("transactions").update({ kind: "transfer", category: "debt", debt_id: d.id }).eq("id", fromTx.id);
      else if ($("dAcc").value) {
        const acc = accById($("dAcc").value);
        await sb.from("transactions").insert({ owner: S.user.id, account_id: acc.id, amount: st.dir === "owe" ? amount : -amount, currency: acc.currency, description: desc, kind: "transfer", category: "debt", source: "manual", debt_id: d.id, occurred_at: new Date().toISOString() });
      }
      closeSheet(); toast(t("saved")); load();
    };
  });
}
// Картка боргу: історія, повернути частину
function debtSheet(id) {
  const d = S.debts.find((x) => x.id === id); if (!d) return;
  const moves = S.debtMoves.filter((m) => m.debt_id === id);
  const start = S.tx.find((x) => x.debt_id === id && !moves.some((m) => m.tx_id === x.id));
  const left = debtLeft(d), back = d.direction === "owe" ? t("debt_return") : t("debt_got_back");
  openSheet(`<div class="row" style="margin-bottom:6px">${cic(/мам|тат|бат|пап|родит/i.test(d.person) ? "parents" : "debt", "lg")}<div><h2>${esc(d.person)}</h2>
      <div class="mut" style="font-size:13px">${d.direction === "owe" ? t("debt_owe") : t("debt_owed")} · ${esc(fdate(d.created_at, { day: "numeric", month: "long", year: "numeric" }))}</div></div></div>
    <div class="g card" style="padding:4px 14px">
      <div class="kv"><span>${t("amount")}</span><b class="num">${fmt(d.amount, d.currency)}</b></div>
      <div class="kv"><span>${t("debt_returned")}</span><span class="num">${fmt(debtPaid(d), d.currency)}</span></div>
      <div class="kv"><span>${t("debt_left")}</span><b class="num">${fmt(left, d.currency)}</b></div>
      ${d.note ? `<div class="kv"><span>${t("comment")}</span><span>${esc(d.note)}</span></div>` : ""}
    </div>
    ${left > 0 ? `<h2 style="font-size:16px;margin-top:6px">${back}</h2>
      <div class="grid2"><div><label class="l" for="rA">${t("amount")}</label><input id="rA" inputmode="decimal" value="${Math.round(left * 100) / 100}"></div>
        <div><label class="l" for="rAcc">${d.direction === "owe" ? t("debt_acc_out") : t("to_account") || t("account")}</label><select id="rAcc">${accOptions(store.get("lastAcc", ""), true)}</select></div></div>
      <button class="btn pri w" style="margin-top:12px" id="rGo">${back}</button>` : `<div class="empty">✅ ${t("debt_closed")}</div>`}
    ${moves.length || start ? `<h2 style="font-size:16px;margin-top:14px">${t("debt_history")}</h2>
      ${start ? `<div class="it"><span style="white-space:nowrap">${esc(fdate(start.occurred_at, { day: "numeric", month: "short" }))}</span><span class="mut">${esc(start.description || "")}</span><b class="num">${fmt(start.amount, start.currency)}</b></div>` : ""}
      ${moves.map((m) => `<div class="it"><span style="white-space:nowrap">${esc(fdate(m.created_at, { day: "numeric", month: "short" }))}</span><span class="mut">${esc(t("debt_returned"))}</span><b class="num">${fmt(m.amount, d.currency)}</b></div>`).join("")}` : ""}
    <button class="btn soft w" style="margin-top:16px;color:var(--red)" id="dDel">${t("debt_del")}</button>`, () => {
    if ($("rGo")) $("rGo").onclick = async () => {
      const amount = num($("rA").value); if (!(amount > 0)) return $("rA").focus();
      let txId = null;
      if ($("rAcc").value) {
        const acc = accById($("rAcc").value); store.set("lastAcc", acc.id);
        const { data, error } = await sb.from("transactions").insert({ owner: S.user.id, account_id: acc.id, amount: d.direction === "owe" ? -amount : amount, currency: acc.currency,
          description: `${t("debt_repay_of")}: ${d.person}`, kind: "transfer", category: "debt", source: "manual", debt_id: d.id, occurred_at: new Date().toISOString() }).select("id").single();
        if (error) return toast(error.message); txId = data.id;
      }
      const { error } = await sb.from("debt_moves").insert({ owner: S.user.id, debt_id: d.id, amount, tx_id: txId });
      if (error) return toast(error.message);
      await closeIfPaid(d.id); closeSheet(); toast(t("saved")); load();
    };
    confirmBtn($("dDel"), async () => {
      await sb.from("transactions").update({ debt_id: null }).eq("debt_id", d.id);
      await sb.from("debts").delete().eq("id", d.id); closeSheet(); toast(t("deleted")); load();
    });
  });
}
// Операцію з банку позначити як повернення боргу
function repayPick(x) {
  const dir = x.amount < 0 ? "owe" : "owed";
  const list = openDebts(dir);
  if (!list.length) return toast(t("debt_none"));
  openSheet(`<h2>${t("debt_pick")}</h2>${list.map((d) => debtRow(d).replace('data-debt=', 'data-pick=')).join("")}`, () => {
    $("sheetEl").onclick = async (e) => {
      const r = e.target.closest("[data-pick]"); if (!r) return;
      const d = S.debts.find((y) => y.id === r.dataset.pick);
      const amount = Math.min(Math.abs(Number(x.amount)), debtLeft(d) || Math.abs(Number(x.amount)));
      await sb.from("transactions").update({ kind: "transfer", category: "debt", debt_id: d.id }).eq("id", x.id);
      await sb.from("debt_moves").insert({ owner: S.user.id, debt_id: d.id, amount, tx_id: x.id });
      await closeIfPaid(d.id); closeSheet(); toast(t("saved")); load();
    };
  });
}
function goalRow(name, saved, target, cur = "UAH", iconHtml = "", attrs = "") {
  const p = target > 0 ? Math.min(1, saved / target) : 0;
  return `<div class="op" ${attrs}>${iconHtml}<div class="t"><b>${esc(name)}</b><span class="num">${fmt0(saved, cur)}${target ? " / " + fmt0(target, cur) : ""}</span>
    ${target ? `<div class="bar" style="height:5px;margin-top:6px"><i style="width:${p * 100}%"></i></div>` : ""}</div>${target ? `<div class="s" style="font-weight:500;color:var(--mut);font-size:14px">${Math.round(p * 100)} %</div>` : ""}<span class="chev">${ic("chev", 16)}</span></div>`;
}
const resIcon = (a) => a.icon ? iconHtml(a.icon) : cic(a.is_protected ? "shield" : /подорож|путеш|travel|відпуст|отпуск/i.test(a.name) ? "travel" : /батьк|родит|мам|тат|пап/i.test(a.name) ? "gifts" : a.currency === "UAH" ? "cash" : "coin");
function reservesTab() {
  const cash = cashAccs();
  const funds = fundsCard();
  const total = cash.reduce((s, a) => s + uah(balance(a), a.currency), 0);
  return `<section class="gc card appear"><span style="color:var(--wt)">${t("cash_total")}</span><div class="num" style="font-size:34px;font-weight:600;letter-spacing:-.03em">${fmt0(total)}</div></section>
    <section class="g card appear"><div class="between" style="margin-bottom:2px"><h2>${t("reserves")}</h2><button class="iconbtn" style="width:34px;height:34px;color:var(--rose-d)" data-act="new-reserve" aria-label="${t("add_reserve")}">${ic("plus", 20)}</button></div>
      ${cash.length ? cash.map((a) => goalRow(a.name, balance(a), Number(a.target || 0), a.currency, resIcon(a), `data-res="${esc(a.id)}" role="button"`)).join("") : `<div class="empty">${t("nothing_yet")}</div>`}</section>
    ${funds}
    <section class="g card appear"><div class="between" style="margin-bottom:2px"><h2>${t("goals")}</h2><button class="iconbtn" style="width:34px;height:34px;color:var(--rose-d)" data-act="new-goal" aria-label="+">${ic("plus", 20)}</button></div>
      ${S.goals.map((g) => goalRow(g.name, Number(g.saved), Number(g.target), "UAH", g.icon ? iconHtml(g.icon) : cic("savings"), `data-goal="${esc(g.id)}" role="button"`)).join("") || `<div class="empty">${t("nothing_yet")}</div>`}</section>`;
}
// Розбивка категорії на підкатегорії (дрібним текстом під смужкою)
function subLine(c, list) {
  const subs = subsOf(c); if (!subs.length) return "";
  const parts = subs.map((s) => [s, -list.filter((x) => x.kind === "expense" && catKey(x.category) === s.key).reduce((a, x) => a + uah(x.amount, x.currency), 0)]).filter(([, v]) => v > 0);
  return parts.length ? `<small class="mut" style="display:block;margin-top:4px;font-size:12px">${parts.map(([s, v]) => `${esc(s.emoji || "")} ${esc(s.name)} ${fmt0(v)}`).join(" · ")}</small>` : "";
}
function filteredOps() {
  const q = UI.q.toLowerCase();
  let l = S.tx.filter((x) => (!UI.fAcc || x.account_id === UI.fAcc) && (!UI.fCat || catKey(x.category) === UI.fCat || catTop(x.category) === UI.fCat) && (!UI.fKind || x.kind === UI.fKind) &&
    (!q || (x.description || "").toLowerCase().includes(q) || catName(x.category).toLowerCase().includes(q) || (x.note || "").toLowerCase().includes(q)));
  if (UI.sort === "amount") l = l.slice().sort((a, b) => Math.abs(uah(b.amount, b.currency)) - Math.abs(uah(a.amount, a.currency)));
  return l.slice(0, 300);
}
function opsTab() {
  const l = filteredOps();
  let h = "", d = "";
  for (const x of l) {
    const day = localDay(x.occurred_at);
    if (UI.sort === "date" && day !== d) { d = day; h += `<div class="day">${esc(fdate(day + "T12:00", { weekday: "short", day: "numeric", month: "long" }))}</div>`; }
    h += opRow(x);
  }
  const opt = (v, cur, lbl) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(lbl)}</option>`;
  return `<input id="fQ" placeholder="${t("search")}" value="${esc(UI.q)}" autocomplete="off" class="g" style="margin-bottom:8px">
    <div class="grid2" style="margin-bottom:8px">
      <select id="fAcc">${opt("", UI.fAcc, t("all_cards"))}${live().map((a) => opt(a.id, UI.fAcc, a.name)).join("")}</select>
      <select id="fCat">${opt("", UI.fCat, t("all_cats"))}${[...keysFor("expense"), ...keysFor("income")].flatMap((c) => [c, ...subsOf(c).map((s) => s.key)]).map((c) => opt(c, UI.fCat, (catParent(c) ? "   ↳ " : "") + catEmoji(c) + " " + catName(c))).join("")}</select>
      <select id="fKind">${opt("", UI.fKind, t("all_types"))}${opt("expense", UI.fKind, t("expense"))}${opt("income", UI.fKind, t("income1"))}${opt("transfer", UI.fKind, t("transfer"))}</select>
      <select id="fSort">${opt("date", UI.sort, t("sort_date"))}${opt("amount", UI.sort, t("sort_amount"))}</select></div>
    <section class="g card">${h || `<div class="empty">${t("empty_ops")}</div>`}</section><p class="mut" style="text-align:center">${t("tap_hint")}</p>`;
}

// --- подписки ---
function calendarCard(subsList) {
  const base = startOfMonth(new Date(), UI.calOff);
  const y = base.getFullYear(), mo = base.getMonth(), first = (base.getDay() + 6) % 7, dim = daysInMonth(base);
  const marks = {};
  for (const s of subsList) { if (!s.next_date) continue; let d = s.next_date; for (let i = 0; i < 14; i++) { const dt = new Date(d + "T12:00"); if (dt.getFullYear() === y && dt.getMonth() === mo) marks[dt.getDate()] = true; if (dt > new Date(y, mo + 1, 1)) break; d = addPeriod(d, s.period); } }
  const wd = getLang() === "uk" ? ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"] : ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const today = new Date(); const isCur = today.getFullYear() === y && today.getMonth() === mo;
  let cells = wd.map((w) => `<span>${w}</span>`).join("") + "<i></i>".repeat(first);
  for (let d = 1; d <= dim; d++) cells += `<i class="${marks[d] ? "has" : ""} ${isCur && d === today.getDate() ? "today" : ""}">${d}</i>`;
  return `<section class="g card appear cal"><div class="monthnav" style="margin:0 0 8px"><button data-caloff="-1" aria-label="prev">${ic("back", 18)}</button>
    <span>${esc(base.toLocaleDateString(locale(), { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase()))}</span><button data-caloff="1" aria-label="next">${ic("chev", 18)}</button></div>
    <div class="calg">${cells}</div></section>`;
}
function subsView() {
  const act = S.subs.filter((s) => s.status === "active" && !isRem(s));
  const rems = S.subs.filter((s) => s.status === "active" && isRem(s)).sort((a, b) => (a.next_date || "9").localeCompare(b.next_date || "9"));
  const found = detectSubs();
  const monthly = act.reduce((s, x) => s + subMonthly(x), 0);
  const tab = UI.subsTab;
  let body;
  if (tab === "active") body = `<section class="g card appear">${act.length ? act.slice().sort((a, b) => (a.next_date || "9").localeCompare(b.next_date || "9")).map(subRow).join("") : `<div class="empty">${t("nothing_yet")}</div>`}</section>
    <button class="btn soft w" data-act="new-sub" style="margin-bottom:14px">${ic("plus", 18)} ${t("add_sub")}</button>
    ${calendarCard([...act, ...rems])}`;
  else if (tab === "found") body = `${S.accounts.some((a) => a.bank === "mono") ? `<button class="btn soft w" data-act="mono-scan" style="margin-bottom:12px">🔎 ${t("scan_mono_btn")}</button>` : ""}<section class="g card appear">${found.length ? found.map((f, i) => `<div style="padding:10px 0;border-bottom:1px solid rgba(120,90,100,.1)"><div class="row">${logo(f.name, f.category)}
      <div style="flex:1"><b>${esc(f.name)}</b><div class="mut">${fmt(f.amount, f.currency)} · ${t(f.period === "year" ? "p_year" : "p_month")}</div></div></div>
      <p style="margin:8px 0;font-size:15px">✨ ${t("found_q")}</p><div class="row"><button class="btn pri sm" data-found-yes="${i}">${t("yes_sub")}</button><button class="btn soft sm" data-found-no="${i}">${t("no_sub")}</button></div></div>`).join("") : `<div class="empty">${t("nothing_yet")}</div>`}</section>`;
  else body = `<section class="g card appear">${S.subs.filter((s) => s.status === "archived").map(subRow).join("") || `<div class="empty">${t("nothing_yet")}</div>`}</section>`;
  return `<header class="top"><h1>${t("subs")}</h1></header>
    <div class="seg gc">${[["active", "active", act.length], ["found", "found", found.length], ["archive", "archive", 0]].map(([v, k, n]) => `<button data-stab="${v}" class="${tab === v ? "on" : ""}">${t(k)}${n ? ` <small>${n}</small>` : ""}</button>`).join("")}</div>
    <section class="gc card appear"><div class="between"><div><span style="color:var(--wt)">${t("subs")}</span><div><span class="num" style="font-size:34px;font-weight:600;letter-spacing:-.03em">${fmt0(monthly)}</span> <span style="color:var(--wt)">${t("per_month")}</span></div>
      <div style="color:var(--wt2);font-size:13.5px">${fmt0(monthly * 12)} ${t("per_year")} · ${act.length}</div></div>
      <div style="width:58px;height:58px;border-radius:50%;display:grid;place-items:center;color:#fff;background:radial-gradient(circle at 40% 35%, #f9c6d6, #e48aab);box-shadow:0 6px 18px rgba(228,138,171,.5)">${svgI(CI.layers, 28)}</div></div></section>
    ${body}`;
}

// --- ещё ---
function moreView() {
  const row = (act, icon, title, sub = "") => `<div class="op" data-act="${act}" role="button">${cic(icon, "round")}<div class="t"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div><span class="chev">${ic("chev", 18)}</span></div>`;
  return `<header class="top"><h1>${t("more")}</h1></header>
  <section class="g card appear">
    ${row("edit-profile", "user", t("profile"), S.settings.display_name)}
    ${row("edit-lang", "globe", t("language"), getLang() === "uk" ? "Українська" : "Русский")}
    ${row("edit-budget", "finance", t("budget"), S.settings.budget ? fmt0(S.settings.budget) : "—")}
    ${row("plan", "savings", t("savings_plan"), S.settings.savings_plan ? fmt0(S.settings.savings_plan) : "—")}
    ${row("cats", "layers", t("cats_my"), liveCats().length ? String(liveCats().length) : t("cats_sub"))}
    ${row("limits", "finance", t("limits"), Object.keys(catLimits()).length ? String(Object.keys(catLimits()).length) : "—")}
    ${row("parents-fund", "parents", t("fund_default"), S.funds[0] ? fmt0(fundBalance(S.funds[0])) + (fundDebt(S.funds[0]) ? " · " + t("fund_owe", { a: fmt0(fundDebt(S.funds[0])) }) : "") : t("funds_sub"))}
    ${row("debts", "debt", t("debts"), t("debts_sub2"))}
  </section>
  <section class="g card appear"><h2 style="margin-bottom:4px">${t("banks")}</h2>
    <button class="btn pri w" style="margin:8px 0" data-act="mono-connect">${t("connect_mono")}</button>
    ${S.accounts.filter((a) => a.bank === "mono").map((a) => `<div class="op">${BANKLOGO.mono}<div class="t"><b>${esc(a.name)}</b><span>${esc(syncedLabel(a))}</span></div>
      <button class="btn soft sm" data-act="history" data-ext="${esc(a.external_id)}">${t("load_history")}</button></div>`).join("")}
    ${S.accounts.filter((a) => a.bank === "privat" || a.bank === "other").map((a) => `<div class="op" data-acc="${esc(a.id)}" role="button">${BANKLOGO.privat}<div class="t"><b>${esc(a.name)}</b><span>Wallet: ${esc(a.applepay_name || "—")}</span></div><span class="chev">${ic("chev", 18)}</span></div>`).join("")}
    <button class="btn soft w" style="margin-top:8px" data-act="edit-acc">${ic("plus", 18)} ${t("add_card")}</button>
  </section>
  <section class="g card appear"><div class="row" style="margin-bottom:6px">${cic("upload", "round")}<div><h2>${t("import_st")}</h2><div class="mut" style="font-size:13px">${t("import_hint")}</div></div></div>
    <select id="impAcc">${S.accounts.filter((a) => a.bank === "privat" || a.bank === "other").map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("")}</select>
    <input id="impFile" type="file" accept=".xlsx,.xls,.csv" style="margin-top:8px"></section>
  <section class="g card appear"><h2 style="margin-bottom:4px">${t("rules")}</h2>
    ${S.rules.map((r) => `<div class="op">${cic(r.category)}<div class="t"><b>«${esc(r.pattern)}»</b><span>${esc(catName(r.category))}</span></div><button class="btn soft sm" data-act="del-rule" data-id="${esc(r.id)}">${t("delete")}</button></div>`).join("") || `<div class="empty">${t("nothing_yet")}</div>`}
  </section>
  <section class="g card appear">${row("logout", "out", t("logout"))}</section>
  <p class="mut" style="text-align:center;margin-top:14px">MONEO · 1.15</p>`;
}

// ---------- листы ----------
function openSheet(html, bind) {
  $("sheetRoot").innerHTML = `<div class="sheet-bg" id="sheetBg"><div class="sheet" id="sheetEl" role="dialog" aria-modal="true"><div class="sheet-top"><div class="grab"></div><button type="button" class="sheet-x" id="sheetX" aria-label="Закрити">${svgI('<path d="M6 6l12 12M18 6L6 18"/>', 18)}</button></div>${html}</div></div>`;
  $("sheetBg").addEventListener("click", (e) => { if (e.target.id === "sheetBg") closeSheet(); });
  $("sheetX").onclick = closeSheet;
  // Свайп вниз закриває картку (коли вона прокручена до самого верху)
  const el = $("sheetEl"); let y0 = null, dy = 0;
  el.addEventListener("touchstart", (e) => { y0 = el.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  el.addEventListener("touchmove", (e) => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) el.style.transform = `translateY(${dy}px)`; }, { passive: true });
  el.addEventListener("touchend", () => { if (y0 == null) return; if (dy > 90) closeSheet(); else el.style.transform = ""; y0 = null; });
  bind?.();
}
const closeSheet = () => ($("sheetRoot").innerHTML = "");
// Повноекранна сторінка (резерв, фонд, операція) — над нею можуть відкриватися звичайні картки знизу
const pageRoot = () => $("pageRoot") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "pageRoot" }));
function openPage(page) { UI.page = page; renderPage(true); }
function closePage() { UI.page = null; pageRoot().innerHTML = ""; }
function renderPage(first = false) {
  const p = UI.page; if (!p) return;
  const r = p.type === "res" ? resPage(p.id) : p.type === "fund" ? fundPage(p.id) : p.type === "tx" ? txPage(p.id) : p.type === "new" ? newOpPage(p.pre) : null;
  if (!r) return closePage();
  if (p.type === "new" && !first) return; // форму нової операції не перемальовуємо, щоб не стерти введене
  const keep = $("pageEl")?.scrollTop || 0;
  pageRoot().innerHTML = `<div class="page${first ? " in" : ""}" id="pageEl"><header class="ph"><button class="pbtn gc" id="pBack" aria-label="back">${ic("back", 22)}</button><h1>${esc(r.title)}</h1>
    <div class="pr">${(r.right || []).map((b) => `<button class="pbtn gc" id="${b.id}" aria-label="${b.id}">${ic(b.icon, 20)}</button>`).join("")}</div></header>
    <div class="pbody">${r.html}</div></div>`;
  if (!first) $("pageEl").scrollTop = keep;
  $("pBack").onclick = closePage;
  r.bind?.();
}
// Шапка гаманця: значок, назва, сума, круглі кнопки, вкладки Історія / Деталі
function walletHtml({ icon, name, sub, amount, actions, history, details }) {
  return `<div class="wp-head">${icon}<div><h2>${esc(name)}</h2>${sub ? `<span>${esc(sub)}</span>` : ""}</div></div>
    <div class="wp-amt num">${amount}</div>
    <div class="wp-acts">${actions.map((x) => `<button id="${x.id}"><span class="wp-ab g">${ic(x.icon, 24)}</span>${esc(x.label)}</button>`).join("")}</div>
    <div class="seg g" id="wpTab"><button data-t="h" class="${UI.wpTab !== "d" ? "on" : ""}">${t("history")}</button><button data-t="d" class="${UI.wpTab === "d" ? "on" : ""}">${t("details")}</button></div>
    <section class="g card ${UI.wpTab === "d" ? "hidden" : ""}" id="wpH">${history || `<div class="empty">${t("nothing_yet")}</div>`}</section>
    <section class="g card ${UI.wpTab === "d" ? "" : "hidden"}" id="wpD">${details}</section>`;
}
function bindWallet() {
  $("wpTab").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; UI.wpTab = b.dataset.t; [...$("wpTab").children].forEach((y) => y.classList.toggle("on", y === b));
    $("wpH").classList.toggle("hidden", UI.wpTab === "d"); $("wpD").classList.toggle("hidden", UI.wpTab !== "d"); };
}
// рядок історії: kind = add | take | ret | spend
const HIC = { add: ["plus", "hic-g"], take: ["upr", "hic-g"], ret: ["dnr", "hic-p"], spend: ["minus", "hic-p"] };
function histRow(kind, title, date, note, amount, cur, attrs = "") {
  const [i, c] = HIC[kind] || HIC.add;
  return `<div class="op hrow" ${attrs}><div class="hic ${c}">${ic(i, 20)}</div><div class="t"><b>${esc(title)}</b><span>${esc(fdate(date, { day: "numeric", month: "short", year: "numeric" }))}</span>${note ? `<span>${esc(note)}</span>` : ""}</div>
    <div class="s num ${amount > 0 ? "plus" : ""}">${amount > 0 ? "+" : "−"}${fmt(Math.abs(amount), cur)}</div></div>`;
}
const kv = (k, v) => `<div class="kv"><span>${esc(k)}</span><span>${v}</span></div>`;
const opt = (v, cur, lbl) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(lbl)}</option>`;
// Категорії верхнього рівня (вбудовані + свої) і підкатегорії
const liveCats = () => S.cats.filter((c) => !c.archived);
const keysFor = (kind) => [...(kind === "income" ? INCOME_KEYS : kind === "transfer" ? TRANSFER_KEYS : EXPENSE_KEYS),
  ...(kind === "transfer" ? [] : liveCats().filter((c) => c.kind === kind && !c.parent).map((c) => c.key))];
const subsOf = (key) => liveCats().filter((c) => c.parent === key);
const catChips = (kind, cur) => {
  const top = catTop(cur), subs = subsOf(top);
  return keysFor(kind).map((c) => `<button type="button" data-c="${c}" class="${c === top ? "on" : ""}">${catEmoji(c)} ${esc(catName(c))}</button>`).join("") +
    (subs.length ? `<div class="subchips">${[{ key: top, name: t("cat_all") }, ...subs].map((s) => `<button type="button" data-c="${s.key}" class="${s.key === catKey(cur) ? "on" : ""}">${s.key === top ? "" : esc(s.emoji || "") + " "}${esc(s.name)}</button>`).join("")}</div>` : "");
};
function confirmBtn(btn, fn) { btn.onclick = async () => { if (btn.dataset.sure !== "1") { btn.dataset.sure = "1"; btn.textContent = t("sure"); return; } await fn(); }; }

// Детальная карточка операции
function txSheet(id) { closeSheet(); openPage({ type: "tx", id }); }
const accMask = (a) => { if (!a?.card_mask) return ""; const m = a.card_mask.replace(/.*\*/, ""); return a.name.includes(m) ? "" : "•• " + m; };
const accLogo = (a) => BANKLOGO[a?.bank] ? BANKLOGO[a.bank].replace('class="logo"', 'class="logo sm"') : cic(a?.bank === "cash" ? "cash" : "card", "sm");
function txPage(id) {
  const x = S.tx.find((y) => y.id === id); if (!x) return null;
  const a = accById(x.account_id), items = Array.isArray(x.items) ? x.items : [];
  const fm = S.fundMoves.find((m) => m.tx_id === x.id || m.pair_tx_id === x.id);
  const quick = fm ? `<button class="btn soft w" data-act="open-fund" data-id="${esc(fm.fund_id)}">👨‍👩‍👧 ${esc(S.funds.find((f) => f.id === fm.fund_id)?.name || t("funds"))}</button>`
    : x.debt_id ? `<button class="btn soft w" data-act="open-debt" data-id="${esc(x.debt_id)}">🤝 ${esc(S.debts.find((d) => d.id === x.debt_id)?.person || t("debts"))}</button>`
    : `<div class="chips">${x.amount > 0 ? `<button type="button" id="mFund">👨‍👩‍👧 ${t("mark_fund")}</button><button type="button" id="mParents">🎀 ${t("mark_parents")}</button>` : ""}<button type="button" id="mDebt">🤝 ${t("mark_debt")}</button>
      ${openDebts(x.amount < 0 ? "owe" : "owed").length ? `<button type="button" id="mRepay">↩️ ${t("mark_repay")}</button>` : ""}</div>`;
  return {
    title: t("op1"), right: [{ id: "pEdit", icon: "pencil" }, { id: "pMore", icon: "dots" }],
    html: `<section class="g card tx-head">${logo(x.description, x.category, true)}<div style="min-width:0"><h2>${esc(x.description || catName(x.category))}</h2><span>${esc(catName(x.category))}</span>
        <div class="tx-amt num ${x.amount > 0 ? "plus" : ""}">${x.amount > 0 ? "+" : "−"}${fmt(Math.abs(x.amount), x.currency)}</div></div></section>
      <section class="g card rows">
        <div class="rw">${cic("calen", "sm")}<b>${esc(fdate(x.occurred_at, { day: "numeric", month: "long", year: "numeric" }))}, ${esc(ftime(x.occurred_at))}</b></div>
        <div class="rw">${accLogo(a)}<b>${esc(a?.name || "—")} <span class="mut">${esc(accMask(a))}</span></b></div>
        <div class="rw" id="rwCat" role="button">${cic(x.category, "sm")}<b>${t("category")}: ${esc(catName(x.category))}</b><span class="chev">${ic("chev", 16)}</span></div>
        <div class="rw" id="rwNote" role="button">${cic("chat", "sm")}<div><b>${t("comment")}</b>${x.note ? `<span>${esc(x.note)}</span>` : `<span class="mut">${t("add_comment")}</span>`}</div></div>
        ${items.length ? `<div class="rw" id="rwRc" role="button"><div class="rc-thumb">${ic("rcpt", 22)}</div><div><b>${t("receipt")}</b><span>${t("items_n", { n: items.length })}</span></div><span class="chev">${ic("chev", 16)}</span></div>
          <div id="rcItems" class="hidden">${items.map((i) => `<div class="it"><span>${esc(i.name)}${i.qty && i.qty !== 1 ? ` × ${i.qty}` : ""}</span><span class="mut">${esc(catName(i.category))}</span><b class="num">${fmt(i.amount)}</b></div>`).join("")}</div>` : ""}
      </section>
      <div style="margin:4px 0 12px">${quick}</div>
      <p class="mut" style="font-size:12.5px;text-align:center">${esc(t("src_" + x.source))}${x.mcc ? " · MCC " + esc(x.mcc) : ""}</p>`,
    bind: () => {
      $("pEdit").onclick = $("rwCat").onclick = $("rwNote").onclick = () => txEdit(id);
      if ($("rwRc")) $("rwRc").onclick = () => $("rcItems").classList.toggle("hidden");
      $("pMore").onclick = () => openSheet(`<h2>${esc(x.description || "")}</h2><button class="btn soft w" id="mDel" style="margin-top:10px;color:var(--red)">${t("delete")}</button>`, () =>
        confirmBtn($("mDel"), async () => { await sb.from("transactions").delete().eq("id", x.id); closeSheet(); closePage(); toast(t("deleted")); load(); }));
      if ($("mParents")) $("mParents").onclick = async () => { await sb.from("transactions").update({ kind: "income", category: "parents" }).eq("id", x.id); toast(t("saved")); load(); };
      if ($("mDebt")) $("mDebt").onclick = () => newDebtSheet(x);
      if ($("mRepay")) $("mRepay").onclick = () => repayPick(x);
      if ($("mFund")) $("mFund").onclick = async () => { let f = S.funds[0];
        if (!f) { const { data, error } = await sb.from("funds").insert({ owner: S.user.id, name: t("fund_default") }).select().single(); if (error) return toast(error.message); f = data; S.funds.push(f); }
        fundMoveSheet(f, "in", x); };
    },
  };
}
function txEdit(id) {
  const x = S.tx.find((y) => y.id === id); if (!x) return;
  const a = accById(x.account_id); const st = { kind: x.kind, cat: catKey(x.category) };
  const k = normName(x.description);
  const same = k ? S.tx.filter((y) => y.id !== x.id && normName(y.description) === k) : [];
  const items = Array.isArray(x.items) ? x.items : [];
  openSheet(`
    <div class="row" style="margin-bottom:10px">${logo(x.description, x.category, true)}<div style="flex:1"><input id="eTitle" value="${esc(x.description || "")}" style="font-weight:700;font-size:18px"></div></div>
    <div class="num" style="font-size:34px;font-weight:800;margin-bottom:6px">${x.amount > 0 ? "+" : "−"}${fmt(Math.abs(x.amount), x.currency)}</div>
    <div class="g card" style="padding:4px 14px">
      <div class="kv"><span>${t("date")}</span><span>${esc(fdate(x.occurred_at, { day: "numeric", month: "long", year: "numeric" }))}, ${esc(ftime(x.occurred_at))}</span></div>
      <div class="kv"><span>${t("account")}</span><span>${esc(a?.name || "—")}</span></div>
      <div class="kv"><span>${t("source")}</span><span>${esc(t("src_" + x.source))}</span></div>
      ${x.mcc ? `<div class="kv"><span>${t("mcc")}</span><span>${esc(x.mcc)}</span></div>` : ""}
      ${same.length ? `<div class="kv"><span>${t("history_here")}</span><span class="num">${esc(t("times", { n: same.length + 1, s: fmt0(-[x, ...same].filter((y) => y.kind === "expense").reduce((s, y) => s + uah(y.amount, y.currency), 0)) }))}</span></div>` : ""}
    </div>
    ${items.length ? `<details style="margin-bottom:10px"><summary class="mut">${t("receipt")}: ${items.length}</summary>${items.map((i) => `<div class="it"><span>${esc(i.name)}</span><span class="mut">${esc(catName(i.category))}</span><b class="num">${fmt(i.amount)}</b></div>`).join("")}</details>` : ""}
    ${S.fundMoves.find((m) => m.tx_id === x.id) ? `<button class="btn soft w" style="margin-bottom:10px" data-act="open-fund" data-id="${esc(S.fundMoves.find((m) => m.tx_id === x.id).fund_id)}">👨‍👩‍👧 ${esc(S.funds.find((f) => f.id === S.fundMoves.find((m) => m.tx_id === x.id).fund_id)?.name || t("funds"))}</button>` : x.debt_id ? `<button class="btn soft w" style="margin-bottom:10px" data-act="open-debt" data-id="${esc(x.debt_id)}">🤝 ${esc(S.debts.find((d) => d.id === x.debt_id)?.person || t("debts"))}</button>`
      : `<div class="chips" style="margin-bottom:10px">${x.amount > 0 ? `<button type="button" id="mFund">👨‍👩‍👧 ${t("mark_fund")}</button><button type="button" id="mParents">🎀 ${t("mark_parents")}</button><button type="button" id="mDebt">🤝 ${t("mark_debt")}</button>` : `<button type="button" id="mDebt">🤝 ${t("mark_debt")}</button>`}
        ${openDebts(x.amount < 0 ? "owe" : "owed").length ? `<button type="button" id="mRepay">↩️ ${t("mark_repay")}</button>` : ""}</div>`}
    <div class="seg g" id="kSeg">${[["expense", "expense"], ["income", "income1"], ["transfer", "transfer"]].map(([v, l]) => `<button type="button" data-k="${v}" class="${v === st.kind ? "on" : ""}">${t(l)}</button>`).join("")}</div>
    <div class="chips" id="kCats">${catChips(st.kind, st.cat)}</div>
    <label class="l" for="eNote">${t("comment")}</label><input id="eNote" value="${esc(x.note || "")}">
    ${x.description ? `<label class="check"><input type="checkbox" id="eRule"> ${esc(t("remember", { m: x.description.slice(0, 40) }))}</label>` : ""}
    <div class="row" style="margin-top:16px"><button class="btn pri" style="flex:1" id="eSave">${t("save")}</button><button class="btn soft" id="eDel" style="color:var(--red)">${t("delete")}</button></div>`,
  () => {
    bindKind(st);
    if ($("mParents")) $("mParents").onclick = async () => { await sb.from("transactions").update({ kind: "income", category: "parents" }).eq("id", x.id); closeSheet(); toast(t("saved")); load(); };
    if ($("mDebt")) $("mDebt").onclick = () => newDebtSheet(x);
    if ($("mFund")) $("mFund").onclick = async () => { let f = S.funds[0];
      if (!f) { const { data, error } = await sb.from("funds").insert({ owner: S.user.id, name: t("fund_default") }).select().single(); if (error) return toast(error.message); f = data; S.funds.push(f); }
      fundMoveSheet(f, "in", x); };
    if ($("mRepay")) $("mRepay").onclick = () => repayPick(x);
    $("eSave").onclick = async () => {
      const upd = { kind: st.kind, category: st.cat, note: $("eNote").value.trim() || null, description: $("eTitle").value.trim() || x.description };
      const { error } = await sb.from("transactions").update(upd).eq("id", x.id);
      if (error) return toast(error.message);
      if ($("eRule")?.checked) {
        const pattern = x.description.slice(0, 40);
        await sb.from("category_rules").insert({ owner: S.user.id, pattern, category: st.cat, kind: st.kind });
        await sb.from("transactions").update({ kind: st.kind, category: st.cat }).ilike("description", `%${pattern.replace(/[%_]/g, "")}%`);
      }
      closeSheet(); toast(t("saved")); load();
    };
    confirmBtn($("eDel"), async () => { await sb.from("transactions").delete().eq("id", x.id); closeSheet(); closePage(); toast(t("deleted")); load(); });
  });
}
function bindKind(st) {
  $("kSeg").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    st.kind = b.dataset.k; [...$("kSeg").children].forEach((y) => y.classList.toggle("on", y === b));
    const keys = keysFor(st.kind);
    if (!keys.includes(catTop(st.cat))) st.cat = keys[0];
    $("kCats").innerHTML = catChips(st.kind, st.cat);
    $("toWrap")?.classList.toggle("hidden", st.kind !== "transfer");
    st.onChange?.();
  };
  $("kCats").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.cat = b.dataset.c; $("kCats").innerHTML = catChips(st.kind, st.cat); st.onChange?.(); };
}

// Добавление операции (вручную, из голоса или чека)
function addSheet(pre = {}) {
  const accs = live().filter((a) => a.bank !== "jar");
  if (!accs.length) { toast(t("add_card")); UI.view = "more"; render(); return; }
  closeSheet(); openPage({ type: "new", pre });
  if (!pre.amount) setTimeout(() => $("nAmt")?.focus(), 80);
}
function newOpPage(pre) {
  const accs = live().filter((a) => a.bank !== "jar");
  const st = { kind: pre.kind || "expense", cat: pre.cat || (pre.kind === "income" ? "other_in" : "groceries") };
  const lastAcc = pre.account_id || store.get("lastAcc", accs[0].id);
  const now = new Date(), items = pre.items || [];
  const head = () => `${logo($("nTitle")?.value || pre.title || "", st.cat, true)}`;
  return {
    title: t("new_op"), right: [{ id: "pScan", icon: "scan" }],
    html: `<div class="seg g" id="kSeg">${[["expense", "expense"], ["income", "income1"], ["transfer", "transfer"]].map(([v, l]) => `<button type="button" data-k="${v}" class="${v === st.kind ? "on" : ""}">${t(l)}</button>`).join("")}</div>
      <section class="g card tx-head new"><div id="nLogo">${logo(pre.title || "", st.cat, true)}</div><div style="flex:1;min-width:0"><input id="nTitle" class="bare h" value="${esc(pre.title || "")}" placeholder="${esc(t("title"))}" autocomplete="off">
        <span id="nCatName">${esc(catName(st.cat))}</span></div>${items.length ? `<button class="rc-thumb" id="nRc" type="button">${ic("rcpt", 24)}<small>${items.length}</small></button>` : ""}</section>
      ${items.length ? `<div id="rcItems" class="g card hidden">${items.map((i) => `<div class="it"><span>${esc(i.name)}</span><span class="mut">${esc(catName(i.category))}</span><b class="num">${fmt(i.amount)}</b></div>`).join("")}</div>` : ""}
      <section class="g card rows">
        <div class="rw"><b>${t("amount")}</b><input id="nAmt" class="bare num r big" inputmode="decimal" placeholder="0,00" value="${pre.amount ? esc(pre.amount) : ""}"><select id="nCur" class="bare cur">${CURS.map((c) => opt(c, pre.currency || "UAH", SYM[c] || c)).join("")}</select></div>
        <div class="rw">${cic("calen", "sm")}<b>${t("date")}</b><input id="nDate" class="bare r" type="date" value="${esc(pre.date || ymd(now))}"><input id="nTime" class="bare r t" type="time" value="${pad(now.getHours())}:${pad(now.getMinutes())}"></div>
        <div class="rw" id="nCatRow" role="button"><span id="nCatIc">${cic(st.cat, "sm")}</span><b>${t("category")}</b><span class="pill" id="nCatPill">${catEmoji(st.cat)} ${esc(catName(st.cat))}</span><span class="chev">${ic("chev", 16)}</span></div>
        <div class="chips hidden" id="kCats" style="padding:4px 0 10px">${catChips(st.kind, st.cat)}</div>
        <div class="rw">${cic("card", "sm")}<b>${t("account")}</b><select id="nAcc" class="bare r">${accs.map((a) => opt(a.id, lastAcc, a.name)).join("")}</select></div>
        <div class="rw ${st.kind === "transfer" ? "" : "hidden"}" id="toWrap">${cic("own", "sm")}<b>${t("to_account")}</b><select id="nTo" class="bare r">${accs.map((a) => opt(a.id, "", a.name)).join("")}</select></div>
        <div class="rw col"><b>${t("comment_opt")}</b><input id="nNote" class="soft-in" placeholder="${esc(t("comment_ph"))}" autocomplete="off"></div>
      </section>
      <button class="btn pri w" style="margin:6px 0 20px" id="nSave">${ic("check", 18)} ${t("save")}</button>`,
    bind: () => {
      const sync = () => { $("nCatIc").innerHTML = cic(st.cat, "sm"); $("nCatName").textContent = catName(st.cat); $("nCatPill").textContent = `${catEmoji(st.cat)} ${catName(st.cat)}`; $("nLogo").innerHTML = head(); };
      st.onChange = sync; bindKind(st);
      $("nCatRow").onclick = () => $("kCats").classList.toggle("hidden");
      $("nTitle").onchange = sync;
      if ($("nRc")) $("nRc").onclick = () => $("rcItems").classList.toggle("hidden");
      $("pScan").onclick = () => { closePage(); pickPhoto(); };
      $("nSave").onclick = async () => {
        const v = Math.abs(num($("nAmt").value)); if (!v) return $("nAmt").focus();
        const acc = accById($("nAcc").value), cur = $("nCur").value;
        const when = new Date(`${$("nDate").value || todayStr()}T${$("nTime").value || "12:00"}`).toISOString();
        const title = $("nTitle").value.trim(), note = $("nNote").value.trim() || null;
        const base = { owner: S.user.id, source: "manual", occurred_at: when, note };
        let rows;
        if (st.kind === "transfer") {
          const to = accById($("nTo").value); if (!to || to.id === acc.id) return toast(t("to_account"));
          const toAmt = to.currency === cur ? v : Math.round((uah(v, cur) / (rate(to.currency) || 1)) * 100) / 100;
          rows = [{ ...base, account_id: acc.id, amount: -v, currency: cur, kind: "transfer", category: "own", description: title || `→ ${to.name}` },
            { ...base, account_id: to.id, amount: toAmt, currency: to.currency, kind: "transfer", category: "own", description: title || `← ${acc.name}` }];
        } else rows = [{ ...base, account_id: acc.id, amount: st.kind === "income" ? v : -v, currency: cur, kind: st.kind, category: st.cat, description: title || catName(st.cat), items: pre.items || null }];
        const { error } = await sb.from("transactions").insert(rows);
        if (error) return toast(error.message);
        store.set("lastAcc", acc.id); closePage(); toast(t("saved")); load();
      };
    },
  };
}

// Голосовой ввод: распознаём фразу и открываем заполненную форму
function parsePhrase(text) {
  const s = " " + text.toLowerCase().replace(/(\d)\s+(\d{3})\b/g, "$1$2") + " ";
  const m = s.match(/(\d+(?:[.,]\d{1,2})?)/);
  const out = { amount: m ? m[1].replace(",", ".") : "", currency: "UAH", kind: "expense" };
  if (/долар|доллар|\$|usd/.test(s)) out.currency = "USD"; else if (/євро|евро|€|eur/.test(s)) out.currency = "EUR";
  else if (/злот|pln/.test(s)) out.currency = "PLN"; else if (/фунт|gbp|£/.test(s)) out.currency = "GBP";
  if (/отримал|получил|зарплат|стипенд|дохід|доход|прийшл|пришл|заробил|заробил/.test(s)) out.kind = "income";
  const d = new Date(); if (/позавчор|позавчер/.test(s)) d.setDate(d.getDate() - 2); else if (/вчор|вчер/.test(s)) d.setDate(d.getDate() - 1);
  out.date = ymd(d);
  const accs = live().filter((a) => a.bank !== "jar");
  const pick = (f) => accs.filter(f).sort((a, b) => (a.currency === out.currency ? -1 : 0) - (b.currency === out.currency ? -1 : 0))[0];
  if (/моно|monobank|mono/.test(s)) out.account_id = pick((a) => a.bank === "mono")?.id;
  else if (/приват|privat/.test(s)) out.account_id = pick((a) => a.bank === "privat")?.id;
  else if (/готівк|наличн|кеш|cash/.test(s)) out.account_id = pick((a) => a.bank === "cash")?.id;
  const mm = text.match(/(?:^|\s)(?:в|у|во|in)\s+([A-ZА-ЯІЇЄҐ][\w'’&.\-А-Яа-яІіЇїЄєҐґ]*(?:\s+[A-ZА-ЯІЇЄҐ][\w'’&.\-А-Яа-яІіЇїЄєҐґ]*)?)/);
  out.title = mm ? mm[1] : "";
  const WORDS = [[/продукт/, "groceries"], [/кав[аиу]|кофе|кафе|ресторан|обід|обед|вечер[яю]/, "cafe"], [/таксі|такси|метро|автобус|проїзд|проезд|бензин/, "transport"],
    [/аптек|ліки|лекарств/, "health"], [/одяг|одежд|взутт|обув/, "clothes"], [/подарун|подарок|квіт|цвет/, "gifts"], [/кіно|кино|розваг|развлеч/, "fun"]];
  const r = categorize({ text: out.title + " " + text, amount: out.kind === "income" ? 1 : -1 }, S.rules);
  out.cat = r.category;
  if (out.kind === "expense" && r.category === "other") for (const [re, c] of WORDS) if (re.test(s)) { out.cat = c; break; }
  if (!out.title && out.cat !== "other") out.title = catName(out.cat);
  return out;
}
// ШІ розбирає фразу (сума, валюта, магазин, категорія, дата, картка); якщо не вийшло — локальний розбір
async function aiPhrase(text) {
  const accs = live().filter((a) => a.bank !== "jar");
  const list = (kind) => keysFor(kind).flatMap((c) => [c, ...subsOf(c).map((s) => s.key)]).map((key) => ({ key, name: catName(key) }));
  const { data, error } = await sb.functions.invoke("receipt", { body: { text, today: todayStr(), cats: { expense: list("expense"), income: list("income") },
    accounts: accs.map((a) => ({ id: a.id, name: a.name, bank: a.bank, currency: a.currency })) } });
  if (error || !data || !Number(data.amount)) return null;
  const kind = data.kind === "income" ? "income" : "expense";
  const cat = keysFor(kind).includes(catTop(data.category)) && CATS_OK(data.category) ? data.category : null;
  const local = parsePhrase(text);
  return { amount: String(Math.abs(Number(data.amount))), currency: CURS.includes(data.currency) ? data.currency : "UAH", kind,
    title: data.merchant || local.title, cat: cat || local.cat, date: /^\d{4}-\d{2}-\d{2}$/.test(data.date || "") ? data.date : local.date,
    account_id: accs.some((a) => a.id === data.account_id) ? data.account_id : local.account_id };
}
const CATS_OK = (k) => catKey(k) === k;
function voiceSheet() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  openSheet(`<h2>${t("voice_title")}</h2><p class="mut" style="margin:4px 0 0">${t("voice_hint")}</p>
    ${SR ? `<button class="mic" id="vMic" aria-label="${t("listen")}">${ic("mic", 40)}</button><p class="mut" style="text-align:center;margin:0" id="vState">${t("listen")}</p>` : ""}
    <textarea id="vText" rows="3" style="margin-top:12px" placeholder="${esc(t("voice_hint"))}"></textarea>
    <button class="btn pri w" style="margin-top:12px" id="vGo">${t("recognize")}</button>`, () => {
    if (SR) {
      let rec = null;
      $("vMic").onclick = () => {
        if (rec) { rec.stop(); return; }
        rec = new SR(); rec.lang = getLang() === "uk" ? "uk-UA" : "ru-RU"; rec.interimResults = true;
        rec.onresult = (e) => { $("vText").value = [...e.results].map((r) => r[0].transcript).join(" "); };
        rec.onend = () => { rec = null; $("vMic")?.classList.remove("on"); if ($("vState")) $("vState").textContent = t("listen"); if ($("vText")?.value.trim()) $("vGo").click(); };
        rec.onerror = () => {};
        try { rec.start(); $("vMic").classList.add("on"); $("vState").textContent = t("listening"); } catch { rec = null; }
      };
    }
    $("vGo").onclick = async () => {
      const txt = $("vText").value.trim(); if (!txt) return $("vText").focus();
      $("vGo").disabled = true; $("vGo").textContent = t("scan_wait");
      addSheet(await aiPhrase(txt).catch(() => null) || parsePhrase(txt));
    };
  });
}

// Конвертер валют
function convSheet() {
  const r = S.rates;
  const st = store.get("conv", { a: "USD", b: "UAH", v: "100" });
  openSheet(`<h2>${t("conv")}</h2>
    <div class="grid2" style="grid-template-columns:110px minmax(0,1fr);margin-top:12px"><select id="cA">${CURS.map((c) => opt(c, st.a, c)).join("")}</select><input id="cV" class="amt" inputmode="decimal" value="${esc(st.v)}"></div>
    <div style="text-align:center;margin:6px 0"><button class="iconbtn g" id="cSwap" style="margin:auto" aria-label="swap">${ic("swap")}</button></div>
    <div class="grid2" style="grid-template-columns:110px minmax(0,1fr)"><select id="cB">${CURS.map((c) => opt(c, st.b, c)).join("")}</select><div class="amt num" id="cR" style="display:flex;align-items:center;padding:0 14px"></div></div>
    <div class="g card" style="margin-top:14px;padding:6px 14px" id="cInfo"></div>`, () => {
    const calc = () => {
      const a = $("cA").value, b = $("cB").value, v = num($("cV").value);
      const ra = rate(a), rb = rate(b);
      $("cR").textContent = ra && rb ? "≈ " + fmt(v * ra / rb, b) : "—";
      store.set("conv", { a, b, v: $("cV").value });
      const rows = ["USD", "EUR", "PLN", "GBP"].map((c) => { const x = r?.rates?.[c] || {}; return `<div class="kv"><span>${c}</span><span class="num">${x.buy ? `${t("buy")} ${x.buy.toFixed(2)} · ${t("sell")} ${x.sell.toFixed(2)}` : x.cross ? "≈ " + x.cross.toFixed(2) : ""}${x.nbu ? ` · ${t("nbu")} ${x.nbu.toFixed(2)}` : ""}</span></div>`; }).join("");
      $("cInfo").innerHTML = r ? rows + `<p class="mut" style="margin:8px 0">${esc(t("rate_upd", { t: fdate(r.updated, { day: "numeric", month: "short" }) + " " + ftime(r.updated), s: (r.sources || []).join(", ") }))}</p>` : `<p class="mut">…</p>`;
    };
    ["cA", "cB"].forEach((i) => ($(i).onchange = calc)); $("cV").oninput = calc;
    $("cSwap").onclick = () => { const a = $("cA").value; $("cA").value = $("cB").value; $("cB").value = a; calc(); };
    calc();
  });
}

// «Можу собі дозволити?»
function affordSheet() {
  openSheet(`<h2>✨ ${t("afford_title")}</h2><input id="aV" class="amt" inputmode="decimal" placeholder="${esc(t("afford_ph"))}" style="margin-top:12px">
    <div class="chips" style="margin-top:8px" id="aQuick">${[500, 1000, 2500, 5000].map((v) => `<button data-v="${v}">${fmt0(v)}</button>`).join("")}</div>
    <button class="btn pri w" style="margin-top:12px" id="aGo">${t("check")}</button><div id="aOut"></div>`, () => {
    $("aQuick").onclick = (e) => { const b = e.target.closest("button"); if (b) { $("aV").value = b.dataset.v; $("aGo").click(); } };
    $("aGo").onclick = () => {
      const v = num($("aV").value); if (!v) return $("aV").focus();
      const b = budgetCalc();
      let avail, verdict, why = [];
      if (b.budget > 0) {
        avail = b.availMonth;
        const dailyAfter = Math.max(0, (avail - v) / b.daysLeft), dailyNow = Math.max(0, avail / b.daysLeft);
        if (v <= avail * 0.5 && dailyAfter >= dailyNow * 0.6) verdict = "yes"; else if (v <= avail) verdict = "wait"; else verdict = "no";
        why.push(["📉", t("daily_after", { a: fmt0(dailyAfter), b: fmt0(dailyNow) })]);
        why.push(["🧮", t("pct_budget", { p: Math.round(v / b.budget * 100) })]);
      } else { // без бюджета смотрим на свободные деньги на картах
        const free = bankAccs().reduce((s, a) => s + uah(balance(a), a.currency), 0) - b.subsLeft - b.saveLeft;
        avail = free; verdict = v <= free * 0.3 ? "yes" : v <= free * 0.7 ? "wait" : "no";
      }
      why.unshift(["💰", `${t("left_after")}: ${fmt0(avail - v)}`]);
      if (avail - v < 0) why.push(["⚠️", t("over_by", { a: fmt0(v - avail) })]);
      why.push(["🛡️", t("reserves_safe")]);
      $("aOut").innerHTML = `<div class="verdict ${verdict}"><span style="font-size:26px">${verdict === "yes" ? "✅" : verdict === "wait" ? "⏳" : "✋"}</span><div><b>${t("a_" + verdict)}</b></div></div>
        ${why.map(([e, s]) => `<div class="ins"><span class="e">${e}</span><span>${esc(s)}</span></div>`).join("")}`;
    };
    setTimeout(() => $("aV")?.focus(), 60);
  });
}

function availInfo() {
  const b = budgetCalc();
  openSheet(`<h2>✨ ${t("avail_today")}</h2><div class="g card" style="padding:4px 14px;margin-top:10px">
    <div class="kv"><span>${t("budget")}</span><b class="num">${fmt0(b.budget)}</b></div>
    <div class="kv"><span>${t("spent")}</span><b class="num">− ${fmt0(b.spent)}</b></div>
    <div class="kv"><span>${t("subs")}</span><b class="num">− ${fmt0(b.subsLeft)}</b></div>
    <div class="kv"><span>${t("savings_plan")}</span><b class="num">− ${fmt0(b.saveLeft)}</b></div>
    <div class="kv"><span>${t("avail_month")}</span><b class="num">${fmt0(b.availMonth)}</b></div>
    <div class="kv"><span>${t("daily_lim", { a: "" })}</span><b class="num">${fmt0(b.dailyLimit)} × ${b.daysLeft}</b></div></div>`);
}
// ---------- План накопичень (у розділі «Гроші») ----------
function planCard() {
  const goal = Number(S.settings.savings_plan || 0), saved = savedThisMonth(), p = savingsPlan();
  const month = new Date().toLocaleDateString(locale(), { month: "long" });
  const moves = savedMoves().slice(0, 4);
  return `<section class="g card appear plan-card">
    <div class="list-h"><div><h2>🐷 ${t("plan")}</h2><div class="mut" style="font-size:13px">${esc(t("plan_month", { m: month }))}</div></div><button class="link" data-act="plan">${t("edit")} ${ic("chev", 16)}</button></div>
    ${goal ? `<div class="between" style="margin-top:8px"><span class="num" style="font-size:26px;font-weight:700">${fmt0(saved)}</span><span class="mut num">${t("of")} ${fmt0(goal)}</span></div>
      <div class="bar ${saved >= goal ? "done" : ""}" style="margin:8px 0 4px"><i style="width:${Math.min(100, goal ? saved / goal * 100 : 0)}%"></i></div>
      <div class="mut" style="font-size:13px">${saved >= goal ? t("plan_done") : t("plan_left", { a: fmt0(goal - saved) })}</div>`
      : p ? `<p class="mut" style="margin:6px 0 8px;font-size:13.5px">${t("plan_pick")}</p><div class="plan3">${[["min", "p-min", "p_min"], ["want", "p-want", "p_want"], ["max", "p-max", "p_max"]].map(([k, c, l]) => `<div class="${c}" data-act="plan-set" data-v="${p[k]}" role="button"><small>${t(l)}</small><b class="num">${fmt0(p[k])}</b></div>`).join("")}</div>`
      : `<p class="mut">${t("no_data")}</p>`}
    <button class="btn pri w" style="margin-top:12px" data-act="put-aside">＋ ${t("put_aside")}</button>
    ${moves.length ? `<div style="margin-top:8px">${moves.map((x) => `<div class="op" data-tx="${esc(x.id)}" style="padding:7px 0">${(() => { const ac = accById(x.account_id) || {}; return ac.bank === "jar" ? cic("savings") : ac.bank === "cash" ? resIcon(ac) : BANKLOGO[ac.bank] || cic("card"); })()}<div class="t"><b>${esc(accById(x.account_id)?.name || "")}</b><span>${esc(fdate(x.occurred_at, { day: "numeric", month: "short" }))}${x.note ? " · " + esc(x.note) : ""}</span></div><div class="s num plus">+${fmt(x.amount, x.currency, 0)}</div></div>`).join("")}</div>` : ""}
  </section>`;
}
// Відкласти: куди (готівка, валютна картка, банка, конверт), скільки, звідки
function putAsideSheet() {
  const ids = saveAccIds();
  const dests = live().filter((a) => ids.has(a.id));
  const others = live().filter((a) => !ids.has(a.id) && a.bank !== "jar");
  const last = store.get("putTo", dests[0]?.id || "");
  const synced = (a) => a && (a.bank === "mono" || a.bank === "jar" || a.synced_at || (a.bank === "privat"));
  openSheet(`<h2>🐷 ${t("put_aside")}</h2>
    <label class="l" for="pTo">${t("put_where")}</label><select id="pTo">${dests.map((a) => opt(a.id, last, `${a.name} · ${a.currency}`)).join("")}</select>
    <p class="mut" style="font-size:12.5px;margin:6px 0 0" id="pHint"></p>
    <div id="pForm">
      <div class="grid2"><div><label class="l" for="pUah">${t("put_uah")}</label><input id="pUah" class="num" inputmode="decimal" placeholder="500"></div>
        <div id="pFxW"><label class="l" for="pFx" id="pFxL"></label><input id="pFx" class="num" inputmode="decimal"></div></div>
      <label class="l" for="pFrom">${t("from")}</label><select id="pFrom"><option value="">${esc(t("put_none_from"))}</option>${others.map((a) => opt(a.id, "", a.name)).join("")}</select>
      <label class="l" for="pNote">${t("comment")}</label><input id="pNote" placeholder="${esc(t("put_note_ph"))}">
      <button class="btn pri w" style="margin-top:14px" id="pGo">${t("save")}</button></div>
    <details style="margin-top:14px"><summary class="mut">${t("save_accs_t")}</summary><p class="mut" style="font-size:12.5px">${t("save_accs_hint")}</p>
      ${live().map((a) => `<label class="check" style="margin:4px 0"><input type="checkbox" class="sa" value="${esc(a.id)}" ${ids.has(a.id) ? "checked" : ""}> ${esc(a.name)} <span class="mut" style="margin-left:auto">${esc(a.currency)}</span></label>`).join("")}
      <button class="btn soft w" style="margin-top:8px" id="saGo">${t("save")}</button></details>`, () => {
    const upd = () => {
      const d = accById($("pTo").value); if (!d) return;
      $("pFxW").classList.toggle("hidden", d.currency === "UAH"); $("pFxL").textContent = `${t("put_got")}, ${d.currency}`;
      const bank = synced(d) && d.bank !== "cash";
      $("pHint").textContent = bank ? t("put_bank_hint") : "";
      $("pForm").classList.toggle("hidden", bank);
    };
    const conv = () => { const d = accById($("pTo").value); if (d && d.currency !== "UAH") $("pFx").value = Math.round(num($("pUah").value) / (rate(d.currency) || 1) * 100) / 100 || ""; };
    $("pTo").onchange = () => { upd(); conv(); }; $("pUah").oninput = conv;
    $("pFx").oninput = () => { const d = accById($("pTo").value); if (d) $("pUah").value = Math.round(num($("pFx").value) * (rate(d.currency) || 1)) || ""; };
    upd();
    $("pGo").onclick = async () => {
      const d = accById($("pTo").value), v = num($("pUah").value); if (!d || !(v > 0)) return $("pUah").focus();
      const amt = d.currency === "UAH" ? v : num($("pFx").value) || Math.round(v / (rate(d.currency) || 1) * 100) / 100;
      const note = $("pNote").value.trim() || null, base = { owner: S.user.id, source: "manual", occurred_at: new Date().toISOString(), note, kind: "transfer", category: "savings" };
      const rows = [{ ...base, account_id: d.id, amount: amt, currency: d.currency, description: t("put_aside") }];
      const from = accById($("pFrom").value);
      if (from) rows.push({ ...base, account_id: from.id, amount: -(from.currency === "UAH" ? v : Math.round(v / (rate(from.currency) || 1) * 100) / 100), currency: from.currency, description: `→ ${d.name}` });
      const { error } = await sb.from("transactions").insert(rows); if (error) return toast(error.message);
      store.set("putTo", d.id); closeSheet(); toast("🐷 " + t("saved")); load();
    };
    $("saGo").onclick = async () => { await saveSettings({ save_accs: [...document.querySelectorAll(".sa:checked")].map((i) => i.value) }); toast(t("saved")); closeSheet(); render(); };
  });
}
function planSheet() {
  const p = savingsPlan();
  openSheet(`<h2>🐷 ${t("plan")}</h2>
    ${p ? `<p class="mut">${esc(t("plan_note", { i: fmt0(p.inc), e: fmt0(p.exp) }))}</p>
      <div class="plan3">${[["min", "p-min", "p_min"], ["want", "p-want", "p_want"], ["max", "p-max", "p_max"]].map(([k, c, l]) => `<div class="${c}" data-plan="${p[k]}" role="button"><small>${t(l)}</small><b class="num">${fmt0(p[k])}</b></div>`).join("")}</div>`
      : `<p class="mut">${t("no_data")}</p>`}
    <label class="l" for="spV">${t("savings_plan")}</label><input id="spV" inputmode="decimal" value="${esc(S.settings.savings_plan || (p ? p.want : ""))}">
    <button class="btn pri w" style="margin-top:12px" id="spGo">${t("apply_plan")}</button>`, () => {
    document.querySelectorAll("[data-plan]").forEach((d) => (d.onclick = () => ($("spV").value = d.dataset.plan)));
    $("spGo").onclick = async () => { await saveSettings({ savings_plan: Math.max(0, num($("spV").value)) }); closeSheet(); toast(t("saved")); render(); };
  });
}

function simpleSheet(title, field, val, save, type = "decimal") {
  openSheet(`<h2>${esc(title)}</h2><input id="sV" ${type === "decimal" ? 'inputmode="decimal"' : ""} value="${esc(val ?? "")}" style="margin-top:12px">
    <button class="btn pri w" style="margin-top:12px" id="sGo">${t("save")}</button>`, () => {
    $("sGo").onclick = async () => { await save($("sV").value); closeSheet(); toast(t("saved")); render(); };
    setTimeout(() => $("sV")?.focus(), 60);
  });
}

// Подписка: добавить / изменить
function subSheet(sub = null, pre = {}) {
  const s = sub || { name: pre.name || "", amount: pre.amount || "", currency: pre.currency || "UAH", period: pre.period || "month", next_date: pre.next_date || todayStr(), account_id: pre.account_id || "", category: "subscriptions", note: "" };
  const accs = live().filter((a) => a.bank !== "jar");
  const hist = sub?.pattern ? S.tx.filter((x) => normName(x.description) === sub.pattern).slice(0, 6) : [];
  openSheet(`<div class="row" style="margin-bottom:8px">${logo(s.name, "subscriptions", true)}<h2 style="flex:1">${esc(s.name || t("add_sub"))}</h2></div>
    <label class="l" for="uN">${t("title")}</label><input id="uN" value="${esc(s.name)}">
    <div class="grid2" style="grid-template-columns:minmax(0,1fr) 96px"><div><label class="l" for="uA">${t("amount")}</label><input id="uA" inputmode="decimal" value="${esc(s.amount)}"></div>
      <div><label class="l" for="uC">${t("currency")}</label><select id="uC">${CURS.map((c) => opt(c, s.currency, c)).join("")}</select></div></div>
    <div class="grid2"><div><label class="l" for="uD">${t("next_charge", { d: "" }).replace(/:\s*$/, "")}</label><input id="uD" type="date" value="${esc(s.next_date || "")}"></div>
      <div><label class="l" for="uP">${t("period")}</label><select id="uP">${opt("week", s.period, t("p_week"))}${opt("month", s.period, t("p_month"))}${opt("year", s.period, t("p_year"))}</select></div></div>
    <label class="l" for="uAcc">${t("account")}</label><select id="uAcc">${opt("", s.account_id || "", "—")}${accs.map((a) => opt(a.id, s.account_id || "", a.name)).join("")}</select>
    <label class="l" for="uNote">${t("comment")}</label><input id="uNote" value="${esc(s.note || "")}">
    ${hist.length ? `<label class="l">${t("history_here")}</label>${hist.map((x) => `<div class="kv"><span>${esc(fdate(x.occurred_at))}</span><span class="num">${fmt(Math.abs(x.amount), x.currency)}</span></div>`).join("")}` : ""}
    ${sub ? `<button class="btn soft w" style="margin-top:14px" id="uCal">📅 ${t("rem_cal")}</button>` : ""}
    <div class="row" style="margin-top:16px"><button class="btn pri" style="flex:1" id="uSave">${t("save")}</button>
    ${sub ? `<button class="btn soft" id="uArch">${sub.status === "archived" ? "↺" : t("archive")}</button><button class="btn soft" id="uDel" style="color:var(--red)">${ic("x", 18)}</button>` : ""}</div>`, () => {
    $("uSave").onclick = async () => {
      const row = { name: $("uN").value.trim(), amount: Math.abs(num($("uA").value)), currency: $("uC").value, next_date: $("uD").value || null, period: $("uP").value,
        account_id: $("uAcc").value || null, note: $("uNote").value.trim() || null };
      if (!row.name) return $("uN").focus(); if (!row.amount) return $("uA").focus();
      const q = sub ? sb.from("subscriptions").update(row).eq("id", sub.id)
        : sb.from("subscriptions").insert({ ...row, owner: S.user.id, pattern: pre.pattern || normName(row.name), category: pre.category || "subscriptions", status: "active" });
      const { error } = await q; if (error) return toast(error.message);
      closeSheet(); toast(t("saved")); load();
    };
    if (sub) {
      $("uCal").onclick = () => addToCalendar({ ...sub, remind_days: 1 });
      $("uArch").onclick = async () => { await sb.from("subscriptions").update({ status: sub.status === "archived" ? "active" : "archived" }).eq("id", sub.id); closeSheet(); load(); };
      confirmBtn($("uDel"), async () => { await sb.from("subscriptions").delete().eq("id", sub.id); closeSheet(); toast(t("deleted")); load(); });
    }
  });
}

// Карта (Приват / другая): изменить
function accSheet(id) {
  const a = id ? accById(id) : { bank: "privat", name: "", currency: "UAH", opening_balance: 0, applepay_name: "" };
  const isMono = a.bank === "mono" || a.bank === "jar";
  openSheet(`<h2>${esc(a.name || t("add_card"))}</h2>
    <label class="l" for="aN">${t("title")}</label><input id="aN" value="${esc(a.name)}">
    ${isMono ? "" : `<div class="grid2"><div><label class="l" for="aB">Банк</label><select id="aB">${opt("privat", a.bank, "PrivatBank")}${opt("other", a.bank, "Інший / Другой")}</select></div>
      <div><label class="l" for="aC">${t("currency")}</label><select id="aC">${CURS.map((c) => opt(c, a.currency, c)).join("")}</select></div></div>
      <label class="l" for="aNow">${t("opening")}</label><input id="aNow" inputmode="decimal" value="${id ? esc(Math.round(balance(a) * 100) / 100) : ""}">
      <label class="l" for="aW">${t("wallet_name")}</label><input id="aW" value="${esc(a.applepay_name || "")}" placeholder="Mastercard PrivatBank">
      <label class="l" for="aM">${t("card_mask")}</label><input id="aM" value="${esc(a.card_mask || "")}" placeholder="5*50">`}
    ${id ? `<label class="check"><input type="checkbox" id="aH" ${a.archived ? "checked" : ""}> ${t("hide_card")}</label>` : ""}
    <div class="row" style="margin-top:16px"><button class="btn pri" style="flex:1" id="aS">${t("save")}</button>${id && !isMono ? `<button class="btn soft" id="aD" style="color:var(--red)">${t("delete")}</button>` : ""}</div>`, () => {
    $("aS").onclick = async () => {
      const name = $("aN").value.trim(); if (!name) return $("aN").focus();
      const row = { name, archived: $("aH")?.checked ?? false };
      if (!isMono) {
        Object.assign(row, { bank: $("aB").value, currency: $("aC").value, applepay_name: $("aW").value.trim() || null, card_mask: $("aM").value.trim() || null });
        const sum = id ? S.tx.filter((x) => x.account_id === id).reduce((s, x) => s + Number(x.amount), 0) : 0;
        row.opening_balance = num($("aNow").value) - sum;
      }
      const { error } = await (id ? sb.from("accounts").update(row).eq("id", id) : sb.from("accounts").insert({ ...row, owner: S.user.id }));
      if (error) return toast(error.message); closeSheet(); toast(t("saved")); load();
    };
    if ($("aD")) confirmBtn($("aD"), async () => { await sb.from("accounts").delete().eq("id", id); closeSheet(); load(); });
  });
}

// Резерв наличных: создать / изменить / пополнить / снять / переместить
// ---------- сторінка резерву ----------
const resDebts = (a) => S.debts.filter((d) => d.account_id === a.id);
const resDebtLeft = (a) => resDebts(a).filter((d) => !d.closed_at).reduce((s, d) => s + debtLeft(d), 0);
function resPage(id) {
  const a = accById(id); if (!a) return null;
  const left = resDebtLeft(a);
  const hist = S.tx.filter((x) => x.account_id === id).map((x) => {
    const debt = catKey(x.category) === "debt";
    const kind = x.amount > 0 ? (debt ? "ret" : "add") : x.kind === "expense" ? "spend" : "take";
    const title = x.amount > 0 ? (debt ? t("h_ret") : t("h_add")) : x.kind === "expense" ? catName(x.category) : debt ? t("h_take_ret") : t("h_take");
    return histRow(kind, title, x.occurred_at, x.note || (x.kind === "expense" ? "" : x.description), Number(x.amount), x.currency, `data-tx="${esc(x.id)}"`);
  }).join("");
  const details = [a.description && kv(t("description"), esc(a.description)), kv(t("currency"), esc(a.currency)),
    a.target && kv(t("target"), `${fmt0(a.target, a.currency)} · ${Math.round(Math.min(1, balance(a) / a.target) * 100)}%`),
    left && kv(t("fund_debt"), `<b class="num">${fmt(left, a.currency)}</b>`),
    kv("🛡️ " + t("protected"), a.is_protected ? "✓" : "—"), kv(t("created"), esc(fdate(a.created_at, { day: "numeric", month: "long", year: "numeric" })))].filter(Boolean).join("");
  return {
    title: t("reserve1"), right: [{ id: "pEdit", icon: "pencil" }, { id: "pMore", icon: "dots" }],
    html: walletHtml({ icon: resIcon(a).replace('class="cic', 'class="cic lg round'), name: a.name,
      sub: left ? t("fund_owe", { a: fmt0(left, a.currency) }) : a.description || (a.is_protected ? t("protected") : t("reserve1")),
      amount: fmt(balance(a), a.currency),
      actions: [{ id: "aIn", icon: "plus", label: t("a_add") }, { id: "aOut", icon: "minus", label: t("a_take") }, { id: "aRet", icon: "swap2", label: t("a_ret") }],
      history: hist, details }),
    bind: () => {
      bindWallet();
      $("aIn").onclick = () => resMoveSheet(a, "in"); $("aOut").onclick = () => resMoveSheet(a, "out"); $("aRet").onclick = () => resMoveSheet(a, "ret");
      $("pEdit").onclick = () => editReserve(a);
      $("pMore").onclick = () => openSheet(`<h2>${esc(a.name)}</h2>
        <button class="btn soft w" id="mMove" style="margin-top:10px">${t("move")}</button><button class="btn soft w" id="mEdit" style="margin-top:8px">${t("edit")}</button>`, () => {
        $("mMove").onclick = () => resMoveSheet(a, "move"); $("mEdit").onclick = () => editReserve(a); });
    },
  };
}
// Поповнити / Взяти / Повернути / Перекласти
function resMoveSheet(a, mode) {
  const others = live().filter((x) => x.id !== a.id && x.bank !== "jar");
  const left = resDebtLeft(a);
  const st = { cat: "groceries", ret: false };
  const title = { in: t("a_add"), out: t("a_take"), ret: t("a_ret"), move: t("move") }[mode];
  openSheet(`<h2>${title} · ${esc(a.name)}</h2>
    <input id="rV" class="amt" inputmode="decimal" placeholder="0 ${esc(SYM[a.currency] || a.currency)}" value="${mode === "ret" && left ? Math.round(left * 100) / 100 : ""}">
    ${mode === "in" || mode === "ret" ? `<label class="l" for="rSrc">${t("from")}</label><select id="rSrc">${opt("", "", t("just_add"))}${others.map((o) => opt(o.id, "", t("from_card") + ": " + o.name)).join("")}</select>` : ""}
    ${mode === "out" ? `<label class="l" for="rDst">${t("where")}</label><select id="rDst">${opt("spend", "", t("spend_cash"))}${others.map((o) => opt(o.id, "", t("to_card") + ": " + o.name)).join("")}</select>
      <div id="rCatW"><label class="l">${t("category")}</label><div class="chips" id="rCats">${catChips("expense", "groceries")}</div></div>
      <label class="check"><input type="checkbox" id="rRet"> ↩ ${t("take_ret")}</label>` : ""}
    ${mode === "move" ? `<label class="l" for="rDst">${t("where")}</label><select id="rDst">${others.map((o) => opt(o.id, "", o.name)).join("")}</select>` : ""}
    ${mode === "ret" && !left ? `<p class="mut" style="font-size:13px">${t("no_res_debt")}</p>` : ""}
    <label class="l" for="rNote">${t("comment")}</label><input id="rNote" placeholder="${esc(mode === "out" ? t("fm_purpose_ph") : "")}">
    <button class="btn pri w" style="margin-top:14px" id="rGo">${t("save")}</button>`, () => {
    if ($("rCats")) $("rCats").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.cat = b.dataset.c; $("rCats").innerHTML = catChips("expense", st.cat); };
    if ($("rDst") && mode === "out") $("rDst").onchange = () => $("rCatW").classList.toggle("hidden", $("rDst").value !== "spend");
    $("rGo").onclick = async () => {
      const v = Math.abs(num($("rV").value)); if (!v) return $("rV").focus();
      const note = $("rNote").value.trim() || null;
      const base = { owner: S.user.id, source: "manual", occurred_at: new Date().toISOString(), note };
      const conv = (val, fc, tc) => (fc === tc ? val : Math.round((uah(val, fc) / (rate(tc) || 1)) * 100) / 100);
      const cat = (mode === "out" && $("rRet")?.checked) || mode === "ret" ? "debt" : "own";
      const pair = (from, to) => [
        { ...base, account_id: from.id, amount: -(from.id === a.id ? v : conv(v, a.currency, from.currency)), currency: from.currency, kind: "transfer", category: cat, description: `→ ${to.name}` },
        { ...base, account_id: to.id, amount: to.id === a.id ? v : conv(v, a.currency, to.currency), currency: to.currency, kind: "transfer", category: cat === "debt" ? "debt" : "own", description: `← ${from.name}` }];
      let rows, debtId = null;
      if (mode === "out" && $("rRet").checked) { // борг перед резервом
        const { data, error } = await sb.from("debts").insert({ owner: S.user.id, person: a.name, direction: "owe", amount: v, currency: a.currency, note, account_id: a.id }).select().single();
        if (error) return toast(error.message); debtId = data.id;
      }
      if (mode === "in" || mode === "ret") { const src = accById($("rSrc").value); rows = src ? pair(src, a) : [{ ...base, account_id: a.id, amount: v, currency: a.currency, kind: "transfer", category: cat, description: mode === "ret" ? t("h_ret") : t("topup") }]; }
      else if (mode === "out" && $("rDst").value === "spend") rows = [{ ...base, account_id: a.id, amount: -v, currency: a.currency, kind: "expense", category: st.cat, description: note || catName(st.cat) }];
      else rows = pair(a, accById($("rDst").value));
      if (debtId) rows = rows.map((r) => ({ ...r, debt_id: debtId }));
      const { data: ins, error } = await sb.from("transactions").insert(rows).select("id, account_id"); if (error) return toast(error.message);
      if (mode === "ret") { // розподіляємо повернення по відкритих боргах резерву, від старших
        let restV = v; const txId = (ins || []).find((r) => r.account_id === a.id)?.id || null;
        for (const d of resDebts(a).filter((x) => !x.closed_at).sort((x, y) => new Date(x.created_at) - new Date(y.created_at))) {
          if (restV <= 0) break; const part = Math.min(restV, debtLeft(d)); if (part <= 0) continue;
          await sb.from("debt_moves").insert({ owner: S.user.id, debt_id: d.id, amount: part, tx_id: txId }); await closeIfPaid(d.id); restV -= part;
        }
      }
      closeSheet(); toast(t("saved")); load();
    };
  });
}
function reserveSheet(id) {
  if (id) return openPage({ type: "res", id });
  const a = id ? accById(id) : { name: "", currency: "USD", target: "", description: "", is_protected: false };
  if (!id) {
    openSheet(`<h2>${t("add_reserve")}</h2>
      <label class="l" for="rN">${t("reserve_name")}</label><input id="rN" placeholder="Недоторканний запас">
      <div class="grid2"><div><label class="l" for="rC">${t("currency")}</label><select id="rC">${CURS.map((c) => opt(c, "UAH", c)).join("")}</select></div>
        <div><label class="l" for="rS">${t("start_balance")}</label><input id="rS" inputmode="decimal"></div></div>
      <label class="l" for="rT">${t("target")}</label><input id="rT" inputmode="decimal">
      <label class="l" for="rD">${t("description")}</label><input id="rD">
      ${iconPicker(null)}
      <label class="check"><input type="checkbox" id="rP"> 🛡️ ${t("protected")} — ${t("protected_hint")}</label>
      <button class="btn pri w" style="margin-top:16px" id="rGo">${t("save")}</button>`, () => {
      const ist = { icon: null }; bindIconPicker(ist);
      $("rGo").onclick = async () => {
        const name = $("rN").value.trim(); if (!name) return $("rN").focus();
        const { error } = await sb.from("accounts").insert({ owner: S.user.id, bank: "cash", name, currency: $("rC").value, opening_balance: num($("rS").value),
          target: num($("rT").value) || null, description: $("rD").value.trim() || null, is_protected: $("rP").checked, icon: ist.icon });
        if (error) return toast(error.message); closeSheet(); toast(t("saved")); load();
      };
    });
    return;
  }
  const hist = S.tx.filter((x) => x.account_id === id).slice(0, 15);
  const others = live().filter((x) => x.id !== id && x.bank !== "jar");
  openSheet(`<div class="between"><div class="row">${resIcon(a)}<h2>${esc(a.name)}${a.is_protected ? " 🛡️" : ""}</h2></div><button class="btn soft sm" id="rEdit">${t("edit")}</button></div>
    ${a.description ? `<p class="mut" style="margin:2px 0">${esc(a.description)}</p>` : ""}
    <div class="num" style="font-size:34px;font-weight:800;margin:6px 0">${fmt(balance(a), a.currency)}</div>
    ${a.target ? `<div class="bar"><i style="width:${Math.min(100, balance(a) / a.target * 100)}%"></i></div><p class="mut">${t("target")}: ${fmt0(a.target, a.currency)}</p>` : ""}
    <div class="seg g" id="rMode">${[["in", "topup"], ["out", "withdraw"], ["move", "move"]].map(([v, l], i) => `<button data-m="${v}" class="${i ? "" : "on"}">${t(l)}</button>`).join("")}</div>
    <input id="rV" class="amt" inputmode="decimal" placeholder="0 ${esc(SYM[a.currency] || a.currency)}">
    <div id="rOpts"></div><label class="l" for="rNote">${t("comment")}</label><input id="rNote">
    <button class="btn pri w" style="margin-top:12px" id="rGo">${t("save")}</button>
    ${hist.length ? `<h2 style="margin-top:18px">${t("operations")}</h2>${hist.map((x) => opRow(x, false)).join("")}` : ""}`, () => {
    let mode = "in";
    const opts = () => {
      $("rOpts").innerHTML = mode === "in" ? `<label class="l" for="rSrc">${t("from")}</label><select id="rSrc">${opt("", "", t("just_add"))}${others.map((o) => opt(o.id, "", t("from_card") + ": " + o.name)).join("")}</select>`
        : mode === "out" ? `<label class="l" for="rDst">${t("where")}</label><select id="rDst">${opt("spend", "", t("spend_cash"))}${others.map((o) => opt(o.id, "", t("to_card") + ": " + o.name)).join("")}</select>
          <div id="rCatW"><label class="l">${t("category")}</label><div class="chips" id="rCats">${catChips("expense", "groceries")}</div></div>`
        : `<label class="l" for="rDst">${t("where")}</label><select id="rDst">${others.map((o) => opt(o.id, "", o.name)).join("")}</select>`;
      let cat = "groceries";
      $("rCats") && ($("rCats").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; cat = b.dataset.c; [...$("rCats").children].forEach((y) => y.classList.toggle("on", y === b)); $("rCats").dataset.cat = cat; });
      $("rDst") && mode === "out" && ($("rDst").onchange = () => $("rCatW").classList.toggle("hidden", $("rDst").value !== "spend"));
    };
    opts();
    $("rMode").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; mode = b.dataset.m; [...$("rMode").children].forEach((y) => y.classList.toggle("on", y === b)); opts(); };
    $("rEdit").onclick = () => editReserve(a);
    $("rGo").onclick = async () => {
      const v = Math.abs(num($("rV").value)); if (!v) return $("rV").focus();
      const base = { owner: S.user.id, source: "manual", occurred_at: new Date().toISOString(), note: $("rNote").value.trim() || null };
      // v всегда в валюте резерва; на другой стороне пересчитываем по курсу
      const conv = (val, fc, tc) => (fc === tc ? val : Math.round((uah(val, fc) / (rate(tc) || 1)) * 100) / 100);
      const pair = (from, to) => [
        { ...base, account_id: from.id, amount: -(from.id === a.id ? v : conv(v, a.currency, from.currency)), currency: from.currency, kind: "transfer", category: "own", description: `→ ${to.name}` },
        { ...base, account_id: to.id, amount: to.id === a.id ? v : conv(v, a.currency, to.currency), currency: to.currency, kind: "transfer", category: "own", description: `← ${from.name}` }];
      let rows;
      if (mode === "in") { const src = accById($("rSrc").value); rows = src ? pair(src, a) : [{ ...base, account_id: a.id, amount: v, currency: a.currency, kind: "transfer", category: "own", description: t("topup") }]; }
      else if (mode === "out" && $("rDst").value === "spend") rows = [{ ...base, account_id: a.id, amount: -v, currency: a.currency, kind: "expense", category: $("rCats")?.dataset.cat || "groceries", description: catName($("rCats")?.dataset.cat || "groceries") }];
      else rows = pair(a, accById($("rDst").value));
      const { error } = await sb.from("transactions").insert(rows); if (error) return toast(error.message);
      closeSheet(); toast(t("saved")); load();
    };
  });
}
function editReserve(a) {
  openSheet(`<h2>${t("edit")}</h2>
    <label class="l" for="eN">${t("reserve_name")}</label><input id="eN" value="${esc(a.name)}">
    <div class="grid2"><div><label class="l" for="eB">${t("start_balance")}</label><input id="eB" inputmode="decimal" value="${esc(Math.round(balance(a) * 100) / 100)}"></div>
      <div><label class="l" for="eT">${t("target")}</label><input id="eT" inputmode="decimal" value="${esc(a.target || "")}"></div></div>
    <label class="l" for="eD">${t("description")}</label><input id="eD" value="${esc(a.description || "")}">
    ${iconPicker(a.icon || null)}
    <label class="check"><input type="checkbox" id="eP" ${a.is_protected ? "checked" : ""}> 🛡️ ${t("protected")}</label>
    <div class="row" style="margin-top:16px"><button class="btn pri" style="flex:1" id="eS">${t("save")}</button><button class="btn soft" id="eX" style="color:var(--red)">${t("delete")}</button></div>`, () => {
    const ist = { icon: a.icon || null }; bindIconPicker(ist);
    $("eS").onclick = async () => {
      const newBal = num($("eB").value), diff = Math.round((newBal - balance(a)) * 100) / 100;
      await sb.from("accounts").update({ name: $("eN").value.trim() || a.name, target: num($("eT").value) || null, description: $("eD").value.trim() || null, is_protected: $("eP").checked, icon: ist.icon }).eq("id", a.id);
      if (diff) await sb.from("transactions").insert({ owner: S.user.id, account_id: a.id, amount: diff, currency: a.currency, kind: "transfer", category: "own", source: "manual", description: "Корекція / Корректировка" });
      closeSheet(); toast(t("saved")); load();
    };
    confirmBtn($("eX"), async () => { await sb.from("accounts").delete().eq("id", a.id); closeSheet(); load(); });
  });
}
function goalSheet(id) {
  const g = id ? S.goals.find((x) => x.id === id) : null;
  openSheet(`<div class="row" style="margin-bottom:4px">${g?.icon ? iconHtml(g.icon, "lg") : ""}<h2>${esc(g ? g.name : t("goals"))}</h2></div>
    ${g ? `<div class="num" style="font-size:30px;font-weight:800;margin:6px 0">${fmt0(g.saved)} / ${fmt0(g.target)}</div>
      <input id="gV" class="amt" inputmode="decimal" placeholder="0 ₴"><div class="row" style="margin-top:10px"><button class="btn pri" style="flex:1" id="gIn">${t("topup")}</button><button class="btn soft" style="flex:1" id="gOut">${t("withdraw")}</button></div>
      <details style="margin-top:12px"><summary class="mut">${t("icon")}</summary>${iconPicker(g.icon || null)}<button class="btn soft w" style="margin-top:10px" id="gIc">${t("save")}</button></details>
      <button class="btn soft w" style="margin-top:10px;color:var(--red)" id="gDel">${t("delete")}</button>`
      : `<label class="l" for="gN">${t("title")}</label><input id="gN"><label class="l" for="gT">${t("target")}</label><input id="gT" inputmode="decimal">${iconPicker(null)}<button class="btn pri w" style="margin-top:14px" id="gNew">${t("save")}</button>`}`, () => {
    const ist = { icon: g?.icon || null }; bindIconPicker(ist);
    if (!g) { $("gNew").onclick = async () => { const name = $("gN").value.trim(), target = num($("gT").value); if (!name || !target) return; await sb.from("goals").insert({ owner: S.user.id, name, target, icon: ist.icon }); closeSheet(); load(); }; return; }
    $("gIc").onclick = async () => { await sb.from("goals").update({ icon: ist.icon }).eq("id", g.id); closeSheet(); toast(t("saved")); load(); };
    const move = async (k) => { const v = Math.abs(num($("gV").value)) * k; if (!v) return $("gV").focus(); await sb.from("goals").update({ saved: Math.max(0, Number(g.saved) + v) }).eq("id", g.id); await sb.from("goal_moves").insert({ owner: S.user.id, goal_id: g.id, amount: v }); closeSheet(); toast(t("saved")); load(); };
    $("gIn").onclick = () => move(1); $("gOut").onclick = () => move(-1);
    confirmBtn($("gDel"), async () => { await sb.from("goals").delete().eq("id", g.id); closeSheet(); load(); });
  });
}
function notifsSheet() {
  const n = notifications();
  openSheet(`<h2>${t("notifs")}</h2>${n.length ? n.map(([e, s]) => `<div class="ins"><span class="e">${e}</span><span>${esc(s)}</span></div>`).join("") : `<div class="empty">${t("no_notifs")}</div>`}`);
}

// Экран «Добавить операцию»: 4 способа, как на макете
function addChooser() {
  const tile = (act, icon, title, sub) => `<button class="g" data-act="${act}">${cic(icon, "lg round")}<b>${title}</b><span>${sub}</span></button>`;
  const uk = getLang() === "uk";
  openSheet(`<h2>${t("q_add")}</h2><div class="tiles">
    ${tile("scan", "scan", uk ? "Сканувати чек" : "Сканировать чек", uk ? "Розпізнаємо суму і магазин" : "Распознаем сумму и магазин")}
    ${tile("voice", "mic", uk ? "Голосом" : "Голосовой ввод", uk ? "Продиктуй витрату" : "Продиктуй трату")}
    ${tile("manual", "edit", uk ? "Вручну" : "Вручную", uk ? "Заповнити всі поля" : "Заполнить все поля")}
    ${tile("transfer", "own", uk ? "Переказ" : "Перевод", uk ? "Між своїми рахунками" : "Между своими счетами")}</div>`);
}

// ---------- чеки ----------
async function photoToBase64(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85).split(",")[1];
  } finally { URL.revokeObjectURL(url); }
}
function pickPhoto() {
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.capture = "environment"; // одразу камера
  inp.onchange = () => inp.files[0] && scanReceipt(inp.files[0]); inp.click();
}
async function scanReceipt(file) {
  openSheet(`<h2>${t("scan_wait")}</h2><div class="bar" style="margin:18px 0"><i style="width:60%"></i></div>`);
  let r;
  try {
    const image = await photoToBase64(file);
    const { data, error } = await sb.functions.invoke("receipt", { body: { image, mediaType: "image/jpeg" } });
    if (error) throw new Error(await fnError(error)); r = data;
  } catch (e) { openSheet(`<h2>${t("scan_fail")}</h2><p>${esc(e.message)}</p>`); return; }
  if (!r.total) { openSheet(`<h2>${t("scan_fail")}</h2>`); return; }
  r.items = (r.items || []).map((i) => ({ ...i, category: catKey(i.category) }));
  const day = r.date ? new Date(r.date + "T12:00") : new Date();
  const twin = S.tx.filter((x) => x.kind === "expense" && !(x.items && x.items.length) && Math.abs(Math.abs(x.amount) - r.total) <= 1 && Math.abs(new Date(localDay(x.occurred_at) + "T12:00") - day) <= 864e5)[0];
  const groups = {}; r.items.forEach((i) => (groups[i.category] = (groups[i.category] || 0) + i.amount));
  const main = Object.entries(groups).sort((a, b) => b[1] - a[1])[0]?.[0] || "other";
  const itemRow = (i, k) => `<div class="ri" data-k="${k}"><div class="row" style="gap:6px"><input class="riN" value="${esc(i.name)}" style="flex:1">
      <input class="riA num" inputmode="decimal" value="${i.amount}" style="width:92px;text-align:right"></div>
    <div class="row" style="gap:6px;margin-top:4px"><span class="mut" style="font-size:12.5px;flex:1">${i.qty && i.qty !== 1 ? `${i.qty} × ${i.price != null ? fmt(i.price) : "…"}` : i.price != null ? fmt(i.price) : ""}${i.discount ? ` · ${t("discount")} −${fmt(i.discount)}` : ""}</span>
      <select class="riC" style="max-width:56%">${keysFor("expense").flatMap((c) => [c, ...subsOf(c).map((s) => s.key)]).map((c) => opt(c, i.category, (catParent(c) ? "↳ " : "") + catEmoji(c) + " " + catName(c))).join("")}</select></div></div>`;
  openSheet(`<div class="row" style="margin-bottom:8px">${logo(r.merchant, main, true)}<div style="flex:1"><h2>${t("scan_check")}</h2><div class="mut" style="font-size:13px">${t("scan_check_hint")}</div></div></div>
    <label class="l" for="rM">${t("title")}</label><input id="rM" value="${esc(r.merchant || "")}">
    <div class="grid2"><div><label class="l" for="rD">${t("date")}</label><input id="rD" type="date" value="${esc(r.date || todayStr())}"></div>
      <div><label class="l" for="rT">${t("rc_total")}</label><input id="rT" class="num" inputmode="decimal" value="${r.total}"></div></div>
    ${r.discount_total ? `<div class="kv"><span>${t("discount")}</span><span class="num">−${fmt(r.discount_total)}</span></div>` : ""}
    <label class="l">${t("receipt")}: ${r.items.length}</label>${r.items.map(itemRow).join("")}
    ${twin ? `<label class="check"><input type="checkbox" id="rTwin" checked> ${esc(t("scan_twin", { d: twin.description || "", a: fmt(Math.abs(twin.amount), twin.currency) }))}</label>` : ""}
    <button class="btn pri w" style="margin-top:14px" id="rSave">${t("save")}</button>`, () => {
    $("rSave").onclick = async () => {
      document.querySelectorAll(".ri").forEach((el) => { const i = r.items[+el.dataset.k]; i.name = el.querySelector(".riN").value.trim() || i.name; i.amount = num(el.querySelector(".riA").value) || i.amount; i.category = el.querySelector(".riC").value; });
      const total = num($("rT").value) || r.total, merchant = $("rM").value.trim() || r.merchant, date = $("rD").value || todayStr();
      const g = {}; r.items.forEach((i) => (g[i.category] = (g[i.category] || 0) + i.amount));
      const top = Object.entries(g).sort((a, b) => b[1] - a[1])[0]?.[0] || "other";
      if (twin && $("rTwin")?.checked) {
        const { error } = await sb.from("transactions").update({ category: top, items: r.items, note: twin.note || merchant }).eq("id", twin.id);
        if (error) return toast(error.message); closeSheet(); toast(t("saved")); load();
      } else addSheet({ amount: total, title: merchant, cat: top, date, items: r.items });
    };
  });
}

// ---------- импорт выписки ----------
function parseSigned(v) {
  const s = String(v ?? "").trim(); const neg = /^[-−–]/.test(s);
  let x = s.replace(/[^\d.,]/g, "");
  if (x.includes(",") && x.includes(".")) x = x.lastIndexOf(",") > x.lastIndexOf(".") ? x.replace(/\./g, "").replace(",", ".") : x.replace(/,/g, "");
  else if (x.includes(",")) x = /,\d{1,2}$/.test(x) ? x.replace(",", ".") : x.replace(/,/g, "");
  const n = parseFloat(x); return isFinite(n) ? (neg ? -n : n) : null;
}
function parseDate(d, time) {
  const s = String(d ?? "").trim(); let y, m, dd, hh = 12, mi = 0, r;
  if ((r = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/))) { [dd, m, y] = [r[1], r[2], r[3]]; if (r[4]) { hh = r[4]; mi = r[5]; } }
  else if ((r = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/))) { [y, m, dd] = [r[1], r[2], r[3]]; if (r[4]) { hh = r[4]; mi = r[5]; } }
  else if ((r = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) { [m, dd, y] = [r[1], r[2], r[3]]; } else return null;
  if (String(y).length === 2) y = "20" + y;
  const tm = String(time ?? "").match(/(\d{1,2}):(\d{2})/); if (tm) { hh = tm[1]; mi = tm[2]; }
  const date = new Date(+y, +m - 1, +dd, +hh, +mi); return isNaN(date) ? null : date;
}
async function importStatement(file, accId) {
  const acc = accById(accId); if (!acc) return toast(t("add_card"));
  toast("…");
  const XLSX = await import("https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm");
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: "" });
  const hi = rows.findIndex((r) => r.some((c) => /^дата/i.test(String(c).trim())) && r.some((c) => /сум/i.test(String(c))));
  if (hi < 0) return toast("Дата / Сума?");
  const head = rows[hi].map((c) => String(c).trim());
  const col = (...res) => { for (const re of res) { const i = head.findIndex((h) => re.test(h)); if (i >= 0) return i; } return -1; };
  const cDate = col(/^дата/i), cTime = col(/^час|^время/i), cDesc = col(/опис|описан|деталі|призначен/i), cAmt = col(/сума.*карт|сумма.*карт/i, /^сума|^сумма/i);
  const ap = S.tx.filter((x) => x.account_id === acc.id && x.source === "applepay"); const used = new Set();
  const out = []; let dup = 0;
  for (const r of rows.slice(hi + 1)) {
    const when = parseDate(r[cDate], cTime >= 0 ? r[cTime] : ""), amount = parseSigned(r[cAmt]);
    if (!when || amount == null || amount === 0) continue;
    const desc = String(cDesc >= 0 ? r[cDesc] : "").trim(), day = ymd(when);
    const twin = ap.find((x) => !used.has(x.id) && Math.abs(Math.abs(x.amount) - Math.abs(amount)) < 0.01 && localDay(x.occurred_at) === day);
    if (twin) { used.add(twin.id); dup++; continue; }
    const { category, kind } = categorize({ text: desc, amount }, S.rules);
    out.push({ owner: S.user.id, account_id: acc.id, amount, currency: acc.currency, description: desc || null, category, kind, source: "import",
      occurred_at: when.toISOString(), external_id: `${acc.id}|${when.toISOString()}|${amount}|${desc.slice(0, 60)}` });
  }
  for (let i = 0; i < out.length; i += 500) {
    const { error } = await sb.from("transactions").upsert(out.slice(i, i + 500), { onConflict: "owner,source,external_id" });
    if (error) return toast(error.message);
  }
  toast(`+${out.length}${dup ? ` · Apple Pay: ${dup}` : ""}`); load();
}

// ---------- события ----------
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-nav],[data-range],[data-anr],[data-mtab],[data-stab],[data-tx],[data-sub],[data-acc],[data-res],[data-goal],[data-cat],[data-q],[data-found-yes],[data-found-no],[data-anoff],[data-caloff],[data-debt],[data-fund],[data-act]");
  if (!el || el.closest(".sheet") && !el.dataset.act && !el.dataset.tx) return;
  const d = el.dataset;
  if (d.nav) { UI.view = d.nav; render(); scrollTo(0, 0); return; }
  if (d.range) { UI.homeRange = d.range; return render(); }
  if (d.anr) { UI.anRange = d.anr; UI.anOff = 0; return render(); }
  if (d.anoff) { UI.anOff = Math.min(0, UI.anOff + Number(d.anoff)); return render(); }
  if (d.caloff) { UI.calOff += Number(d.caloff); return render(); }
  if (d.mtab) { UI.moneyTab = d.mtab; return render(); }
  if (d.stab) { UI.subsTab = d.stab; return render(); }
  if (d.tx) return txSheet(d.tx);
  if (d.sub) { const s = S.subs.find((x) => x.id === d.sub); return isRem(s) ? remSheet(s) : subSheet(s); }
  if (d.acc) return accSheet(d.acc);
  if (d.res) return reserveSheet(d.res);
  if (d.goal) return goalSheet(d.goal);
  if (d.debt) return debtSheet(d.debt);
  if (d.fund) return fundSheet(d.fund);
  if (d.cat) { Object.assign(UI, { view: "money", moneyTab: "ops", fCat: d.cat, q: "" }); render(); return scrollTo(0, 0); }
  if (d.q) { Object.assign(UI, { view: "money", moneyTab: "ops", q: d.q, fCat: "" }); render(); return scrollTo(0, 0); }
  if (d.foundYes != null) { const f = detectSubs()[+d.foundYes]; if (f) subSheet(null, f); return; }
  if (d.foundNo != null) { const f = detectSubs()[+d.foundNo]; if (f) { await sb.from("subscriptions").insert({ owner: S.user.id, name: f.name, amount: f.amount, currency: f.currency, period: f.period, pattern: f.pattern, status: "rejected" }); load(); } return; }
  switch (d.act) {
    case "add": return addChooser();
    case "manual": return addSheet();
    case "transfer": return addSheet({ kind: "transfer", cat: "own" });
    case "voice": return voiceSheet();
    case "scan": return pickPhoto();
    case "conv": return convSheet();
    case "afford": return affordSheet();
    case "plan": return planSheet();
    case "avail-info": return availInfo();
    case "notifs": return notifsSheet();
    case "search": Object.assign(UI, { view: "money", moneyTab: "ops" }); render(); setTimeout(() => $("fQ")?.focus(), 50); return;
    case "all-ops": Object.assign(UI, { view: "money", moneyTab: "ops" }); render(); return scrollTo(0, 0);
    case "hide": UI.hideTotal = !UI.hideTotal; return render();
    case "new-sub": return subSheet();
    case "new-reserve": return reserveSheet(null);
    case "new-goal": return goalSheet(null);
    case "new-debt": return newDebtSheet();
    case "new-fund": return newFundSheet();
    case "mono-scan": return monoScan(true);
    case "total-pick": return totalPickSheet();
    case "put-aside": return putAsideSheet();
    case "plan-set": await saveSettings({ savings_plan: Number(d.v) }); toast(t("saved")); return render();
    case "fx-info": return openSheet(`<h2>💱 ${t("fx_sep")}</h2><p>${t("fx_hint")}</p>`);
    case "open-fund": return fundSheet(d.id);
    case "parents-fund": return openParentsFund();
    case "limits": return limitsSheet();
    case "cats": return catsSheet();
    case "new-cat": return catEditSheet(null);
    case "edit-cat": return catEditSheet(d.id);
    case "new-rem": return remSheet();
    case "open-debt": return debtSheet(d.id);
    case "debts": Object.assign(UI, { view: "money", moneyTab: "accounts" }); render(); setTimeout(() => document.querySelector("[data-act=new-debt]")?.scrollIntoView({ block: "center" }), 50); return;
    case "edit-acc": return accSheet(d.id);
    case "edit-budget": return simpleSheet(t("budget"), "budget", S.settings.budget || "", (v) => saveSettings({ budget: Math.max(0, num(v)) }));
    case "edit-profile": return simpleSheet(t("name"), "display_name", S.settings.display_name, (v) => saveSettings({ display_name: v.trim() || "Вікторія" }), "text");
    case "edit-lang": await saveSettings({ lang: getLang() === "uk" ? "ru" : "uk" }); setLang(S.settings.lang); return render();
    case "del-rule": await sb.from("category_rules").delete().eq("id", d.id); return load();
    case "logout": await sb.auth.signOut(); location.reload(); return;
    case "mono-connect": case "history": {
      el.disabled = true;
      const body = d.act === "history" ? { action: "history", account: d.ext } : { action: "connect" };
      const { data, error } = await sb.functions.invoke("mono-setup", { body }); el.disabled = false;
      if (error) return toast(await fnError(error));
      toast(d.act === "history" ? `+${data.imported}` : `Monobank: ${data.cards} · ${data.jars} · ${data.webhook}`); return load();
    }
  }
});
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset?.tx) txSheet(e.target.dataset.tx); });
document.addEventListener("change", async (e) => {
  const id = e.target.id;
  if (id === "fAcc") { UI.fAcc = e.target.value; render(); } else if (id === "fCat") { UI.fCat = e.target.value; render(); }
  else if (id === "fKind") { UI.fKind = e.target.value; render(); } else if (id === "fSort") { UI.sort = e.target.value; render(); }
  else if (id === "impFile" && e.target.files[0]) { await importStatement(e.target.files[0], $("impAcc").value); e.target.value = ""; }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "fQ") { UI.q = e.target.value; const p = e.target.selectionStart; render(); const q = $("fQ"); q.focus(); q.setSelectionRange(p, p); }
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.user) { load(); if (store.get("monoScan", null)) setTimeout(() => monoScan(), 800); } });

// ---------- вход ----------
$("fLogin").onsubmit = async (e) => {
  e.preventDefault(); $("lErr").textContent = "";
  const { data, error } = await sb.auth.signInWithPassword({ email: $("lEmail").value.trim(), password: $("lPass").value });
  if (error) { $("lErr").textContent = error.message; return; }
  start(data.user);
};
function start(user) { S.user = user; document.documentElement.classList.add("in"); $("login").classList.add("hidden"); $("app").classList.remove("hidden"); render(); load(); }
(async () => {
  if (SUPABASE_URL.includes("ВАШ-ПРОЕКТ") || SUPABASE_ANON_KEY.includes("ВСТАВЬ")) { $("login").classList.remove("hidden"); $("lErr").textContent = "config.js: SUPABASE_URL / SUPABASE_ANON_KEY"; return; }
  const { data } = await sb.auth.getSession();
  if (data.session) start(data.session.user); else $("login").classList.remove("hidden");
})();
