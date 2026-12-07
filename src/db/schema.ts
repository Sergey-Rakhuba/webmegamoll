import {
  pgTable,
  pgEnum,
  serial,
  bigserial,
  integer,
  text,
  varchar,
  boolean,
  timestamp,
  jsonb,
  uuid,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type Localized = { ro: string; ru: string; uk: string; en?: string };

/** Опис поля категорії: з нього будуються форма створення і фільтри. */
export type CategoryField = {
  key: string;
  type: "select" | "number" | "text" | "bool";
  label: Localized;
  options?: { value: string; label: Localized }[];
  unit?: string;
  required?: boolean;
  filter?: boolean; // показувати як фільтр у каталозі
};

export const roleEnum = pgEnum("role", ["user", "moderator", "admin"]);
export const accountTypeEnum = pgEnum("account_type", ["private", "business"]);
export const consentKindEnum = pgEnum("consent_kind", ["terms", "personal_data"]);
export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "pending_payment",
  "pending_moderation",
  "active",
  "rejected",
  "expired",
  "archived",
]);
export const currencyEnum = pgEnum("currency", ["EUR", "MDL", "UAH"]);
export const txKindEnum = pgEnum("tx_kind", ["topup", "placement", "promotion", "advertising", "refund", "adjustment"]);
export const txStatusEnum = pgEnum("tx_status", ["pending", "completed", "failed"]);
export const adKindEnum = pgEnum("ad_kind", ["banner", "google", "house"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  phone: varchar("phone", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 120 }),
  email: varchar("email", { length: 200 }),
  role: roleEnum("role").notNull().default("user"),
  accountType: accountTypeEnum("account_type").notNull().default("private"),
  companyName: varchar("company_name", { length: 200 }),
  verifiedSeller: boolean("verified_seller").notNull().default(false),
  balanceCents: integer("balance_cents").notNull().default(0), // гаманець, у євроцентах
  blocked: boolean("blocked").notNull().default(false),
  locale: varchar("locale", { length: 5 }).notNull().default("ro"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Окремі підписи: правила користування і згода на обробку персональних даних. */
export const consents = pgTable("consents", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: consentKindEnum("kind").notNull(),
  version: varchar("version", { length: 20 }).notNull(),
  ip: varchar("ip", { length: 64 }),
  userAgent: text("user_agent"),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
});

export const smsCodes = pgTable("sms_codes", {
  id: serial("id").primaryKey(),
  phone: varchar("phone", { length: 20 }).notNull(),
  codeHash: varchar("code_hash", { length: 128 }).notNull(),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  parentId: integer("parent_id"),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: jsonb("name").$type<Localized>().notNull(),
  icon: varchar("icon", { length: 40 }),
  sort: integer("sort").notNull().default(0),
  placementPriceCents: integer("placement_price_cents").notNull().default(100),
  fields: jsonb("fields").$type<CategoryField[]>().notNull().default([]),
});

export const listings = pgTable(
  "listings",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    categoryId: integer("category_id").notNull().references(() => categories.id),
    title: varchar("title", { length: 140 }).notNull(),
    description: text("description").notNull(),
    price: integer("price"), // у цілих одиницях валюти
    currency: currencyEnum("currency").notNull().default("EUR"),
    country: varchar("country", { length: 2 }).notNull().default("MD"),
    city: varchar("city", { length: 80 }).notNull(),
    condition: varchar("condition", { length: 10 }), // new | used
    attrs: jsonb("attrs").$type<Record<string, string | number | boolean>>().notNull().default({}),
    contactPhone: varchar("contact_phone", { length: 20 }).notNull(),
    socialLinks: jsonb("social_links").$type<string[]>().notNull().default([]),
    chatEnabled: boolean("chat_enabled").notNull().default(false),
    status: listingStatusEnum("status").notNull().default("draft"),
    rejectReason: text("reject_reason"),
    vipUntil: timestamp("vip_until", { withTimezone: true }),
    highlightUntil: timestamp("highlight_until", { withTimezone: true }),
    bumpedAt: timestamp("bumped_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    views: integer("views").notNull().default(0),
    phoneViews: integer("phone_views").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("listings_status_cat_idx").on(t.status, t.categoryId),
    index("listings_user_idx").on(t.userId),
    index("listings_bumped_idx").on(t.bumpedAt),
  ],
);

export const listingPhotos = pgTable("listing_photos", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
  base: varchar("base", { length: 200 }).notNull(), // шлях без суфікса розміру: /uploads/ab/cd -> -sm.webp, -md.webp, -lg.webp
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  sort: integer("sort").notNull().default(0),
});

export const favorites = pgTable(
  "favorites",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    listingId: integer("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.listingId] })],
);

/** Рух коштів гаманця. Баланс у users.balance_cents — сума completed-транзакцій. */
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  amountCents: integer("amount_cents").notNull(), // + поповнення, − списання
  kind: txKindEnum("kind").notNull(),
  status: txStatusEnum("status").notNull().default("pending"),
  provider: varchar("provider", { length: 30 }),
  providerRef: varchar("provider_ref", { length: 120 }),
  listingId: integer("listing_id").references(() => listings.id, { onDelete: "set null" }),
  meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const moderationLog = pgTable("moderation_log", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
  moderatorId: uuid("moderator_id").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 20 }).notNull(), // approve | reject
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Рекламні місця, закладені у верстку. Розміри — граничні: банер масштабується всередині. */
export const adSlots = pgTable("ad_slots", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  desktopW: integer("desktop_w").notNull(),
  desktopH: integer("desktop_h").notNull(),
  mobileW: integer("mobile_w"),
  mobileH: integer("mobile_h"),
  maxKb: integer("max_kb").notNull().default(150),
  pricePerDayCents: integer("price_per_day_cents").notNull().default(500),
});

/** Що показує слот: банер (з кабінету рекламодавця або від адміна), код Google чи внутрішня реклама. */
export const adPlacements = pgTable("ad_placements", {
  id: serial("id").primaryKey(),
  slotId: integer("slot_id").notNull().references(() => adSlots.id, { onDelete: "cascade" }),
  kind: adKindEnum("kind").notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }), // рекламодавець (null — додав адмін)
  paidDays: integer("paid_days"), // скільки днів оплатив рекламодавець; дати ставляться при схваленні
  title: varchar("title", { length: 120 }).notNull(),
  imagePath: varchar("image_path", { length: 200 }),
  mobileImagePath: varchar("mobile_image_path", { length: 200 }),
  linkUrl: text("link_url"),
  googleCode: text("google_code"),
  active: boolean("active").notNull().default(true),
  weight: integer("weight").notNull().default(1),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  impressions: integer("impressions").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Події для аналітики (перегляди, показ телефону, пошук, реєстрації, реклама). */
export const events = pgTable(
  "events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    type: varchar("type", { length: 30 }).notNull(),
    listingId: integer("listing_id"),
    categoryId: integer("category_id"),
    userId: uuid("user_id"),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("events_type_created_idx").on(t.type, t.createdAt), index("events_listing_idx").on(t.listingId)],
);

export const settings = pgTable(
  "settings",
  {
    key: varchar("key", { length: 60 }).notNull(),
    value: jsonb("value").notNull(),
  },
  (t) => [uniqueIndex("settings_key_idx").on(t.key)],
);

export type User = typeof users.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Listing = typeof listings.$inferSelect;
export type ListingPhoto = typeof listingPhotos.$inferSelect;
export type AdSlot = typeof adSlots.$inferSelect;
export type AdPlacement = typeof adPlacements.$inferSelect;
