// Определение категории операции. Категории хранятся ключами (groceries, cafe…),
// названия на украинском/русском лежат в i18n.js.
// Этот же файл используется на сервере (копия в supabase/functions/_shared/categorize.js — меняй оба).
// Порядок: 1) твои правила  2) переводы между своими  3) ключевые слова  4) MCC-код.

export const EXPENSE_KEYS = [
  "groceries", "cafe", "transport", "health", "beauty", "clothes", "home", "utilities", "subscriptions",
  "travel", "education", "gifts", "pets", "fun", "delivery", "shopping", "transfers", "finance", "cash", "other",
];
export const INCOME_KEYS = ["salary", "scholarship", "sidejob", "cashback", "transfers_in", "gift_in", "parents", "refund", "other_in"];
export const TRANSFER_KEYS = ["own", "savings", "debt"];

// Подсказки для ИИ (распознавание чеков)
export const CATEGORY_HINTS = {
  groceries: "продукты, супермаркет", cafe: "кафе, рестораны, кофе, доставка еды", transport: "транспорт, такси, топливо, проезд",
  health: "аптека, лекарства, врачи", beauty: "косметика, уход, салоны", clothes: "одежда и обувь",
  home: "дом, ремонт, бытовая химия, хозтовары", utilities: "коммунальные услуги, связь, интернет",
  subscriptions: "подписки на сервисы", travel: "путешествия, отели, билеты", education: "обучение, книги, курсы",
  gifts: "подарки и цветы", pets: "животные, зоотовары", fun: "развлечения, кино, игры", delivery: "почта и доставка",
  shopping: "техника, маркетплейсы, прочие покупки", transfers: "переводы людям", finance: "комиссии, страховки, банки",
  cash: "снятие наличных", other: "другое",
};

