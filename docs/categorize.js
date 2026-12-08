// Определение категории операции.
// Один и тот же файл используется в приложении и на сервере
// (копия лежит в supabase/functions/_shared/categorize.js — меняй оба).
//
// Порядок: 1) твои правила  2) ключевые слова в названии магазина  3) MCC-код.

export const EXPENSE_CATEGORIES = [
  "Продукты", "Кафе и рестораны", "Транспорт", "Такси", "Топливо", "Дом", "Коммуналка",
  "Связь и интернет", "Подписки", "Одежда", "Красота", "Здоровье", "Учёба", "Техника",
  "Развлечения", "Подарки", "Маркетплейсы", "Наличные", "Переводы людям", "Другое",
];
export const INCOME_CATEGORIES = [
  "Зарплата", "Стипендия", "Подработка", "Кэшбэк", "Переводы от людей", "Подарок", "Другой доход",
];

// Ключевые слова в описании (регистр не важен)
const KEYWORDS = [
  [/атб|сільпо|silpo|сильпо|novus|новус|ашан|auchan|фора|fora|varus|варус|metro|метро кеш|еко.?маркет|eko|велмарт|velmart|копійочка|рукавичка|thrash|траш/i, "Продукты"],
  [/uklon|уклон|bolt|uber|opti|оптимальне|такси|taxi/i, "Такси"],
  [/wog|okko|окко|socar|upg|amic|brsm|кло |klo /i, "Топливо"],
  [/метрополітен|metro kyiv|kyiv digital|київ цифровий|укрзалізниц|uz\.gov|ukrzaliznytsia|проїзд|транспорт/i, "Транспорт"],
  [/mcdonald|макдон|kfc|starbucks|aroma kava|арома кава|lviv croissants|львівські круасани|пузата хата|glovo|bolt food|кав'ярня|кафе|coffee|кава/i, "Кафе и рестораны"],
  [/netflix|spotify|youtube|apple\.com|itunes|icloud|google one|megogo|sweet\.tv|chatgpt|openai|claude|anthropic|duolingo|notion/i, "Подписки"],
  [/київстар|kyivstar|vodafone|водафон|lifecell|лайфсел|воля|volia|kyivstar|тріолан|triolan|datagroup/i, "Связь и интернет"],
  [/аптека|apteka|подорожник|анц|d\.s\.|бажаємо здоров|синево|synevo|dila|діла|клініка|стоматолог/i, "Здоровье"],
  [/eva|ева|watsons|prostor|простор|makeup|notino|барбер|перукар|салон/i, "Красота"],
  [/rozetka|розетка|prom\.ua|olx|aliexpress|temu|epicentr|епіцентр|amazon/i, "Маркетплейсы"],
  [/comfy|foxtrot|фокстрот|allo|алло|moyo|мойо|citrus|цитрус|ictv|istore/i, "Техника"],
  [/zara|h&m|reserved|sinsay|lc waikiki|bershka|pull&bear|mango|intertop|answear|kasta|каста|colin/i, "Одежда"],
  [/jysk|ikea|леруа|leroy|нова лінія|nova linia|епіцентр к/i, "Дом"],
  [/kino|кіно|multiplex|мультиплекс|planeta kino|планета кіно|steam|playstation|концерт|karabas|карабас|театр/i, "Развлечения"],
  [/yakaboo|якабу|книгарня|книжк|coursera|udemy|prometheus|прометеус/i, "Учёба"],
  [/київенерго|yasno|ясно|київгаз|нафтогаз|водоканал|осбб|комунал|dtek|дтек/i, "Коммуналка"],
];

// MCC-коды (код категории магазина, его присылает банк)
const MCC = [
  [[5411, 5412, 5422, 5441, 5451, 5462, 5499, 5300, 5331], "Продукты"],
  [[5812, 5813, 5814], "Кафе и рестораны"],
  [[4121], "Такси"],
  [[5541, 5542, 5983, 5172], "Топливо"],
  [[4111, 4112, 4131, 4784, 4789, 4011, 3000, 4511], "Транспорт"],
  [[4812, 4814, 4816, 4899], "Связь и интернет"],
  [[5815, 5816, 5817, 5818, 5968], "Подписки"],
  [[4900], "Коммуналка"],
  [[5912, 5122, 8011, 8021, 8031, 8041, 8042, 8043, 8049, 8050, 8062, 8071, 8099], "Здоровье"],
  [[5611, 5621, 5631, 5641, 5651, 5655, 5661, 5681, 5691, 5699, 5948], "Одежда"],
  [[5977, 7230, 7297, 7298], "Красота"],
  [[8211, 8220, 8241, 8244, 8249, 8299, 5942, 5943, 5192], "Учёба"],
  [[5045, 5732, 5734, 5722, 5946], "Техника"],
  [[5200, 5211, 5251, 5712, 5713, 5714, 5718, 5719, 5261, 7210, 7211], "Дом"],
  [[7832, 7841, 7922, 7929, 7991, 7994, 7996, 7997, 7999, 7941], "Развлечения"],
  [[5992, 5947, 5945], "Подарки"],
  [[5311, 5399, 5964, 5969], "Маркетплейсы"],
  [[6010, 6011], "Наличные"],
  [[4829, 6012, 6538, 6540], "Переводы людям"],
];

export function mccCategory(mcc) {
  const n = Number(mcc);
  if (!n) return null;
  for (const [codes, cat] of MCC) if (codes.includes(n)) return cat;
  return null;
}

// Признаки перевода между своими картами/банками (не трата и не доход)
const OWN_TRANSFER = /^(з|на|from|to) (чорн|біл|залізн|фіолетов|платинов|гривнев|доларов|євров|єпідтримк|банк|конверт|своєї|власн)|^(з|на) картки? .*монобанк|поповнення банки|^з банки|^на банку|між своїми|own account/i;
const INCOME_KW = [
  [/зарплат|заробітн|salary|payroll|з\/п/i, "Зарплата"],
  [/стипенд/i, "Стипендия"],
  [/кешбек|кешбэк|cashback/i, "Кэшбэк"],
];

/**
 * @param {{text?:string, mcc?:number, amount:number, ownIbans?:string[], counterIban?:string}} op
 * @param {{pattern:string, category:string, kind?:string}[]} rules — твои правила
 * @returns {{category:string, kind:'expense'|'income'|'transfer'}}
 */
export function categorize(op, rules = []) {
  const text = String(op.text || "");
  const low = text.toLowerCase();
  const income = op.amount > 0;

  // 1. Твои правила — главнее всего
  for (const r of rules) {
    if (r.pattern && low.includes(String(r.pattern).toLowerCase())) {
      return { category: r.category, kind: r.kind || (income ? "income" : "expense") };
    }
  }
  // 2. Переводы между своими счетами
  if ((op.counterIban && (op.ownIbans || []).includes(op.counterIban)) || OWN_TRANSFER.test(text.trim())) {
    return { category: "Между своими", kind: "transfer" };
  }
  // 3. Доходы
  if (income) {
    for (const [re, cat] of INCOME_KW) if (re.test(text)) return { category: cat, kind: "income" };
    if (Number(op.mcc) === 4829 || /від:|переказ|transfer/i.test(text)) return { category: "Переводы от людей", kind: "income" };
    return { category: "Другой доход", kind: "income" };
  }
  // 4. Расходы: сначала ключевые слова, потом MCC
  for (const [re, cat] of KEYWORDS) if (re.test(text)) return { category: cat, kind: "expense" };
  return { category: mccCategory(op.mcc) || "Другое", kind: "expense" };
}
