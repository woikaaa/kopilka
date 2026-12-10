// Логотипы магазинов и сервисов: по названию операции находим сайт магазина
// и берём его значок (favicon). Если не нашли — показываем эмодзи категории.
// Свой магазин можно добавить строкой: [/регулярное выражение/i, "сайт.ua"]
const MAP = [
  [/атб|atb/i, "atbmarket.com"], [/сільпо|silpo|сильпо/i, "silpo.ua"], [/novus|новус/i, "novus.ua"],
  [/ашан|auchan/i, "auchan.ua"], [/\bфора\b|\bfora\b/i, "fora.ua"], [/varus|варус/i, "varus.ua"],
  [/metro/i, "metro.ua"], [/велмарт|velmart/i, "velmart.ua"], [/eko|еко.?маркет/i, "eko.com.ua"],
  [/mcdonald|макдон/i, "mcdonalds.com"], [/\bkfc\b/i, "kfc.ua"], [/starbucks/i, "starbucks.com"],
  [/aroma kava|арома кава/i, "aromakava.ua"], [/lviv croissants|львівські круасани/i, "lvivcroissants.com"],
  [/пузата хата/i, "puzatahata.ua"], [/glovo/i, "glovoapp.com"], [/uklon|уклон/i, "uklon.com.ua"],
  [/bolt/i, "bolt.eu"], [/uber/i, "uber.com"], [/\bwog\b/i, "wog.ua"], [/okko|окко/i, "okko.ua"], [/socar/i, "socar.ua"],
  [/укрзалізниц|ukrzaliznytsia|uz\.gov/i, "uz.gov.ua"], [/youtube/i, "youtube.com"], [/netflix/i, "netflix.com"],
  [/spotify/i, "spotify.com"], [/icloud/i, "icloud.com"], [/apple\.com|itunes|apple/i, "apple.com"],
  [/google/i, "google.com"], [/megogo/i, "megogo.net"], [/sweet\.tv/i, "sweet.tv"], [/chatgpt|openai/i, "openai.com"],
  [/claude|anthropic/i, "claude.ai"], [/duolingo/i, "duolingo.com"], [/notion/i, "notion.so"],
  [/київстар|kyivstar/i, "kyivstar.ua"], [/vodafone|водафон/i, "vodafone.ua"], [/lifecell|лайфсел/i, "lifecell.ua"],
  [/rozetka|розетка/i, "rozetka.com.ua"], [/нова пошта|nova ?poshta/i, "novaposhta.ua"], [/укрпошта|ukrposhta/i, "ukrposhta.ua"],
  [/meest|міст експрес/i, "meest.com"], [/comfy/i, "comfy.ua"], [/foxtrot|фокстрот/i, "foxtrot.com.ua"],
  [/\beva\b|\bева\b/i, "eva.ua"], [/watsons/i, "watsons.ua"], [/prostor|простор/i, "prostor.ua"], [/makeup/i, "makeup.com.ua"],
  [/notino/i, "notino.ua"], [/анц|anc/i, "anc.ua"], [/подорожник/i, "podorozhnyk.ua"], [/бажаємо здоров/i, "bazhayemo-zdorovya.ua"],
  [/епіцентр|epicentr/i, "epicentrk.ua"], [/temu/i, "temu.com"], [/aliexpress/i, "aliexpress.com"], [/amazon/i, "amazon.com"],
  [/zara/i, "zara.com"], [/h&m|\bhm\b/i, "hm.com"], [/sinsay/i, "sinsay.com"], [/reserved/i, "reserved.com"],
  [/bershka/i, "bershka.com"], [/intertop/i, "intertop.ua"], [/answear/i, "answear.ua"], [/kasta|каста/i, "kasta.ua"],
  [/jysk/i, "jysk.ua"], [/ikea/i, "ikea.com"], [/steam/i, "steampowered.com"], [/playstation/i, "playstation.com"],
  [/planeta kino|планета кіно/i, "planetakino.ua"], [/multiplex|мультиплекс/i, "multiplex.ua"], [/karabas|карабас/i, "karabas.com"],
  [/olx/i, "olx.ua"], [/prom\.ua/i, "prom.ua"], [/allo|алло/i, "allo.ua"], [/moyo/i, "moyo.ua"], [/citrus|цитрус/i, "ctrs.com.ua"],
  [/yakaboo|якабу/i, "yakaboo.ua"], [/coursera/i, "coursera.org"], [/udemy/i, "udemy.com"], [/booking/i, "booking.com"],
  [/airbnb/i, "airbnb.com"], [/ryanair/i, "ryanair.com"], [/wizz/i, "wizzair.com"], [/flixbus/i, "flixbus.com"],
  [/masterzoo|мастерзоо/i, "masterzoo.ua"], [/synevo|синево/i, "synevo.ua"], [/dila|діла/i, "dila.ua"],
  [/yasno|ясно/i, "yasno.com.ua"], [/dtek|дтек/i, "dtek.com"], [/нафтогаз|naftogaz/i, "naftogaz.com"],
  [/монобанк|monobank|mono/i, "monobank.ua"], [/приват|privat/i, "privatbank.ua"],
];

export function logoDomain(text) {
  const s = String(text || "");
  for (const [re, d] of MAP) if (re.test(s)) return d;
  return null;
}
export const logoUrl = (d) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=128`;
