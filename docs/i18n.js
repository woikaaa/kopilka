// Тексты интерфейса на украинском и русском + названия категорий
export const CATS = {
  groceries: ["🛒", "Продукти", "Продукты"],
  cafe: ["🍽️", "Кафе та ресторани", "Кафе и рестораны"],
  transport: ["🚌", "Транспорт", "Транспорт"],
  health: ["💊", "Здоров'я та аптека", "Здоровье и аптека"],
  beauty: ["💄", "Краса та догляд", "Красота и уход"],
  clothes: ["👗", "Одяг та взуття", "Одежда и обувь"],
  home: ["🏠", "Дім та ремонт", "Дом и ремонт"],
  utilities: ["💡", "Комуналка та зв'язок", "Коммуналка и связь"],
  subscriptions: ["🔁", "Підписки", "Подписки"],
  travel: ["✈️", "Подорожі", "Путешествия"],
  education: ["📚", "Освіта", "Образование"],
  gifts: ["🎁", "Подарунки та квіти", "Подарки и цветы"],
  pets: ["🐾", "Тварини", "Животные"],
  fun: ["🎬", "Розваги", "Развлечения"],
  delivery: ["📦", "Пошта та доставка", "Почта и доставка"],
  shopping: ["🛍️", "Покупки", "Покупки"],
  transfers: ["💸", "Перекази", "Переводы"],
  finance: ["🏦", "Комісії та фінанси", "Комиссии и финансы"],
  cash: ["💵", "Готівка", "Наличные"],
  other: ["📌", "Інше", "Другое"],
  salary: ["💼", "Зарплата", "Зарплата"],
  scholarship: ["🎓", "Стипендія", "Стипендия"],
  sidejob: ["🧩", "Підробіток", "Подработка"],
  cashback: ["🪙", "Кешбек", "Кэшбэк"],
  transfers_in: ["📥", "Перекази від людей", "Переводы от людей"],
  gift_in: ["🎀", "Подарунок", "Подарок"],
  refund: ["↩️", "Повернення", "Возврат"],
  other_in: ["➕", "Інший дохід", "Другой доход"],
  parents: ["👨‍👩‍👧", "Від батьків", "От родителей"],
  debt: ["🤝", "Борг", "Долг"],
  own: ["⇄", "Між своїми", "Между своими"],
  savings: ["🐷", "Накопичення", "Накопления"],
};

// Старые русские названия категорий (до MONEO) → ключи
const LEGACY = {
  "Продукты": "groceries", "Кафе и рестораны": "cafe", "Транспорт": "transport", "Такси": "transport", "Топливо": "transport",
  "Дом": "home", "Коммуналка": "utilities", "Связь и интернет": "utilities", "Подписки": "subscriptions", "Одежда": "clothes",
  "Красота": "beauty", "Здоровье": "health", "Учёба": "education", "Техника": "shopping", "Развлечения": "fun",
  "Подарки": "gifts", "Маркетплейсы": "shopping", "Наличные": "cash", "Переводы людям": "transfers", "Другое": "other",
};
export const catKey = (c) => (CATS[c] ? c : LEGACY[c] || "other");

// Свої категорії й підкатегорії (з таблиці categories)
const PARENT = {};
export function setCustomCats(list) {
  for (const k of Object.keys(CATS)) if (k.startsWith("c_")) delete CATS[k];
  for (const k of Object.keys(PARENT)) delete PARENT[k];
  for (const c of list) if (!c.archived) { CATS[c.key] = [c.emoji || "🏷️", c.name, c.name]; if (c.parent) PARENT[c.key] = c.parent; }
}
export const isCustom = (c) => String(c || "").startsWith("c_");
export const catParent = (c) => PARENT[catKey(c)] || null;
export const catTop = (c) => (PARENT[catKey(c)] && CATS[PARENT[catKey(c)]] ? PARENT[catKey(c)] : catKey(c));