const KEYWORDS = [
  [/атб|atb|сільпо|silpo|сильпо|novus|новус|ашан|auchan|фора|fora|varus|варус|metro|еко.?маркет|eko|велмарт|velmart|копійочка|рукавичка|thrash|траш|лоток|marketopt/i, "groceries"],
  [/mcdonald|макдон|kfc|starbucks|aroma kava|арома кава|lviv croissants|львівські круасани|пузата хата|glovo|bolt food|кав'ярня|кафе|coffee|кава|ресторан|pizza|піца|суші|sushi/i, "cafe"],
  [/uklon|уклон|bolt|uber|opti|такс[иі]|taxi|wog|okko|окко|socar|upg|amic|brsm|метрополітен|kyiv digital|київ цифровий|укрзалізниц|ukrzaliznytsia|проїзд|транспорт/i, "transport"],
  [/netflix|spotify|youtube|apple\.com|itunes|icloud|google one|megogo|sweet\.tv|chatgpt|openai|claude|anthropic|duolingo|notion|подписк|підписк/i, "subscriptions"],
  [/київстар|kyivstar|vodafone|водафон|lifecell|лайфсел|воля|volia|тріолан|triolan|datagroup|київенерго|yasno|ясно|київгаз|нафтогаз|водоканал|осбб|комунал|dtek|дтек/i, "utilities"],
  [/аптека|apteka|подорожник|анц|бажаємо здоров|синево|synevo|dila|діла|клініка|стоматолог|медичн/i, "health"],
  [/\beva\b|ева|watsons|prostor|простор|makeup|notino|барбер|перукар|салон|манікюр/i, "beauty"],
  [/zara|h&m|reserved|sinsay|lc waikiki|bershka|pull&bear|mango|intertop|answear|kasta|каста|colin/i, "clothes"],
  [/jysk|ikea|леруа|leroy|нова лінія|nova linia|епіцентр|epicentr/i, "home"],
  [/нова пошта|nova ?poshta|novaposhta|укрпошта|ukrposhta|meest|міст експрес/i, "delivery"],
  [/rozetka|розетка|prom\.ua|olx|aliexpress|temu|amazon|comfy|foxtrot|фокстрот|allo|алло|moyo|citrus|цитрус|istore/i, "shopping"],
  [/kino|кіно|multiplex|мультиплекс|planeta kino|планета кіно|steam|playstation|концерт|karabas|карабас|театр/i, "fun"],
  [/yakaboo|якабу|книгарня|coursera|udemy|prometheus|прометеус|університет|навчан|освіт|курси|репетитор|школа|ліцей|коледж/i, "education"],
  [/booking|airbnb|ryanair|wizz|lot\.com|готель|hotel|hostel|flixbus/i, "travel"],
  [/зоо|zoo|masterzoo|мастерзоо|ветерин|vet/i, "pets"],
  [/квіти|цвет|flowers|flora/i, "gifts"],
  [/комісі|комисси|страхув|insurance/i, "finance"],
];

const MCC = [
  [[5411, 5412, 5422, 5441, 5451, 5462, 5499, 5300, 5331], "groceries"],
  [[5812, 5813, 5814], "cafe"],
  [[4121, 5541, 5542, 5983, 5172, 4111, 4112, 4131, 4784, 4789, 4011, 7523], "transport"],
  [[4812, 4814, 4816, 4899, 4900], "utilities"],
  [[5815, 5816, 5817, 5818, 5968], "subscriptions"],
  [[5912, 5122, 8011, 8021, 8031, 8041, 8042, 8043, 8049, 8050, 8062, 8071, 8099], "health"],
  [[5611, 5621, 5631, 5641, 5651, 5655, 5661, 5681, 5691, 5699, 5948], "clothes"],
  [[5977, 7230, 7297, 7298], "beauty"],
  [[8211, 8220, 8241, 8244, 8249, 8299, 5942, 5943, 5192], "education"],
  [[5200, 5211, 5251, 5712, 5713, 5714, 5718, 5719, 5261, 7210, 7211], "home"],
  [[7832, 7841, 7922, 7929, 7991, 7994, 7996, 7997, 7999, 7941], "fun"],
  [[5992, 5947, 5945, 5193], "gifts"],
  [[742, 5995], "pets"],
  [[4215, 9402], "delivery"],
  [[3000, 4511, 4722, 7011, 4411, 4582], "travel"],
  [[5045, 5732, 5734, 5722, 5946, 5311, 5399, 5964, 5969], "shopping"],
  [[6300, 6012, 6051, 6211, 6540, 6538], "finance"],
  [[6010, 6011], "cash"],
  [[4829], "transfers"],
];

export function mccCategory(mcc) {
  const n = Number(mcc);
  if (!n) return null;
  if (n >= 3000 && n <= 3299) return "travel"; // авиакомпании
  if (n >= 3500 && n <= 3999) return "travel"; // отели
  for (const [codes, cat] of MCC) if (codes.includes(n)) return cat;
  return null;
}

const OWN_TRANSFER = /^(з|на|from|to) (чорн|біл|залізн|фіолетов|платинов|гривнев|доларов|євров|єпідтримк|банк|конверт|своєї|власн)|^(з|на) картки? .*монобанк|поповнення банки|^з банки|^на банку|між своїми|на свою карт|зі своєї карт|з власної карт|на власну карт|конверт|own account/i;
const INCOME_KW = [
  [/зарплат|заробітн|salary|payroll|з\/п/i, "salary"],
  [/стипенд/i, "scholarship"],
  [/кешбек|кешбэк|cashback/i, "cashback"],
  [/повернення|возврат|refund/i, "refund"],
];

/**
 * @param {{text?:string, mcc?:number, amount:number, ownIbans?:string[], counterIban?:string}} op
 * @param {{pattern:string, category:string, kind?:string}[]} rules
 * @returns {{category:string, kind:'expense'|'income'|'transfer'}}
 */
export function categorize(op, rules = []) {
  const text = String(op.text || "");
  const low = text.toLowerCase();
  const income = op.amount > 0;
  for (const r of rules) {
    if (r.pattern && low.includes(String(r.pattern).toLowerCase())) {
      return { category: r.category, kind: r.kind || (income ? "income" : "expense") };
    }
  }
  if ((op.counterIban && (op.ownIbans || []).includes(op.counterIban)) || OWN_TRANSFER.test(text.trim())) {
    return { category: "own", kind: "transfer" };
  }
  if (income) {
    for (const [re, cat] of INCOME_KW) if (re.test(text)) return { category: cat, kind: "income" };
    if (Number(op.mcc) === 4829 || /від:|переказ|transfer/i.test(text)) return { category: "transfers_in", kind: "income" };
    return { category: "other_in", kind: "income" };
  }
  for (const [re, cat] of KEYWORDS) if (re.test(text)) return { category: cat, kind: "expense" };
  return { category: mccCategory(op.mcc) || "other", kind: "expense" };
}
