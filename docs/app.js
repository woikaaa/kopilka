// Копилка — приложение для учёта трат по нескольким картам.
// Данные хранятся в Supabase, операции Монобанка и Apple Pay приходят сами.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { categorize, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./categorize.js";

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

// ---------- состояние ----------
const S = { user: null, accounts: [], tx: [], goals: [], moves: [], rules: [], settings: { budget: 0, save_pct: 10 } };
let view = "home";
let month = firstOfMonth(new Date());
let filterAcc = "";
let query = "";

// ---------- помощники ----------
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SYM = { UAH: "₴", USD: "$", EUR: "€", PLN: "zł", GBP: "£" };
const fmt = (n, cur = "UAH") => (Math.round(Number(n) * 100) / 100).toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " " + (SYM[cur] ?? cur);
const fmt0 = (n) => Math.round(Number(n)).toLocaleString("ru-RU") + " ₴";
const num = (v) => { const n = parseFloat(String(v ?? "").replace(/[\s ]/g, "").replace("−", "-").replace(",", ".")); return isFinite(n) ? n : 0; };
const pad = (n) => String(n).padStart(2, "0");
function firstOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
const ymOf = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1);
const localDay = (iso) => { const d = new Date(iso); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const todayStr = () => localDay(new Date().toISOString());
const MN = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const BANK = { mono: ["mono", "Монобанк"], privat: ["P24", "ПриватБанк"], jar: ["₴", "Банка"], cash: ["₴", "Наличные"], other: ["•", "Другое"] };

function toast(t) { const el = $("toast"); el.textContent = t; el.classList.remove("hidden"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add("hidden"), 3500); }
async function fnError(error) { try { const j = await error.context.json(); return j.error || error.message; } catch { return error.message; } }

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
    const [accounts, tx, goals, moves, rules, st] = await Promise.all([
      fetchAll("accounts", "created_at"), fetchAll("transactions", "occurred_at"), fetchAll("goals", "created_at"),
      fetchAll("goal_moves", "created_at"), fetchAll("category_rules", "created_at"),
      sb.from("settings").select("*").maybeSingle(),
    ]);
    Object.assign(S, { accounts: accounts.reverse(), tx, goals: goals.reverse(), moves, rules });
    if (st.data) S.settings = st.data;
  } catch (e) { toast("Не удалось загрузить: " + e.message); }
  render();
}

// ---------- расчёты ----------
const accById = (id) => S.accounts.find((a) => a.id === id);
const liveAccounts = () => S.accounts.filter((a) => !a.archived);
function balance(a) {
  if ((a.bank === "mono" || a.bank === "jar") && a.balance != null) return Number(a.balance);
  return Number(a.opening_balance || 0) + S.tx.filter((t) => t.account_id === a.id).reduce((s, t) => s + Number(t.amount), 0);
}
const monthTx = () => { const k = ymOf(month); return S.tx.filter((t) => localDay(t.occurred_at).slice(0, 7) === k); };
function monthStats() {
  const m = monthTx();
  const inc = m.filter((t) => t.kind === "income").reduce((s, t) => s + Number(t.amount), 0);
  const exp = -m.filter((t) => t.kind === "expense").reduce((s, t) => s + Number(t.amount), 0);
  // Отложено: пополнения банок Монобанка + твои цели в приложении
  const jarIds = new Set(S.accounts.filter((a) => a.bank === "jar").map((a) => a.id));
  const k = ymOf(month);
  const jars = m.filter((t) => jarIds.has(t.account_id)).reduce((s, t) => s + Number(t.amount), 0);
  const goals = S.moves.filter((x) => localDay(x.created_at).slice(0, 7) === k).reduce((s, x) => s + Number(x.amount), 0);
  return { m, inc, exp, saved: jars + goals };
}