const T = {
  uk: {
    morning: "Доброго ранку", day: "Доброго дня", evening: "Доброго вечора",
    nav_home: "Головна", nav_an: "Аналітика", nav_money: "Гроші", nav_subs: "Підписки", nav_more: "Більше",
    today: "Сьогодні", week: "Тиждень", month: "Місяць",
    avail_today: "Доступно сьогодні", avail_week: "Доступно до кінця тижня", avail_month: "Залишок бюджету",
    spent_of: "Витрачено {a} із {b}", no_budget: "Встанови місячний бюджет, щоб бачити денний ліміт",
    set_budget: "Встановити бюджет", income_m: "Доходи (місяць)", expense_m: "Витрати (місяць)",
    q_add: "Додати", q_voice: "Голосом", q_scan: "Сканер", q_conv: "Конвертер", can_afford: "Можу собі дозволити?",
    last_ops: "Останні операції", all: "Усі", plan: "План накопичень", plan_sub: "Рекомендація на основі доходів і витрат",
    p_min: "Мінімум", p_want: "Бажано", p_max: "Максимум", no_data: "Поки замало даних — потрібен хоча б місяць операцій",
    upcoming: "Найближчі списання", nothing_yet: "Поки нічого немає",
    an_title: "Аналітика", m3: "3 міс.", m6: "6 міс.", year: "Рік", spent: "Витрачено", income: "Доходи", expenses: "Витрати",
    diff: "Різниця", avg_check: "Середній чек", ops_count: "Операцій", by_cat: "Категорії", top_merch: "Кому платили найбільше",
    months_cmp: "Порівняння місяців", insights: "Інсайти", vs_prev: "до попереднього періоду",
    money: "Гроші", accounts: "Рахунки", reserves: "Резерви", operations: "Операції", total: "Загальний баланс",
    synced: "оновлено {t}", never: "ще не оновлювалось", jars: "Банки Монобанка", goals: "Цілі",
    cash_total: "Готівка та резерви", add_reserve: "Новий резерв", topup: "Поповнити", withdraw: "Зняти", move: "Перемістити",
    protected: "Недоторканний", target: "Ціль", search: "Пошук", all_cards: "Усі рахунки", all_cats: "Усі категорії",
    all_types: "Усі типи", sort_date: "За датою", sort_amount: "За сумою",
    subs: "Підписки", active: "Активні", found: "Знайдені", archive: "Архів", per_month: "/ місяць", per_year: "на рік",
    add_sub: "Додати підписку", next_charge: "Наступне списання: {d}", found_q: "Схоже, це регулярна підписка. Додати?",
    yes_sub: "Так, підписка", no_sub: "Ні", more: "Більше", profile: "Профіль", name: "Ім'я", language: "Мова",
    budget: "Бюджет на місяць", savings_plan: "План накопичень на місяць", banks: "Банки та рахунки", rules: "Правила категорій",
    logout: "Вийти", save: "Зберегти", cancel: "Скасувати", delete: "Видалити", sure: "Точно?", close: "Закрити",
    cats_my: "Мої категорії", cats_sub: "Свої категорії й підкатегорії", cat_new: "Нова категорія", cat_edit: "Категорія", cat_name: "Назва", cat_emoji: "Значок",
    cat_parent: "Входить у", cat_top: "— окрема категорія", cat_subs: "Підкатегорії", cat_hint: "Підкатегорія рахується всередині батьківської: у лімітах і аналітиці її витрати додаються до батьківської категорії.",
    cat_del_hint: "Операції з цієї категорії перейдуть у батьківську (або в «Інше»).", cat_all: "Усе",
    reminders: "Нагадування", rem_new: "Нове нагадування", rem_days: "Нагадати", rem_d0: "у той же день", rem_d1: "за 1 день", rem_d2: "за 2 дні", rem_d3: "за 3 дні", rem_d7: "за тиждень",
    p_once: "один раз", rem_done: "Виконано", rem_cal: "Додати в Календар iPhone", rem_amount_opt: "Сума (необов'язково)", n_rem: "{n} — {d}", rem_when: "Коли",
    limits: "Ліміти на категорії", limits_short: "Ліміти", limit_left: "залишилось {a}", limit_over: "перевищено на {a}", of_limit: "ліміт {a}", avg3: "у середньому",
    limits_hint: "Скільки максимум витрачати за місяць. Порожнє поле — без ліміту. Сіра цифра — твоя середня сума за 3 місяці.",
    n_limit_over: "Ліміт «{c}» перевищено на {a}", n_limit_near: "«{c}»: використано {p}% ліміту",
    debts: "Борги", debts_sub: "Гроші від батьків і позики", debt_new: "Новий борг", debt_owe: "Мені позичили", debt_owed: "Я позичила",
    debt_person: "Хто", debt_left: "Залишилось", debt_return: "Повернути частину", debt_got_back: "Мені повернули", debt_closed: "Повернуто повністю",
    debt_acc_in: "Гроші прийшли на", debt_acc_out: "З рахунку", debt_no_tx: "— не записувати операцію", mark_parents: "Подарунок від батьків",
    mark_debt: "Це в борг", mark_repay: "Це повернення боргу", debt_history: "Історія", debt_i_owe: "Я винна", debt_they_owe: "Мені винні",
    debt_returned: "Повернуто", debt_pick: "Який борг?", debt_repay_of: "Повернення боргу", debt_del: "Видалити борг", debt_none: "Відкритих боргів немає",
    expense: "Витрата", income1: "Дохід", transfer: "Переказ", amount: "Сума", title: "Назва", category: "Категорія",
    account: "Рахунок", to_account: "На рахунок", date: "Дата", time: "Час", comment: "Коментар", period: "Періодичність",
    p_week: "щотижня", p_month: "щомісяця", p_year: "щороку", currency: "Валюта", remember: "Завжди так для «{m}»",
    history_here: "Покупки тут", times: "{n} раз(и) · {s}", receipt: "Чек", mcc: "MCC", source: "Джерело",
    src_mono: "Монобанк", src_applepay: "Apple Pay", src_import: "Виписка", src_manual: "Вручну",
    saved: "Збережено", deleted: "Видалено", voice_title: "Скажи або напиши", voice_hint: "Наприклад: «Сьогодні 250 гривень у Сільпо з монобанку»",
    listen: "Говорити", listening: "Слухаю…", recognize: "Розпізнати", conv: "Конвертер валют", rate_upd: "Оновлено {t} · {s}",
    buy: "Купівля", sell: "Продаж", nbu: "НБУ", afford_title: "Можу собі дозволити?", afford_ph: "Скільки коштує покупка?",
    check: "Перевірити", a_yes: "Так, можеш дозволити!", a_wait: "Краще трохи почекати", a_no: "Зараз покупка небажана",
    left_after: "Залишиться після покупки", pct_budget: "Це {p}% твого місячного бюджету", reserves_safe: "Резерви й недоторканний запас не постраждають",
    daily_after: "Денний ліміт стане {a} замість {b}", over_by: "Не вистачає {a} до кінця місяця", notifs: "Сповіщення",
    n_sub_soon: "{n} — списання {d}, {a}", n_found: "Знайдено нових підписок: {n}", n_budget: "Бюджет місяця перевищено на {a}",
    n_sync: "Монобанк давно не оновлювався — відкрий «Більше» → «Оновити»", no_notifs: "Нових сповіщень немає",
    connect_mono: "Підключити / оновити Монобанк", load_history: "Історія", add_card: "Додати картку Привату",
    import_st: "Завантажити виписку", import_hint: "Приват24 → картка → Виписка → Excel або CSV",
    apply_plan: "Застосувати план", plan_note: "Розраховано за останні 3 місяці: доходи {i}, витрати {e} на місяць",
    edit: "Змінити", reserve_name: "Назва резерву", start_balance: "Поточна сума", description: "Опис",
    protected_hint: "Не враховувати як доступні гроші", from_card: "З картки", just_add: "Просто додати",
    spend_cash: "Витратила", to_card: "На картку", from: "Звідки", where: "Куди", hide_card: "Приховати",
    wallet_name: "Назва картки у Wallet", card_mask: "Картка в листах Привату (напр. 5*50)", opening: "Залишок зараз", tap_hint: "Натисни на операцію, щоб змінити категорію",
    empty_ops: "Операцій за цей період немає", login: "Увійти", email: "Пошта", password: "Пароль",
    scan_wait: "Читаю чек…", scan_fail: "Не вдалося", scan_twin: "Це оплата «{d}» {a} — додати до неї чек", new_op: "Нова операція",
    split: "Розбити по категоріях", daily_lim: "Ліміт на день {a}", small_buys: "{n} дрібних покупок до 100 ₴ на {a}",
    top_merch_i: "Найбільше грошей іде в {m} — {a}", cat_up: "{c}: на {p}% більше, ніж минулого періоду",
    cat_down: "{c}: на {p}% менше, ніж минулого періоду", max_buy: "Найдорожча покупка — {m}, {a}",
    max_day: "Найдорожчий день — {d}, {a}", savings_more: "Цього місяця можна відкласти більше — ще {a}",
  },
  ru: {
    morning: "Доброе утро", day: "Добрый день", evening: "Добрый вечер",
    nav_home: "Главная", nav_an: "Аналитика", nav_money: "Деньги", nav_subs: "Подписки", nav_more: "Ещё",
    today: "Сегодня", week: "Неделя", month: "Месяц",
    avail_today: "Доступно сегодня", avail_week: "Доступно до конца недели", avail_month: "Остаток бюджета",
    spent_of: "Потрачено {a} из {b}", no_budget: "Установи месячный бюджет, чтобы видеть дневной лимит",
    set_budget: "Установить бюджет", income_m: "Доходы (месяц)", expense_m: "Расходы (месяц)",
    q_add: "Добавить", q_voice: "Голосом", q_scan: "Сканер", q_conv: "Конвертер", can_afford: "Могу себе позволить?",
    last_ops: "Последние операции", all: "Все", plan: "План накоплений", plan_sub: "Рекомендация на основе доходов и расходов",
    p_min: "Минимум", p_want: "Желательно", p_max: "Максимум", no_data: "Пока мало данных — нужен хотя бы месяц операций",
    upcoming: "Ближайшие списания", nothing_yet: "Пока ничего нет",
    an_title: "Аналитика", m3: "3 мес.", m6: "6 мес.", year: "Год", spent: "Потрачено", income: "Доходы", expenses: "Расходы",
    diff: "Разница", avg_check: "Средний чек", ops_count: "Операций", by_cat: "Категории", top_merch: "Кому платили больше всего",
    months_cmp: "Сравнение месяцев", insights: "Инсайты", vs_prev: "к прошлому периоду",
    money: "Деньги", accounts: "Счета", reserves: "Резервы", operations: "Операции", total: "Общий баланс",
    synced: "обновлено {t}", never: "ещё не обновлялось", jars: "Банки Монобанка", goals: "Цели",
    cash_total: "Наличные и резервы", add_reserve: "Новый резерв", topup: "Пополнить", withdraw: "Снять", move: "Переместить",
    protected: "Неприкосновенный", target: "Цель", search: "Поиск", all_cards: "Все счета", all_cats: "Все категории",
    all_types: "Все типы", sort_date: "По дате", sort_amount: "По сумме",
    subs: "Подписки", active: "Активные", found: "Найденные", archive: "Архив", per_month: "/ месяц", per_year: "в год",
    add_sub: "Добавить подписку", next_charge: "Следующее списание: {d}", found_q: "Похоже, это регулярная подписка. Добавить?",
    yes_sub: "Да, подписка", no_sub: "Нет", more: "Ещё", profile: "Профиль", name: "Имя", language: "Язык",
    budget: "Бюджет на месяц", savings_plan: "План накоплений на месяц", banks: "Банки и счета", rules: "Правила категорий",
    logout: "Выйти", save: "Сохранить", cancel: "Отмена", delete: "Удалить", sure: "Точно?", close: "Закрыть",
    cats_my: "Мои категории", cats_sub: "Свои категории и подкатегории", cat_new: "Новая категория", cat_edit: "Категория", cat_name: "Название", cat_emoji: "Значок",
    cat_parent: "Входит в", cat_top: "— отдельная категория", cat_subs: "Подкатегории", cat_hint: "Подкатегория считается внутри родительской: в лимитах и аналитике её расходы добавляются к родительской категории.",
    cat_del_hint: "Операции из этой категории перейдут в родительскую (или в «Другое»).", cat_all: "Всё",
    reminders: "Напоминания", rem_new: "Новое напоминание", rem_days: "Напомнить", rem_d0: "в тот же день", rem_d1: "за 1 день", rem_d2: "за 2 дня", rem_d3: "за 3 дня", rem_d7: "за неделю",
    p_once: "один раз", rem_done: "Выполнено", rem_cal: "Добавить в Календарь iPhone", rem_amount_opt: "Сумма (необязательно)", n_rem: "{n} — {d}", rem_when: "Когда",
    limits: "Лимиты на категории", limits_short: "Лимиты", limit_left: "осталось {a}", limit_over: "превышено на {a}", of_limit: "лимит {a}", avg3: "в среднем",
    limits_hint: "Сколько максимум тратить за месяц. Пустое поле — без лимита. Серая цифра — твоя средняя сумма за 3 месяца.",
    n_limit_over: "Лимит «{c}» превышен на {a}", n_limit_near: "«{c}»: использовано {p}% лимита",
    debts: "Долги", debts_sub: "Деньги от родителей и займы", debt_new: "Новый долг", debt_owe: "Мне одолжили", debt_owed: "Я одолжила",
    debt_person: "Кто", debt_left: "Осталось", debt_return: "Вернуть часть", debt_got_back: "Мне вернули", debt_closed: "Возвращено полностью",
    debt_acc_in: "Деньги пришли на", debt_acc_out: "Со счёта", debt_no_tx: "— не записывать операцию", mark_parents: "Подарок от родителей",
    mark_debt: "Это в долг", mark_repay: "Это возврат долга", debt_history: "История", debt_i_owe: "Я должна", debt_they_owe: "Мне должны",
    debt_returned: "Возвращено", debt_pick: "Какой долг?", debt_repay_of: "Возврат долга", debt_del: "Удалить долг", debt_none: "Открытых долгов нет",
    expense: "Расход", income1: "Доход", transfer: "Перевод", amount: "Сумма", title: "Название", category: "Категория",
    account: "Счёт", to_account: "На счёт", date: "Дата", time: "Время", comment: "Комментарий", period: "Периодичность",
    p_week: "еженедельно", p_month: "ежемесячно", p_year: "ежегодно", currency: "Валюта", remember: "Всегда так для «{m}»",
    history_here: "Покупки здесь", times: "{n} раз(а) · {s}", receipt: "Чек", mcc: "MCC", source: "Источник",
    src_mono: "Монобанк", src_applepay: "Apple Pay", src_import: "Выписка", src_manual: "Вручную",
    saved: "Сохранено", deleted: "Удалено", voice_title: "Скажи или напиши", voice_hint: "Например: «Сегодня 250 гривен в Сільпо с монобанка»",
    listen: "Говорить", listening: "Слушаю…", recognize: "Распознать", conv: "Конвертер валют", rate_upd: "Обновлено {t} · {s}",
    buy: "Покупка", sell: "Продажа", nbu: "НБУ", afford_title: "Могу себе позволить?", afford_ph: "Сколько стоит покупка?",
    check: "Проверить", a_yes: "Да, можешь позволить!", a_wait: "Лучше немного подождать", a_no: "Сейчас покупка нежелательна",
    left_after: "Останется после покупки", pct_budget: "Это {p}% твоего месячного бюджета", reserves_safe: "Резервы и неприкосновенный запас не пострадают",
    daily_after: "Дневной лимит станет {a} вместо {b}", over_by: "Не хватает {a} до конца месяца", notifs: "Уведомления",
    n_sub_soon: "{n} — списание {d}, {a}", n_found: "Найдено новых подписок: {n}", n_budget: "Бюджет месяца превышен на {a}",
    n_sync: "Монобанк давно не обновлялся — открой «Ещё» → «Обновить»", no_notifs: "Новых уведомлений нет",
    connect_mono: "Подключить / обновить Монобанк", load_history: "История", add_card: "Добавить карту Привата",
    import_st: "Загрузить выписку", import_hint: "Приват24 → карта → Выписка → Excel или CSV",
    apply_plan: "Применить план", plan_note: "Посчитано за последние 3 месяца: доходы {i}, расходы {e} в месяц",
    edit: "Изменить", reserve_name: "Название резерва", start_balance: "Текущая сумма", description: "Описание",
    protected_hint: "Не считать доступными деньгами", from_card: "С карты", just_add: "Просто добавить",
    spend_cash: "Потратила", to_card: "На карту", from: "Откуда", where: "Куда", hide_card: "Скрыть",
    wallet_name: "Название карты в Wallet", card_mask: "Карта в письмах Привата (напр. 5*50)", opening: "Остаток сейчас", tap_hint: "Нажми на операцию, чтобы изменить категорию",
    empty_ops: "Операций за этот период нет", login: "Войти", email: "Почта", password: "Пароль",
    scan_wait: "Читаю чек…", scan_fail: "Не получилось", scan_twin: "Это оплата «{d}» {a} — добавить к ней чек", new_op: "Новая операция",
    split: "Разбить по категориям", daily_lim: "Лимит на день {a}", small_buys: "{n} мелких покупок до 100 ₴ на {a}",
    top_merch_i: "Больше всего денег уходит в {m} — {a}", cat_up: "{c}: на {p}% больше, чем в прошлом периоде",
    cat_down: "{c}: на {p}% меньше, чем в прошлом периоде", max_buy: "Самая дорогая покупка — {m}, {a}",
    max_day: "Самый затратный день — {d}, {a}", savings_more: "В этом месяце можно отложить больше — ещё {a}",
  },
};

let lang = "uk";
export const setLang = (l) => { lang = T[l] ? l : "uk"; document.documentElement.lang = lang === "uk" ? "uk" : "ru"; };
export const getLang = () => lang;
export const locale = () => (lang === "uk" ? "uk-UA" : "ru-RU");
export function t(key, vars = {}) {
  const s = T[lang][key] ?? T.uk[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
}
export const catName = (c) => CATS[catKey(c)][lang === "uk" ? 1 : 2];
export const catEmoji = (c) => CATS[catKey(c)][0];

// Звательный падеж для украинского приветствия: Вікторія → Вікторіє, Оксана → Оксано
export function vocative(name) {
  if (lang !== "uk" || !name) return name;
  if (/ія$/.test(name)) return name.replace(/ія$/, "іє");
  if (/[^і]я$/.test(name)) return name.replace(/я$/, "е");
  if (/а$/.test(name)) return name.replace(/а$/, "о");
  return name;
}
