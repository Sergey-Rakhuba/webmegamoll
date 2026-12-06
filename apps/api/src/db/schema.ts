import { createId } from './id';
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['USER', 'MODERATOR', 'ADMIN']);
export const accountTypeEnum = pgEnum('account_type', ['PERSON', 'BUSINESS']);
export const userStatusEnum = pgEnum('user_status', ['ACTIVE', 'BLOCKED']);
/** TERMS — правила користування сайтом; PERSONAL_DATA — згода на обробку персональних даних */
export const consentKindEnum = pgEnum('consent_kind', ['TERMS', 'PERSONAL_DATA']);

export type ConsentKind = (typeof consentKindEnum.enumValues)[number];

const id = () => text('id').primaryKey().$defaultFn(createId);
const ts = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable('users', {
  id: id(),
  phone: text('phone').notNull().unique(), // E.164, напр. +37369123456
  phoneVerifiedAt: ts('phone_verified_at'),
  name: text('name'),
  email: text('email').unique(),
  role: roleEnum('role').notNull().default('USER'),
  accountType: accountTypeEnum('account_type').notNull().default('PERSON'),
  status: userStatusEnum('status').notNull().default('ACTIVE'),
  locale: text('locale').notNull().default('ro'),
  createdAt: ts('created_at').notNull().defaultNow(),
  updatedAt: ts('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const phoneOtps = pgTable(
  'phone_otps',
  {
    id: id(),
    phone: text('phone').notNull(),
    codeHash: text('code_hash').notNull(),
    expiresAt: ts('expires_at').notNull(),
    attempts: integer('attempts').notNull().default(0),
    consumedAt: ts('consumed_at'),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [index('phone_otps_phone_created_idx').on(t.phone, t.createdAt)],
);

export const consents = pgTable(
  'consents',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: consentKindEnum('kind').notNull(),
    version: text('version').notNull(),
    acceptedAt: ts('accepted_at').notNull().defaultNow(),
    ip: text('ip'),
    userAgent: text('user_agent'),
    revokedAt: ts('revoked_at'),
  },
  (t) => [index('consents_user_kind_idx').on(t.userId, t.kind)],
);

export type User = typeof users.$inferSelect;