// ---------- отрисовка ----------
function render() {
  $("mName").textContent = MN[month.getMonth()] + " " + month.getFullYear();
  document.querySelectorAll("nav.tabs button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.v === view)));
  $("title").textContent = { home: "Обзор", ops: "Операции", cards: "Карты", goals: "Копилка" }[view];
  $("view").innerHTML = { home: homeHtml, ops: opsHtml, cards: cardsHtml, goals: goalsHtml }[view]();
  $("fab").classList.toggle("hidden", view === "cards" || view === "goals");
}

function homeHtml() {
  const { m, inc, exp, saved } = monthStats();
  const uah = liveAccounts().filter((a) => a.bank !== "jar" && a.currency === "UAH");
  const total = uah.reduce((s, a) => s + balance(a), 0);
  const budget = Number(S.settings.budget || 0);
  const used = budget > 0 ? exp / budget : 0;
  const pct = Number(S.settings.save_pct || 0);
  const shouldSave = (inc * pct) / 100;

  // траты по категориям
  const by = {};
  m.filter((t) => t.kind === "expense").forEach((t) => (by[t.category || "Другое"] = (by[t.category || "Другое"] || 0) - Number(t.amount)));
  const cats = Object.entries(by).sort((a, b) => b[1] - a[1]);
  const max = cats.length ? cats[0][1] : 1;

  const hint = pct > 0 && inc > 0 && saved < shouldSave - 1
    ? `<div class="hint"><div>Правило ${pct}% от доходов: в этом месяце стоит отложить <b class="num">${fmt0(shouldSave)}</b>, отложено ${fmt0(saved)}.</div>
       ${S.goals.length ? `<button class="pri" style="margin-top:10px" data-act="save-rest" data-sum="${shouldSave - saved}">Отложить ${fmt0(shouldSave - saved)} в «${esc(S.goals[0].name)}»</button>` : `<div class="muted" style="color:inherit;margin-top:6px">Создай цель во вкладке «Копилка».</div>`}</div>`
    : "";

  return `
  <section class="hero">
    <div class="lbl">На всех гривневых картах</div>
    <div class="big num">${fmt0(total)}</div>
    ${budget > 0 ? `<div class="lbl" style="margin-bottom:6px">Бюджет: потрачено <span class="num">${fmt0(exp)}</span> из <span class="num">${fmt0(budget)}</span></div><div class="bar ${used > 1 ? "over" : ""}"><i style="width:${Math.min(100, used * 100)}%"></i></div>` : ""}
    <div class="stats">
      <div><small>Доходы</small><b class="num">${fmt0(inc)}</b></div>
      <div><small>Траты</small><b class="num">${fmt0(exp)}</b></div>
      <div><small>Отложено</small><b class="num">${fmt0(saved)}</b></div>
    </div>
  </section>
  ${hint}
  <div class="card"><h2>На что ушли деньги</h2>
    ${cats.length ? cats.map(([c, v]) => `<div class="cb"><div class="h"><span>${esc(c)}</span><span class="num">${fmt0(v)} · ${Math.round((v / exp) * 100)}%</span></div><div class="m"><i style="width:${(v / max) * 100}%"></i></div></div>`).join("") : '<div class="empty">Трат за этот месяц пока нет.</div>'}
  </div>
  <div class="card"><h2>По картам за месяц</h2>
    ${liveAccounts().filter((a) => a.bank !== "jar").map((a) => {
      const t = m.filter((x) => x.account_id === a.id && x.kind !== "transfer");
      const plus = t.filter((x) => x.amount > 0).reduce((s, x) => s + Number(x.amount), 0);
      const minus = -t.filter((x) => x.amount < 0).reduce((s, x) => s + Number(x.amount), 0);
      return `<div class="acc">${badge(a)}<div class="t"><b>${esc(a.name)}</b><span class="muted num">+${fmt0(plus)} · −${fmt0(minus)}</span></div><div class="num" style="font-weight:800">${fmt(balance(a), a.currency)}</div></div>`;
    }).join("") || '<div class="empty">Карт пока нет. Добавь их во вкладке «Карты».</div>'}
  </div>`;
}

const badge = (a) => `<div class="badge b-${esc(a.bank)}">${esc(BANK[a.bank]?.[0] ?? "•")}</div>`;
const SRC = { mono: "Монобанк", applepay: "Apple Pay", import: "выписка", manual: "вручную" };

function opsHtml() {
  const q = query.toLowerCase();
  const list = monthTx().filter((t) => (!filterAcc || t.account_id === filterAcc) &&
    (!q || (t.description || "").toLowerCase().includes(q) || (t.category || "").toLowerCase().includes(q) || (t.note || "").toLowerCase().includes(q)));
  let h = "", d = "";
  for (const t of list) {
    const day = localDay(t.occurred_at);
    if (day !== d) { d = day; h += `<div class="day">${new Date(day + "T12:00").toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "long" })}</div>`; }
    const a = accById(t.account_id);
    const sign = t.amount > 0 ? "+" : "−";
    h += `<div class="tx ${esc(t.kind)}" data-tx="${esc(t.id)}" role="button" tabindex="0">
      <div class="t"><b>${esc(t.description || t.category)}</b><span class="muted">${esc(t.category || "")}${a ? " · " + esc(a.name) : ""}</span><div class="src">${esc(SRC[t.source] || "")}${t.note ? " · " + esc(t.note) : ""}</div></div>
      <div class="s num ${t.amount > 0 ? "income" : ""}">${sign}${fmt(Math.abs(t.amount), t.currency)}</div></div>`;
  }
  return `<div class="card">
    <div class="grid2">
      <select id="fAcc" aria-label="Карта"><option value="">Все карты</option>${liveAccounts().map((a) => `<option value="${esc(a.id)}" ${a.id === filterAcc ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select>
      <input id="fQ" placeholder="Поиск" value="${esc(query)}" autocomplete="off">
    </div>
    ${h || '<div class="empty">Операций за этот месяц нет.</div>'}
  </div>
  <p class="muted" style="text-align:center">Нажми на операцию, чтобы поменять категорию.</p>`;
}

function cardsHtml() {
  const group = (filter) => S.accounts.filter(filter).map((a) => `
    <div class="acc" style="flex-wrap:wrap">${badge(a)}<div class="t"><b>${esc(a.name)}${a.archived ? " (скрыта)" : ""}</b><span class="muted">${esc(BANK[a.bank]?.[1] ?? "")}${a.card_mask && !a.name.includes(a.card_mask.slice(-4)) ? " · " + esc(a.card_mask.slice(-4)) : ""}${a.applepay_name ? " · Wallet: " + esc(a.applepay_name) : ""}</span></div>
      <div class="num" style="font-weight:800">${fmt(balance(a), a.currency)}</div>
      <div class="row" style="width:100%;padding-left:52px">
        ${a.bank === "mono" ? `<button class="ghost" style="min-height:36px;font-size:14px" data-act="history" data-ext="${esc(a.external_id)}">Загрузить историю</button>` : ""}
        <button class="ghost" style="min-height:36px;font-size:14px" data-act="edit-acc" data-id="${esc(a.id)}">Изменить</button></div></div>`).join("");
  const mono = group((a) => a.bank === "mono");
  const other = group((a) => a.bank !== "mono" && a.bank !== "jar");
  return `
  <div class="card"><h2>Монобанк</h2>
    ${mono || '<p class="muted" style="margin:0 0 10px">Карты появятся после подключения. Новые операции будут приходить сами через пару секунд после оплаты.</p>'}
    <button class="em" style="width:100%;margin-top:10px" data-act="mono-connect">${mono ? "Обновить карты и балансы" : "Подключить Монобанк"}</button>
    <p class="muted" style="margin:8px 0 0">«Загрузить историю» подтягивает операции карты за последние 31 день. Монобанк разрешает 1 запрос в минуту.</p>
  </div>
  <div class="card"><h2>ПриватБанк и другие</h2>
    ${other || '<p class="muted" style="margin:0">Добавь карты Привата и наличные. Траты по ним придут через Apple Pay или из выписки.</p>'}
    <button class="pri" style="width:100%;margin-top:10px" data-act="edit-acc">Добавить карту или наличные</button>
  </div>
  <div class="card"><h2>Загрузить выписку</h2>
    <p class="muted" style="margin:0 0 8px">Приват24 → карта → Выписка → скачать Excel или CSV. Операции, которые уже пришли через Apple Pay, второй раз не добавятся.</p>
    <select id="impAcc" aria-label="Карта для выписки">${S.accounts.filter((a) => a.bank !== "mono" && a.bank !== "jar").map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("") || '<option value="">Сначала добавь карту</option>'}</select>
    <input id="impFile" type="file" accept=".xlsx,.xls,.csv" style="margin-top:8px">
  </div>
  <div class="card"><h2>Правила категорий</h2>
    ${S.rules.length ? S.rules.map((r) => `<div class="acc"><div class="t"><b>«${esc(r.pattern)}»</b><span class="muted">→ ${esc(r.category)}</span></div><button class="ghost" style="min-height:34px" data-act="del-rule" data-id="${esc(r.id)}">Удалить</button></div>`).join("") : '<p class="muted" style="margin:0">Появятся, когда при смене категории отметишь «Всегда так для этого магазина».</p>'}
  </div>
  <button class="ghost" style="width:100%" data-act="logout">Выйти</button>`;
}

function jarSvg(p, k) {
  const h = Math.max(0, Math.min(1, p)) * 56;
  return `<svg class="jar" viewBox="0 0 64 78" aria-hidden="true"><rect x="19" y="3" width="26" height="8" rx="3" fill="var(--pk)"/><clipPath id="j${k}"><path d="M12 14h40a6 6 0 0 1 6 6v48a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V20a6 6 0 0 1 6-6z"/></clipPath><path d="M12 14h40a6 6 0 0 1 6 6v48a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V20a6 6 0 0 1 6-6z" fill="var(--bg)" stroke="var(--ln)" stroke-width="2"/><rect x="6" y="${76 - h}" width="52" height="${h}" fill="#ec4c86" clip-path="url(#j${k})"/></svg>`;
}

function goalsHtml() {
  const jars = S.accounts.filter((a) => a.bank === "jar" && !a.archived);
  const goal = (name, saved, target, k, extra) => {
    const p = target > 0 ? saved / target : 0;
    return `<div class="card goal"><div>${jarSvg(p, k)}</div><div><h3>${esc(name)}</h3>
      <div class="muted num" style="margin:2px 0 8px">${fmt0(saved)}${target ? ` из ${fmt0(target)} · ${Math.round(p * 100)}%` : ""}${target && p >= 1 ? ' <span class="done">— готово!</span>' : ""}</div>${extra}</div></div>`;
  };
  return `
  ${jars.length ? `<h2>Банки Монобанка</h2>${jars.map((j, i) => goal(j.name, balance(j), Number(j.goal || 0), "m" + i, '<span class="muted">Пополняются в приложении Монобанка</span>')).join("")}` : ""}
  <h2 style="margin-top:6px">Мои цели</h2>
  ${S.goals.map((g, i) => goal(g.name, Number(g.saved), Number(g.target), "g" + i, `
    <div class="row"><input inputmode="decimal" placeholder="₴" data-gin="${esc(g.id)}" style="width:100px;min-height:40px" aria-label="Сумма">
    <button class="em" style="min-height:40px" data-act="goal-add" data-id="${esc(g.id)}">Отложить</button>
    <button class="ghost" style="min-height:40px" data-act="goal-take" data-id="${esc(g.id)}">Взять</button>
    <button style="min-height:40px;background:transparent;color:var(--mut)" data-act="goal-del" data-id="${esc(g.id)}">Удалить</button></div>`)).join("") || '<div class="card empty">Создай первую цель, например «Подушка безопасности».</div>'}
  <form class="card" id="fGoal"><h2>Новая цель</h2>
    <div class="grid2"><input id="gName" placeholder="На что копишь?" autocomplete="off"><input id="gTarget" inputmode="decimal" placeholder="Сумма, ₴"></div>
    <button class="pri" style="width:100%;margin-top:10px" type="submit">Создать</button></form>
  <div class="card"><h2>Настройки</h2>
    <div class="grid2">
      <div><label for="sBudget">Бюджет на траты в месяц, ₴</label><input id="sBudget" inputmode="decimal" value="${esc(S.settings.budget || "")}" placeholder="напр. 12000"></div>
      <div><label for="sPct">Откладывать с доходов, %</label><input id="sPct" inputmode="decimal" value="${esc(S.settings.save_pct ?? 10)}"></div>
    </div>
    <p class="muted" style="margin:10px 0 0">Цели в приложении — это учёт: деньги остаются на карте, а здесь видно, сколько из них уже «твоё отложенное».</p>
  </div>`;
}

// ---------- всплывающие окна ----------
function openSheet(html, bind) {
  $("sheetRoot").innerHTML = `<div class="sheet-bg" id="sheetBg"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  $("sheetBg").addEventListener("click", (e) => { if (e.target.id === "sheetBg") closeSheet(); });
  bind?.();
}
const closeSheet = () => ($("sheetRoot").innerHTML = "");

function catChips(kind, current) {
  const list = kind === "income" ? INCOME_CATEGORIES : kind === "transfer" ? ["Между своими", "Копилка"] : EXPENSE_CATEGORIES;
  return list.map((c) => `<button type="button" data-cat="${esc(c)}" class="${c === current ? "on" : ""}">${esc(c)}</button>`).join("");
}
function bindKindCat(state) {
  const seg = $("kSeg"), chips = $("kCats");
  seg.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.kind = b.dataset.k;
    [...seg.children].forEach((x) => x.classList.toggle("on", x === b));
    const list = state.kind === "income" ? INCOME_CATEGORIES : state.kind === "transfer" ? ["Между своими", "Копилка"] : EXPENSE_CATEGORIES;
    if (!list.includes(state.category)) state.category = list[0];
    chips.innerHTML = catChips(state.kind, state.category);
  };
  chips.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.category = b.dataset.cat;
    [...chips.children].forEach((x) => x.classList.toggle("on", x === b));
  };
}
const kindSeg = (k) => `<div class="seg" id="kSeg">${[["expense", "Трата"], ["income", "Доход"], ["transfer", "Между своими"]].map(([v, l]) => `<button type="button" data-k="${v}" class="${v === k ? "on" : ""}">${l}</button>`).join("")}</div>`;

