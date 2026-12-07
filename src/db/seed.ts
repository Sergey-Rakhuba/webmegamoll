/**
 * Демо-дані для розробки: категорії з полями, адміністратор, продавці, оголошення з фото,
 * рекламні слоти й події для аналітики. Запуск: pnpm db:seed (очищає таблиці!).
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import sharp from "sharp";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import * as s from "./schema";
import type { CategoryField, Localized } from "./schema";

const client = postgres(process.env.DATABASE_URL ?? "postgres://wm:wm@localhost:5432/webmegamoll");
const db = drizzle(client, { schema: s });

const L = (ro: string, ru: string, uk: string): Localized => ({ ro, ru, uk });
const opt = (value: string, ro: string, ru: string, uk: string) => ({ value, label: L(ro, ru, uk) });

const carFields: CategoryField[] = [
  { key: "make", type: "select", label: L("Marca", "Марка", "Марка"), filter: true, required: true,
    options: ["BMW", "Mercedes-Benz", "Toyota", "Volkswagen", "Audi", "Skoda", "Renault", "Hyundai"].map((m) => opt(m, m, m, m)) },
  { key: "year", type: "number", label: L("Anul fabricației", "Год выпуска", "Рік випуску"), filter: true, required: true },
  { key: "mileage", type: "number", label: L("Rulaj", "Пробег", "Пробіг"), unit: "km", filter: true },
  { key: "fuel", type: "select", label: L("Combustibil", "Топливо", "Паливо"), filter: true,
    options: [opt("petrol", "Benzină", "Бензин", "Бензин"), opt("diesel", "Motorină", "Дизель", "Дизель"), opt("hybrid", "Hibrid", "Гибрид", "Гібрид"), opt("electric", "Electric", "Электро", "Електро"), opt("lpg", "Gaz/Benzină", "Газ/бензин", "Газ/бензин")] },
  { key: "gearbox", type: "select", label: L("Cutia de viteze", "Коробка передач", "Коробка передач"), filter: true,
    options: [opt("manual", "Mecanică", "Механика", "Механіка"), opt("auto", "Automată", "Автомат", "Автомат")] },
  { key: "body", type: "select", label: L("Tip caroserie", "Тип кузова", "Тип кузова"), filter: true,
    options: [opt("sedan", "Sedan", "Седан", "Седан"), opt("suv", "SUV", "Внедорожник", "Позашляховик"), opt("wagon", "Universal", "Универсал", "Універсал"), opt("hatch", "Hatchback", "Хэтчбек", "Хетчбек")] },
  { key: "engine", type: "number", label: L("Capacitate motor", "Объём двигателя", "Об'єм двигуна"), unit: "cm³" },
];

const flatFields: CategoryField[] = [
  { key: "deal", type: "select", label: L("Tip ofertă", "Тип предложения", "Тип пропозиції"), filter: true, required: true,
    options: [opt("sale", "Vânzare", "Продажа", "Продаж"), opt("rent", "Chirie", "Аренда", "Оренда")] },
  { key: "rooms", type: "select", label: L("Număr de camere", "Количество комнат", "Кількість кімнат"), filter: true, required: true,
    options: ["1", "2", "3", "4", "5+"].map((r) => opt(r, r, r, r)) },
  { key: "area", type: "number", label: L("Suprafața totală", "Общая площадь", "Загальна площа"), unit: "m²", filter: true, required: true },
  { key: "floor", type: "number", label: L("Etaj", "Этаж", "Поверх"), filter: true },
  { key: "building", type: "select", label: L("Tip clădire", "Тип здания", "Тип будинку"), filter: true,
    options: [opt("new", "Bloc nou", "Новостройка", "Новобудова"), opt("secondary", "Secundar", "Вторичка", "Вторинний ринок")] },
  { key: "furnished", type: "bool", label: L("Mobilat", "С мебелью", "З меблями"), filter: true },
];

const houseFields: CategoryField[] = [
  { key: "deal", type: "select", label: L("Tip ofertă", "Тип предложения", "Тип пропозиції"), filter: true, required: true,
    options: [opt("sale", "Vânzare", "Продажа", "Продаж"), opt("rent", "Chirie", "Аренда", "Оренда")] },
  { key: "area", type: "number", label: L("Suprafața casei", "Площадь дома", "Площа будинку"), unit: "m²", filter: true, required: true },
  { key: "land", type: "number", label: L("Suprafața terenului", "Площадь участка", "Площа ділянки"), unit: "ari", filter: true },
  { key: "floors", type: "number", label: L("Niveluri", "Этажность", "Поверховість") },
];

const phoneFields: CategoryField[] = [
  { key: "brand", type: "select", label: L("Brand", "Бренд", "Бренд"), filter: true,
    options: ["Apple", "Samsung", "Xiaomi", "Google", "OnePlus"].map((m) => opt(m, m, m, m)) },
  { key: "memory", type: "select", label: L("Memorie", "Память", "Пам'ять"), filter: true,
    options: ["64", "128", "256", "512", "1024"].map((m) => opt(m, `${m} GB`, `${m} ГБ`, `${m} ГБ`)) },
];

const jobFields: CategoryField[] = [
  { key: "schedule", type: "select", label: L("Program", "График", "Графік"), filter: true,
    options: [opt("full", "Normă întreagă", "Полный день", "Повний день"), opt("part", "Jumătate de normă", "Неполный день", "Неповний день"), opt("remote", "La distanță", "Удалённо", "Віддалено")] },
  { key: "experience", type: "select", label: L("Experiență", "Опыт", "Досвід"), filter: true,
    options: [opt("0", "Fără", "Без опыта", "Без досвіду"), opt("1", "1–3 ani", "1–3 года", "1–3 роки"), opt("3", "3+ ani", "3+ лет", "3+ роки")] },
];

type CatSeed = { slug: string; name: Localized; icon: string; price: number; fields?: CategoryField[]; children?: CatSeed[] };

const tree: CatSeed[] = [
  { slug: "transport", name: L("Transport", "Транспорт", "Транспорт"), icon: "car", price: 300, children: [
    { slug: "cars", name: L("Autoturisme", "Легковые авто", "Легкові авто"), icon: "car", price: 400, fields: carFields },
    { slug: "moto", name: L("Motociclete", "Мотоциклы", "Мотоцикли"), icon: "bike", price: 200 },
    { slug: "auto-parts", name: L("Piese auto", "Автозапчасти", "Автозапчастини"), icon: "wrench", price: 75 },
  ] },
  { slug: "real-estate", name: L("Imobiliare", "Недвижимость", "Нерухомість"), icon: "home", price: 300, children: [
    { slug: "apartments", name: L("Apartamente", "Квартиры", "Квартири"), icon: "building", price: 400, fields: flatFields },
    { slug: "houses", name: L("Case", "Дома", "Будинки"), icon: "home", price: 400, fields: houseFields },
    { slug: "commercial", name: L("Spații comerciale", "Коммерческая", "Комерційна"), icon: "store", price: 500 },
  ] },
  { slug: "electronics", name: L("Electronice", "Электроника", "Електроніка"), icon: "phone", price: 75, children: [
    { slug: "phones", name: L("Telefoane", "Телефоны", "Телефони"), icon: "phone", price: 75, fields: phoneFields },
    { slug: "laptops", name: L("Laptopuri", "Ноутбуки", "Ноутбуки"), icon: "laptop", price: 75 },
    { slug: "tv-audio", name: L("TV și audio", "ТВ и аудио", "ТВ і аудіо"), icon: "tv", price: 75 },
  ] },
  { slug: "home-garden", name: L("Casă și grădină", "Дом и сад", "Дім і сад"), icon: "sofa", price: 50 },
  { slug: "fashion", name: L("Haine și accesorii", "Одежда и аксессуары", "Одяг і аксесуари"), icon: "shirt", price: 50 },
  { slug: "jobs", name: L("Locuri de muncă", "Работа", "Робота"), icon: "briefcase", price: 300, fields: jobFields },
  { slug: "services", name: L("Servicii", "Услуги", "Послуги"), icon: "tools", price: 200 },
  { slug: "kids", name: L("Lumea copiilor", "Детский мир", "Дитячий світ"), icon: "baby", price: 50 },
  { slug: "pets", name: L("Animale", "Животные", "Тварини"), icon: "paw", price: 50 },
  { slug: "hobby", name: L("Hobby și sport", "Хобби и спорт", "Хобі та спорт"), icon: "ball", price: 50 },
];

const PALETTES = [
  ["#1a1410", "#c9a45c"], ["#0f1a17", "#3f8f6b"], ["#1a0f12", "#9c2f3f"], ["#10131a", "#4b6cb7"], ["#16120a", "#e0c070"],
];

async function placeholder(label: string, i: number) {
  const [bg, fg] = PALETTES[i % PALETTES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200">
    <defs><radialGradient id="g" cx="30%" cy="25%" r="90%"><stop offset="0" stop-color="${fg}" stop-opacity="0.55"/><stop offset="1" stop-color="${bg}"/></radialGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <circle cx="1250" cy="900" r="380" fill="none" stroke="${fg}" stroke-opacity="0.35" stroke-width="3"/>
    <text x="90" y="1080" font-family="Georgia, serif" font-size="96" fill="#f5efe2" fill-opacity="0.9">${label.replace(/&/g, "&amp;").slice(0, 26)}</text>
  </svg>`;
  const id = `seed${String(i).padStart(4, "0")}`;
  const dir = path.join(process.cwd(), process.env.UPLOAD_DIR ?? "storage/uploads", "listings/se");
  await mkdir(dir, { recursive: true });
  for (const [suffix, width] of [["sm", 400], ["md", 900], ["lg", 1600]] as const) {
    await sharp(Buffer.from(svg)).resize({ width }).webp({ quality: 78 }).toFile(path.join(dir, `${id}-${suffix}.webp`));
  }
  return { base: `/uploads/listings/se/${id}`, width: 1600, height: 1200 };
}

const daysAgo = (d: number) => new Date(Date.now() - d * 864e5);
const daysAhead = (d: number) => new Date(Date.now() + d * 864e5);

async function main() {
  console.log("Очищення таблиць…");
  await client`TRUNCATE events, ad_placements, ad_slots, moderation_log, transactions, favorites, listing_photos, listings, categories, sms_codes, consents, users, settings RESTART IDENTITY CASCADE`;

  console.log("Категорії…");
  const catIds: Record<string, number> = {};
  let sort = 0;
  for (const top of tree) {
    const [row] = await db.insert(s.categories).values({ slug: top.slug, name: top.name, icon: top.icon, sort: sort++, placementPriceCents: top.price, fields: top.fields ?? [] }).returning();
    catIds[top.slug] = row.id;
    for (const ch of top.children ?? []) {
      const [c] = await db.insert(s.categories).values({ parentId: row.id, slug: ch.slug, name: ch.name, icon: ch.icon, sort: sort++, placementPriceCents: ch.price, fields: ch.fields ?? [] }).returning();
      catIds[ch.slug] = c.id;
    }
  }

  console.log("Користувачі…");
  const [admin] = await db.insert(s.users).values({ phone: "+37300000001", name: "Admin", role: "admin", balanceCents: 0, locale: "uk" }).returning();
  const sellers = await db.insert(s.users).values([
    { phone: "+37369000001", name: "Ion Popescu", balanceCents: 2500, createdAt: daysAgo(120) },
    { phone: "+380671234567", name: "Олена Коваль", balanceCents: 1200, createdAt: daysAgo(90) },
    { phone: "+37369000003", name: "AutoLux SRL", accountType: "business", companyName: "AutoLux SRL", verifiedSeller: true, balanceCents: 15000, createdAt: daysAgo(200) },
    { phone: "+37369000004", name: "Casa Nova Imobil", accountType: "business", companyName: "Casa Nova Imobil", verifiedSeller: true, balanceCents: 9000, createdAt: daysAgo(160) },
    { phone: "+48500100200", name: "Marek Nowak", balanceCents: 0, createdAt: daysAgo(30) },
  ]).returning();
  for (const u of [admin, ...sellers]) {
    await db.insert(s.consents).values([
      { userId: u.id, kind: "terms", version: "2026-12-07", ip: "127.0.0.1" },
      { userId: u.id, kind: "personal_data", version: "2026-12-07", ip: "127.0.0.1" },
    ]);
  }

  console.log("Оголошення з фото…");
  type Demo = { cat: string; title: string; price: number; cur: "EUR" | "MDL" | "UAH"; city: string; country: string; seller: number; attrs?: Record<string, string | number | boolean>; cond?: string; vip?: boolean; hl?: boolean; status?: s.Listing["status"] };
  const demos: Demo[] = [
    { cat: "cars", title: "BMW X5 xDrive30d M Sport", price: 38900, cur: "EUR", city: "Chișinău", country: "MD", seller: 2, attrs: { make: "BMW", year: 2019, mileage: 98000, fuel: "diesel", gearbox: "auto", body: "suv", engine: 2993 }, cond: "used", vip: true },
    { cat: "cars", title: "Mercedes-Benz E 220d Avantgarde", price: 27500, cur: "EUR", city: "Chișinău", country: "MD", seller: 2, attrs: { make: "Mercedes-Benz", year: 2018, mileage: 142000, fuel: "diesel", gearbox: "auto", body: "sedan", engine: 1950 }, cond: "used", hl: true },
    { cat: "cars", title: "Toyota RAV4 Hybrid Premium", price: 31200, cur: "EUR", city: "Bălți", country: "MD", seller: 2, attrs: { make: "Toyota", year: 2021, mileage: 54000, fuel: "hybrid", gearbox: "auto", body: "suv" }, cond: "used", vip: true },
    { cat: "cars", title: "Volkswagen Golf 7 1.6 TDI", price: 9800, cur: "EUR", city: "Київ", country: "UA", seller: 1, attrs: { make: "Volkswagen", year: 2015, mileage: 210000, fuel: "diesel", gearbox: "manual", body: "hatch", engine: 1598 }, cond: "used" },
    { cat: "cars", title: "Skoda Octavia Combi Style", price: 18700, cur: "EUR", city: "Warszawa", country: "PL", seller: 4, attrs: { make: "Skoda", year: 2020, mileage: 88000, fuel: "petrol", gearbox: "auto", body: "wagon" }, cond: "used" },
    { cat: "cars", title: "Audi A6 Allroad quattro", price: 34500, cur: "EUR", city: "Chișinău", country: "MD", seller: 2, attrs: { make: "Audi", year: 2019, mileage: 120000, fuel: "diesel", gearbox: "auto", body: "wagon" }, cond: "used" },
    { cat: "cars", title: "Hyundai Tucson 1.6 T-GDI 4WD", price: 24900, cur: "EUR", city: "Одеса", country: "UA", seller: 1, attrs: { make: "Hyundai", year: 2022, mileage: 31000, fuel: "petrol", gearbox: "auto", body: "suv" }, cond: "used", status: "pending_moderation" },
    { cat: "apartments", title: "Apartament 3 camere, Centru, bloc nou", price: 145000, cur: "EUR", city: "Chișinău", country: "MD", seller: 3, attrs: { deal: "sale", rooms: "3", area: 96, floor: 7, building: "new", furnished: true }, vip: true },
    { cat: "apartments", title: "Penthouse cu terasă, Telecentru", price: 289000, cur: "EUR", city: "Chișinău", country: "MD", seller: 3, attrs: { deal: "sale", rooms: "4", area: 180, floor: 12, building: "new", furnished: true }, vip: true },
    { cat: "apartments", title: "2-кімнатна квартира біля парку", price: 72000, cur: "EUR", city: "Львів", country: "UA", seller: 1, attrs: { deal: "sale", rooms: "2", area: 58, floor: 3, building: "secondary", furnished: false }, hl: true },
    { cat: "apartments", title: "Chirie 1 cameră, Botanica", price: 6500, cur: "MDL", city: "Chișinău", country: "MD", seller: 0, attrs: { deal: "rent", rooms: "1", area: 38, floor: 4, building: "secondary", furnished: true } },
    { cat: "apartments", title: "Studio w centrum, 32 m²", price: 2600, cur: "EUR", city: "Kraków", country: "PL", seller: 4, attrs: { deal: "rent", rooms: "1", area: 32, floor: 2, building: "new", furnished: true } },
    { cat: "houses", title: "Casă 210 m², Durlești, teren 6 ari", price: 165000, cur: "EUR", city: "Durlești", country: "MD", seller: 3, attrs: { deal: "sale", area: 210, land: 6, floors: 2 } },
    { cat: "houses", title: "Будинок з садом під Києвом", price: 118000, cur: "EUR", city: "Ірпінь", country: "UA", seller: 1, attrs: { deal: "sale", area: 160, land: 10, floors: 2 }, status: "pending_moderation" },
    { cat: "phones", title: "iPhone 16 Pro 256 GB Desert Titanium", price: 1050, cur: "EUR", city: "Chișinău", country: "MD", seller: 0, attrs: { brand: "Apple", memory: "256" }, cond: "used", hl: true },
    { cat: "phones", title: "Samsung Galaxy S25 Ultra 512 GB", price: 52000, cur: "UAH", city: "Київ", country: "UA", seller: 1, attrs: { brand: "Samsung", memory: "512" }, cond: "new" },
    { cat: "phones", title: "Google Pixel 9 128 GB", price: 13900, cur: "MDL", city: "Bălți", country: "MD", seller: 0, attrs: { brand: "Google", memory: "128" }, cond: "used" },
    { cat: "laptops", title: "MacBook Pro 14 M4 Pro 24/1TB", price: 2350, cur: "EUR", city: "Chișinău", country: "MD", seller: 0, cond: "new", vip: true },
    { cat: "laptops", title: "Lenovo ThinkPad X1 Carbon Gen 12", price: 1400, cur: "EUR", city: "Bucharest", country: "RO", seller: 4, cond: "used" },
    { cat: "tv-audio", title: "Sony Bravia 65\" OLED A80L", price: 23000, cur: "MDL", city: "Chișinău", country: "MD", seller: 0, cond: "used" },
    { cat: "jobs", title: "Manager vânzări auto, salariu + bonus", price: 25000, cur: "MDL", city: "Chișinău", country: "MD", seller: 2, attrs: { schedule: "full", experience: "1" } },
    { cat: "jobs", title: "Frontend-розробник (React), віддалено", price: 2500, cur: "EUR", city: "Київ", country: "UA", seller: 1, attrs: { schedule: "remote", experience: "3" } },
    { cat: "services", title: "Servicii notariale și juridice", price: 500, cur: "MDL", city: "Chișinău", country: "MD", seller: 3 },
    { cat: "services", title: "Ремонт квартир під ключ", price: 120, cur: "EUR", city: "Одеса", country: "UA", seller: 1 },
    { cat: "home-garden", title: "Canapea din piele naturală, Italia", price: 1200, cur: "EUR", city: "Chișinău", country: "MD", seller: 0, cond: "used" },
    { cat: "fashion", title: "Ceas Omega Seamaster Aqua Terra", price: 4200, cur: "EUR", city: "Chișinău", country: "MD", seller: 0, cond: "used", vip: true },
    { cat: "fashion", title: "Сумка Louis Vuitton Neverfull MM", price: 1100, cur: "EUR", city: "Київ", country: "UA", seller: 1, cond: "used", status: "pending_moderation" },
    { cat: "kids", title: "Cărucior Cybex Priam 3 în 1", price: 650, cur: "EUR", city: "Chișinău", country: "MD", seller: 0, cond: "used" },
    { cat: "pets", title: "Pui Golden Retriever cu pedigree", price: 900, cur: "EUR", city: "Orhei", country: "MD", seller: 0 },
    { cat: "hobby", title: "Bicicletă Trek Domane SL 6", price: 2900, cur: "EUR", city: "Chișinău", country: "MD", seller: 0, cond: "used" },
    { cat: "moto", title: "Ducati Monster 937 Plus", price: 11900, cur: "EUR", city: "Chișinău", country: "MD", seller: 2, cond: "used", hl: true },
    { cat: "auto-parts", title: "Jante BMW R19 originale, set", price: 900, cur: "EUR", city: "Chișinău", country: "MD", seller: 2, cond: "used" },
    { cat: "commercial", title: "Spațiu comercial 120 m², prima linie", price: 1800, cur: "EUR", city: "Chișinău", country: "MD", seller: 3 },
  ];

  let i = 0;
  for (const d of demos) {
    const seller = sellers[d.seller];
    const status = d.status ?? "active";
    const age = (i * 7) % 28;
    const [l] = await db.insert(s.listings).values({
      userId: seller.id,
      categoryId: catIds[d.cat],
      title: d.title,
      description: `${d.title}. Stare excelentă, documente în ordine. Vizionare la cerere, posibil schimb.\n\nОтличное состояние, документы в порядке. Відмінний стан, документи в порядку.`,
      price: d.price,
      currency: d.cur,
      country: d.country,
      city: d.city,
      condition: d.cond ?? null,
      attrs: d.attrs ?? {},
      contactPhone: seller.phone,
      socialLinks: seller.accountType === "business" ? ["https://instagram.com/webmegamoll", "https://facebook.com/webmegamoll"] : [],
      chatEnabled: seller.accountType === "business",
      status,
      vipUntil: d.vip ? daysAhead(5) : null,
      highlightUntil: d.hl ? daysAhead(5) : null,
      bumpedAt: daysAgo(age),
      publishedAt: status === "active" ? daysAgo(age) : null,
      expiresAt: status === "active" ? daysAhead(30 - age) : null,
      views: status === "active" ? 40 + ((i * 137) % 900) : 0,
      phoneViews: status === "active" ? 3 + ((i * 31) % 60) : 0,
      createdAt: daysAgo(age + 1),
    }).returning();
    const photos = 1 + (i % 3);
    for (let p = 0; p < photos; p++) {
      const ph = await placeholder(d.title, i * 3 + p);
      await db.insert(s.listingPhotos).values({ listingId: l.id, ...ph, sort: p });
    }
    await db.insert(s.transactions).values({ userId: seller.id, amountCents: -400, kind: "placement", status: "completed", provider: "wallet", listingId: l.id, createdAt: daysAgo(age + 1) });
    i++;
  }

  console.log("Рекламні слоти…");
  const slots = await db.insert(s.adSlots).values([
    { key: "branding", name: "Брендування фону (головна, категорії)", desktopW: 1920, desktopH: 1080, maxKb: 500, pricePerDayCents: 5000 },
    { key: "top", name: "Верхній банер під шапкою", desktopW: 970, desktopH: 250, mobileW: 320, mobileH: 100, maxKb: 150, pricePerDayCents: 2000 },
    { key: "sidebar", name: "Бічна колонка (липка)", desktopW: 300, desktopH: 600, maxKb: 150, pricePerDayCents: 1200 },
    { key: "feed", name: "Нативний блок у стрічці (кожна 8-ма картка)", desktopW: 600, desktopH: 450, mobileW: 600, mobileH: 450, maxKb: 100, pricePerDayCents: 800 },
    { key: "listing", name: "Банер на сторінці оголошення", desktopW: 728, desktopH: 90, mobileW: 300, mobileH: 250, maxKb: 100, pricePerDayCents: 800 },
    { key: "bottom", name: "Нижній банер", desktopW: 728, desktopH: 90, mobileW: 320, mobileH: 50, maxKb: 80, pricePerDayCents: 400 },
  ]).returning();
  const slotId = (k: string) => slots.find((x) => x.key === k)!.id;
  await db.insert(s.adPlacements).values([
    { slotId: slotId("top"), kind: "house", title: "webmegamoll для бізнесу", linkUrl: "/uk/account/new", impressions: 5400, clicks: 61 },
    { slotId: slotId("sidebar"), kind: "house", title: "Перевірений продавець", linkUrl: "/uk/account", impressions: 3900, clicks: 44 },
    { slotId: slotId("feed"), kind: "house", title: "VIP за 9 €", linkUrl: "/uk/account", impressions: 7100, clicks: 120 },
    { slotId: slotId("listing"), kind: "house", title: "Продай швидше з VIP", linkUrl: "/uk/account", impressions: 2600, clicks: 19 },
    { slotId: slotId("bottom"), kind: "google", title: "Google AdSense (вставте код)", googleCode: "<!-- сюди вставляється код AdSense -->" },
  ]);

  console.log("Події аналітики за 30 днів…");
  const active = await db.select().from(s.listings);
  const evRows: (typeof s.events.$inferInsert)[] = [];
  for (let d = 29; d >= 0; d--) {
    const base = 60 + Math.round(40 * Math.sin(d / 4)) + (29 - d) * 4;
    for (let k = 0; k < base; k++) {
      const l = active[(k * 7 + d) % active.length];
      const t = new Date(daysAgo(d).getTime() - ((k * 977) % 86_000) * 1000);
      evRows.push({ type: "view", listingId: l.id, categoryId: l.categoryId, createdAt: t });
      if (k % 9 === 0) evRows.push({ type: "phone_view", listingId: l.id, categoryId: l.categoryId, createdAt: t });
    }
    for (let k = 0; k < 3 + (d % 5); k++) evRows.push({ type: "signup", createdAt: daysAgo(d) });
    for (let k = 0; k < 20 + (d % 7) * 3; k++) evRows.push({ type: "search", meta: { q: ["bmw", "apartament", "iphone", "квартира", "audi"][k % 5] }, createdAt: daysAgo(d) });
  }
  for (let c = 0; c < evRows.length; c += 1000) await db.insert(s.events).values(evRows.slice(c, c + 1000));
  // кілька поповнень гаманця для графіка доходу
  for (let d = 29; d >= 0; d -= 2) {
    await db.insert(s.transactions).values({ userId: sellers[d % sellers.length].id, amountCents: 500 + (d % 4) * 500, kind: "topup", status: "completed", provider: "stub", createdAt: daysAgo(d) });
    await db.insert(s.transactions).values({ userId: sellers[d % sellers.length].id, amountCents: -(150 + (d % 3) * 750), kind: "promotion", status: "completed", provider: "wallet", createdAt: daysAgo(d) });
  }

  console.log("Готово. Адмін: +37300000001 (код SMS видно на екрані входу в тестовому режимі).");
  await client.end();
}

main().catch(async (e) => {
  console.error(e);
  await client.end();
  process.exit(1);
});