function editTx(id) {
  const t = S.tx.find((x) => x.id === id); if (!t) return;
  const st = { kind: t.kind, category: t.category || "Другое" };
  const a = accById(t.account_id);
  openSheet(`
    <h2>${esc(t.description || "Операция")}</h2>
    <div class="muted">${new Date(t.occurred_at).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}${a ? " · " + esc(a.name) : ""} · ${esc(SRC[t.source])}</div>
    <div class="num" style="font-size:30px;font-weight:800;margin:8px 0 12px">${t.amount > 0 ? "+" : "−"}${fmt(Math.abs(t.amount), t.currency)}</div>
    ${Array.isArray(t.items) && t.items.length ? `<details class="items"><summary>Чек: ${t.items.length} поз.</summary>${t.items.map((i) => `<div class="it"><span>${esc(i.name)}</span><span class="muted">${esc(i.category)}</span><b class="num">${fmt(i.amount)}</b></div>`).join("")}</details>` : ""}
    ${kindSeg(st.kind)}
    <div class="chips" id="kCats">${catChips(st.kind, st.category)}</div>
    <label for="eNote">Комментарий</label><input id="eNote" value="${esc(t.note || "")}" autocomplete="off">
    ${t.description ? `<label class="check"><input type="checkbox" id="eRule"> Всегда так для «${esc(t.description.slice(0, 40))}»</label>` : ""}
    <div class="row" style="margin-top:16px"><button class="pri grow" id="eSave">Сохранить</button><button class="ghost" id="eDel" style="color:var(--red)">Удалить</button></div>`,
  () => {
    bindKindCat(st);
    $("eSave").onclick = async () => {
      const upd = { kind: st.kind, category: st.category, note: $("eNote").value.trim() || null };
      const { error } = await sb.from("transactions").update(upd).eq("id", t.id);
      if (error) return toast(error.message);
      if ($("eRule")?.checked) {
        const pattern = t.description.slice(0, 40);
        await sb.from("category_rules").insert({ owner: S.user.id, pattern, category: st.category, kind: st.kind });
        // применяем правило ко всем похожим операциям
        await sb.from("transactions").update({ kind: st.kind, category: st.category }).ilike("description", `%${pattern.replace(/[%_]/g, "")}%`);
      }
      closeSheet(); toast("Сохранено"); load();
    };
    $("eDel").onclick = async () => {
      if ($("eDel").dataset.sure !== "1") { $("eDel").dataset.sure = "1"; $("eDel").textContent = "Точно удалить?"; return; }
      const { error } = await sb.from("transactions").delete().eq("id", t.id);
      if (error) return toast(error.message);
      closeSheet(); toast("Удалено"); load();
    };
  });
}

function addTx() {
  const accs = liveAccounts().filter((a) => a.bank !== "jar");
  if (!accs.length) { toast("Сначала добавь карту во вкладке «Карты»"); view = "cards"; render(); return; }
  const st = { kind: "expense", category: EXPENSE_CATEGORIES[0] };
  const lastAcc = (() => { try { return localStorage.getItem("lastAcc"); } catch { return null; } })();
  openSheet(`
    <div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">Новая операция</h2>
      <label class="scan">Сфоткать чек<input type="file" accept="image/*" id="nScan" hidden></label></div>
    <input id="nAmt" class="amt" inputmode="decimal" placeholder="0 ₴" autocomplete="off" aria-label="Сумма">
    <div style="margin-top:10px">${kindSeg("expense")}</div>
    <div class="chips" id="kCats">${catChips("expense", st.category)}</div>
    <div class="grid2" style="margin-top:6px">
      <div><label for="nAcc">Карта</label><select id="nAcc">${accs.map((a) => `<option value="${esc(a.id)}" ${a.id === lastAcc ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></div>
      <div><label for="nDate">Дата</label><input id="nDate" type="date" value="${todayStr()}"></div>
    </div>
    <label for="nNote">Описание</label><input id="nNote" placeholder="Например: Кофе с Олей" autocomplete="off">
    <button class="pri" style="width:100%;margin-top:16px" id="nSave">Добавить</button>`,
  () => {
    bindKindCat(st);
    $("nScan").onchange = (e) => { const f = e.target.files[0]; if (f) scanReceipt(f); };
    $("nSave").onclick = async () => {
      const v = Math.abs(num($("nAmt").value)); if (!v) return $("nAmt").focus();
      const acc = accById($("nAcc").value);
      const d = $("nDate").value || todayStr();
      const now = new Date();
      const when = d === todayStr() ? now : new Date(d + "T12:00");
      const desc = $("nNote").value.trim();
      const { error } = await sb.from("transactions").insert({
        owner: S.user.id, account_id: acc.id, amount: st.kind === "income" ? v : -v, currency: acc.currency,
        description: desc || st.category, category: st.category, kind: st.kind, source: "manual", occurred_at: when.toISOString(),
      });
      if (error) return toast(error.message);
      try { localStorage.setItem("lastAcc", acc.id); } catch {}
      closeSheet(); toast("Записано"); load();
    };
  });
}

function editAcc(id) {
  const a = id ? accById(id) : { bank: "privat", name: "", currency: "UAH", opening_balance: 0, applepay_name: "", archived: false };
  const isMono = a.bank === "mono" || a.bank === "jar";
  openSheet(`
    <h2>${id ? "Карта" : "Новая карта"}</h2>
    <label for="aName">Название</label><input id="aName" value="${esc(a.name)}" placeholder="Например: Приват Универсальная" autocomplete="off">
    ${isMono ? "" : `
    <div class="grid2">
      <div><label for="aBank">Банк</label><select id="aBank">${["privat", "cash", "other"].map((b) => `<option value="${b}" ${a.bank === b ? "selected" : ""}>${BANK[b][1]}</option>`).join("")}</select></div>
      <div><label for="aCur">Валюта</label><select id="aCur">${["UAH", "USD", "EUR"].map((c) => `<option ${a.currency === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
    </div>
    <label for="aOpen">Остаток до первой записи в приложении</label><input id="aOpen" inputmode="decimal" value="${esc(a.opening_balance ?? 0)}">
    <p class="muted" style="margin:4px 0 0">Сейчас на карте: ${fmt(id ? balance(a) : 0, a.currency)}. Чтобы поправить, укажи точный остаток ниже.</p>
    <label for="aNow">Точный остаток сейчас (необязательно)</label><input id="aNow" inputmode="decimal" placeholder="напр. 3450,20">
    <label for="aPay">Как карта называется в Wallet</label><input id="aPay" value="${esc(a.applepay_name || "")}" placeholder="Точно как в приложении Wallet" autocomplete="off">
    <p class="muted" style="margin:4px 0 0">По этому названию Apple Pay понимает, с какой карты была оплата.</p>`}
    ${id ? `<label class="check"><input type="checkbox" id="aArch" ${a.archived ? "checked" : ""}> Скрыть карту</label>` : ""}
    <div class="row" style="margin-top:16px"><button class="pri grow" id="aSave">Сохранить</button>${id && !isMono ? `<button class="ghost" id="aDel" style="color:var(--red)">Удалить</button>` : ""}</div>`,
  () => {
    $("aSave").onclick = async () => {
      const name = $("aName").value.trim(); if (!name) return $("aName").focus();
      const row = { name, archived: $("aArch")?.checked ?? false };
      if (!isMono) {
        Object.assign(row, { bank: $("aBank").value, currency: $("aCur").value, applepay_name: $("aPay").value.trim() || null, opening_balance: num($("aOpen").value) });
        // Если указан точный остаток — подгоняем стартовый остаток под него
        if ($("aNow").value.trim() && id) {
          const sum = S.tx.filter((t) => t.account_id === id).reduce((s, t) => s + Number(t.amount), 0);
          row.opening_balance = num($("aNow").value) - sum;
        } else if ($("aNow").value.trim()) row.opening_balance = num($("aNow").value);
      }
      const q = id ? sb.from("accounts").update(row).eq("id", id) : sb.from("accounts").insert({ ...row, owner: S.user.id });
      const { error } = await q;
      if (error) return toast(error.message);
      closeSheet(); toast("Сохранено"); load();
    };
    const del = $("aDel");
    if (del) del.onclick = async () => {
      if (del.dataset.sure !== "1") { del.dataset.sure = "1"; del.textContent = "Удалить вместе с операциями?"; return; }
      const { error } = await sb.from("accounts").delete().eq("id", id);
      if (error) return toast(error.message);
      closeSheet(); toast("Карта удалена"); load();
    };
  });
}

// ---------- распознавание чеков ----------
// Уменьшаем фото до 1600px и превращаем в JPEG — так быстрее и дешевле для ИИ
async function photoToBase64(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85).split(",")[1];
  } finally { URL.revokeObjectURL(url); }
}

// Ищем уже записанную оплату с той же суммой (±1 ₴) в тот же день (±1 день)
function findTwin(r) {
  const day = r.date ? new Date(r.date + "T12:00") : new Date();
  return S.tx
    .filter((t) => t.kind === "expense" && !(Array.isArray(t.items) && t.items.length) && Math.abs(Math.abs(t.amount) - r.total) <= 1 &&
      Math.abs(new Date(localDay(t.occurred_at) + "T12:00") - day) <= 864e5)
    .sort((a, b) => Math.abs(Math.abs(a.amount) - r.total) - Math.abs(Math.abs(b.amount) - r.total))[0];
}

// Суммы по категориям; разницу (скидки, округления) добавляем к самой большой
function groupByCategory(items, total) {
  const g = {};
  for (const i of items) g[i.category] = (g[i.category] || 0) + i.amount;
  const arr = Object.entries(g).sort((a, b) => b[1] - a[1]);
  if (arr.length && total) {
    const diff = total - arr.reduce((s, [, v]) => s + v, 0);
    arr[0][1] += diff;
  }
  return arr.map(([c, v]) => [c, Math.round(v * 100) / 100]);
}

async function scanReceipt(file) {
  openSheet(`<h2>Читаю чек…</h2><p class="muted">Обычно это занимает 5–15 секунд.</p><div class="loader"></div>`);
  let r;
  try {
    const image = await photoToBase64(file);
    const { data, error } = await sb.functions.invoke("receipt", { body: { image, mediaType: "image/jpeg" } });
    if (error) throw new Error(await fnError(error));
    r = data;
  } catch (e) {
    openSheet(`<h2>Не получилось</h2><p>${esc(e.message)}</p><button class="pri" style="width:100%" id="rClose">Закрыть</button>`, () => ($("rClose").onclick = closeSheet));
    return;
  }
  if (!r.total) { openSheet(`<h2>Не вижу сумму</h2><p class="muted">Сфотографируй чек целиком, ровно и при хорошем свете.</p><button class="pri" style="width:100%" id="rClose">Ок</button>`, () => ($("rClose").onclick = closeSheet)); return; }
  showReceipt(r);
}

function showReceipt(r) {
  const twin = findTwin(r);
  const accs = liveAccounts().filter((a) => a.bank !== "jar");
  const byLast4 = r.card_last4 && accs.find((a) => (a.card_mask || a.name).includes(r.card_last4));
  const catOpts = (cur) => EXPENSE_CATEGORIES.map((c) => `<option ${c === cur ? "selected" : ""}>${esc(c)}</option>`).join("");
  openSheet(`
    <h2>${esc(r.merchant || "Чек")}</h2>
    <div class="muted">${r.date ? new Date(r.date + "T12:00").toLocaleDateString("ru-RU", { day: "numeric", month: "long" }) : "Дата не найдена"}${r.time ? " · " + esc(r.time) : ""}</div>
    <div class="num" style="font-size:30px;font-weight:800;margin:6px 0 10px">−${fmt(r.total)}</div>
    <div id="rItems">${r.items.map((i, k) => `<div class="it"><span>${esc(i.name)}</span><select data-ri="${k}" aria-label="Категория">${catOpts(i.category)}</select><b class="num">${fmt(i.amount)}</b></div>`).join("") || '<p class="muted">Позиции не распознаны — запишется одной суммой.</p>'}</div>
    <div class="card" style="margin:12px 0 0;padding:12px">
      ${twin ? `<label class="check" style="margin:0"><input type="radio" name="rMode" value="twin" checked> Это оплата «${esc(twin.description || "")}» −${fmt(Math.abs(twin.amount))}, ${esc(accById(twin.account_id)?.name || "")} — добавить к ней чек</label>
      <label class="check"><input type="radio" name="rMode" value="new"> Новая операция</label>` : `<input type="hidden" name="rMode" value="new">`}
      <div id="rNew" class="${twin ? "hidden" : ""}">
        <label for="rAcc">Карта</label><select id="rAcc">${accs.map((a) => `<option value="${esc(a.id)}" ${byLast4 && a.id === byLast4.id ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select>
        ${r.items.length ? `<label class="check"><input type="checkbox" id="rSplit"> Разбить на отдельные траты по категориям</label>` : ""}
      </div>
    </div>
    <button class="pri" style="width:100%;margin-top:14px" id="rSave">Сохранить</button>`,
  () => {
    document.querySelectorAll('input[name=rMode]').forEach((x) => (x.onchange = () => $("rNew").classList.toggle("hidden", x.value === "twin" && x.checked)));
    document.querySelectorAll("[data-ri]").forEach((sel) => (sel.onchange = () => (r.items[+sel.dataset.ri].category = sel.value)));
    $("rSave").onclick = async () => {
      $("rSave").disabled = true;
      const mode = document.querySelector("input[name=rMode]:checked")?.value || "new";
      const groups = groupByCategory(r.items, r.total);
      const main = groups[0]?.[0] || "Другое";
      let error;
      if (mode === "twin") {
        ({ error } = await sb.from("transactions").update({ category: main, items: r.items, note: twin.note || r.merchant }).eq("id", twin.id));
      } else {
        const acc = accById($("rAcc").value);
        const when = r.date ? new Date(`${r.date}T${(r.time || "12:00").padStart(5, "0")}`) : new Date();
        const base = { owner: S.user.id, account_id: acc.id, currency: acc.currency, kind: "expense", source: "manual", occurred_at: when.toISOString(), description: r.merchant || "Чек" };
        const rows = $("rSplit")?.checked && groups.length > 1
          ? groups.map(([c, v]) => ({ ...base, amount: -v, category: c, items: r.items.filter((i) => i.category === c) }))
          : [{ ...base, amount: -r.total, category: main, items: r.items }];
        ({ error } = await sb.from("transactions").insert(rows));
      }
      if (error) { $("rSave").disabled = false; return toast(error.message); }
      closeSheet(); toast("Чек сохранён"); load();
    };
  });
}

// ---------- импорт выписки Привата ----------
function parseSigned(v) {
  const s = String(v ?? "").trim();
  const neg = /^[-−–]/.test(s) || /^\(.*\)$/.test(s);
  let t = s.replace(/[^\d.,]/g, "");
  if (t.includes(",") && t.includes(".")) t = t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  else if (t.includes(",")) t = /,\d{1,2}$/.test(t) ? t.replace(",", ".") : t.replace(/,/g, "");
  const n = parseFloat(t);
  return isFinite(n) ? (neg ? -n : n) : null;
}
function parseDate(d, time) {
  const s = String(d ?? "").trim(); let y, m, dd, hh = 12, mi = 0;
  let r;
  if ((r = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/))) { [dd, m, y] = [r[1], r[2], r[3]]; if (r[4]) { hh = r[4]; mi = r[5]; } }
  else if ((r = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/))) { [y, m, dd] = [r[1], r[2], r[3]]; if (r[4]) { hh = r[4]; mi = r[5]; } }
  else if ((r = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) { [m, dd, y] = [r[1], r[2], r[3]]; }
  else return null;
  if (String(y).length === 2) y = "20" + y;
  const tm = String(time ?? "").match(/(\d{1,2}):(\d{2})/); if (tm) { hh = tm[1]; mi = tm[2]; }
  const date = new Date(+y, +m - 1, +dd, +hh, +mi);
  return isNaN(date) ? null : date;
}
async function importStatement(file, accId) {
  const acc = accById(accId); if (!acc) return toast("Выбери карту");
  toast("Читаю выписку…");
  const XLSX = await import("https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm");
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: "" });
  const hi = rows.findIndex((r) => r.some((c) => /^дата/i.test(String(c).trim())) && r.some((c) => /сум/i.test(String(c))));
  if (hi < 0) return toast("Не нашла в файле столбцы «Дата» и «Сумма»");
  const head = rows[hi].map((c) => String(c).trim());
  const col = (...res) => { for (const re of res) { const i = head.findIndex((h) => re.test(h)); if (i >= 0) return i; } return -1; };
  const cDate = col(/^дата/i), cTime = col(/^час|^время/i), cDesc = col(/опис|описан|деталі|призначен/i);
  const cAmt = col(/сума.*карт|сумма.*карт/i, /^сума|^сумма/i);
  if (cAmt < 0) return toast("Не нашла столбец с суммой");

  // операции Apple Pay по этой карте — чтобы не задвоить
  const ap = S.tx.filter((t) => t.account_id === acc.id && t.source === "applepay");
  const used = new Set();
  const out = []; let dup = 0;
  for (const r of rows.slice(hi + 1)) {
    const when = parseDate(r[cDate], cTime >= 0 ? r[cTime] : "");
    const amount = parseSigned(r[cAmt]);
    if (!when || amount == null || amount === 0) continue;
    const desc = String(cDesc >= 0 ? r[cDesc] : "").trim();
    const day = localDay(when.toISOString());
    const twin = ap.find((t) => !used.has(t.id) && Math.abs(Math.abs(t.amount) - Math.abs(amount)) < 0.01 && localDay(t.occurred_at) === day);
    if (twin) { used.add(twin.id); dup++; continue; }
    const { category, kind } = categorize({ text: desc, amount }, S.rules);
    out.push({
      owner: S.user.id, account_id: acc.id, amount, currency: acc.currency, description: desc || null,
      category, kind, source: "import", occurred_at: when.toISOString(),
      external_id: `${acc.id}|${when.toISOString()}|${amount}|${desc.slice(0, 60)}`,
    });
  }
  for (let i = 0; i < out.length; i += 500) {
    const { error } = await sb.from("transactions").upsert(out.slice(i, i + 500), { onConflict: "owner,source,external_id" });
    if (error) return toast("Ошибка: " + error.message);
  }
  toast(`Загружено ${out.length}${dup ? `, ${dup} уже были из Apple Pay` : ""}`);
  load();
}

// ---------- события ----------
document.addEventListener("click", async (e) => {
  const nav = e.target.closest("nav.tabs button");
  if (nav) { view = nav.dataset.v; render(); scrollTo(0, 0); return; }
  const tx = e.target.closest("[data-tx]");
  if (tx) return editTx(tx.dataset.tx);
  const b = e.target.closest("[data-act]"); if (!b) return;
  const act = b.dataset.act;

  if (act === "edit-acc") return editAcc(b.dataset.id);
  if (act === "logout") { await sb.auth.signOut(); location.reload(); return; }
  if (act === "del-rule") { await sb.from("category_rules").delete().eq("id", b.dataset.id); return load(); }

  if (act === "mono-connect" || act === "history") {
    b.disabled = true; const old = b.textContent; b.textContent = "Подожди…";
    const body = act === "history" ? { action: "history", account: b.dataset.ext } : { action: "connect" };
    const { data, error } = await sb.functions.invoke("mono-setup", { body });
    b.disabled = false; b.textContent = old;
    if (error) return toast(await fnError(error));
    toast(act === "history" ? `Загружено операций: ${data.imported}` : `Карт: ${data.cards}, банок: ${data.jars}. Автозапись ${data.webhook}`);
    return load();
  }

  if (act === "goal-add" || act === "goal-take") {
    const inp = [...document.querySelectorAll("[data-gin]")].find((i) => i.dataset.gin === b.dataset.id);
    const v = Math.abs(num(inp?.value)); if (!v) return inp?.focus();
    return moveGoal(b.dataset.id, act === "goal-add" ? v : -v);
  }
  if (act === "save-rest") return moveGoal(S.goals[0].id, Math.round(num(b.dataset.sum)));
  if (act === "goal-del") {
    if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Точно?"; return; }
    await sb.from("goals").delete().eq("id", b.dataset.id); return load();
  }
});
async function moveGoal(id, amount) {
  const g = S.goals.find((x) => x.id === id); if (!g) return;
  const saved = Math.max(0, Number(g.saved) + amount);
  const r1 = await sb.from("goals").update({ saved }).eq("id", id);
  const r2 = await sb.from("goal_moves").insert({ owner: S.user.id, goal_id: id, amount });
  if (r1.error || r2.error) return toast((r1.error || r2.error).message);
  toast(amount > 0 ? `Отложено ${fmt0(amount)}` : `Взято ${fmt0(-amount)}`); load();
}

document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.closest?.("[data-tx]")) editTx(e.target.closest("[data-tx]").dataset.tx); });
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.id === "fAcc") { filterAcc = t.value; render(); }
  if (t.id === "impFile" && t.files[0]) { await importStatement(t.files[0], $("impAcc").value); t.value = ""; }
  if (t.id === "sBudget" || t.id === "sPct") {
    S.settings = { budget: Math.max(0, num($("sBudget").value)), save_pct: Math.min(100, Math.max(0, num($("sPct").value))) };
    const { error } = await sb.from("settings").upsert({ owner: S.user.id, ...S.settings });
    toast(error ? error.message : "Сохранено");
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "fQ") { query = e.target.value; const pos = e.target.selectionStart; render(); const q = $("fQ"); q.focus(); q.setSelectionRange(pos, pos); }
});
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "fGoal") return;
  e.preventDefault();
  const name = $("gName").value.trim(), target = num($("gTarget").value);
  if (!name) return $("gName").focus(); if (target <= 0) return $("gTarget").focus();
  const { error } = await sb.from("goals").insert({ owner: S.user.id, name, target });
  if (error) return toast(error.message);
  toast("Цель создана"); load();
});
$("fab").onclick = addTx;
$("mPrev").onclick = () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); render(); };
$("mNext").onclick = () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); render(); };
// Вернулась в приложение — подтягиваем свежие операции
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.user) load(); });

// ---------- вход ----------
$("fLogin").onsubmit = async (e) => {
  e.preventDefault();
  $("lErr").textContent = "";
  const { data, error } = await sb.auth.signInWithPassword({ email: $("lEmail").value.trim(), password: $("lPass").value });
  if (error) { $("lErr").textContent = "Не получилось войти: " + error.message; return; }
  start(data.user);
};
function start(user) {
  S.user = user;
  $("login").classList.add("hidden");
  $("app").classList.remove("hidden");
  render(); load();
}
(async () => {
  if (SUPABASE_URL.includes("ВАШ-ПРОЕКТ") || SUPABASE_ANON_KEY.includes("ВСТАВЬ")) {
    $("login").classList.remove("hidden");
    $("lErr").textContent = "Сначала впиши адрес и ключ Supabase в файл config.js";
    return;
  }
  const { data } = await sb.auth.getSession();
  if (data.session) start(data.session.user); else $("login").classList.remove("hidden");
})();
