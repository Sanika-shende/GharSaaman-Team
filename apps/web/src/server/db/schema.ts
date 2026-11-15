/**
 * Database schema (Drizzle ORM, SQLite / libSQL dialect).
 * Local development uses a file database; production can point DATABASE_URL at a
 * hosted libSQL (Turso) database without code changes. JSON values are stored as text.
 */
import { relations, sql } from 'drizzle-orm';
import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { randomUUID } from 'node:crypto';

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID().replace(/-/g, '').slice(0, 24));
const createdAt = () =>
  integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date());
const updatedAt = () =>
  integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date());

export type Role = 'CUSTOMER' | 'DESIGNER' | 'SELLER' | 'ADMIN';

export const users = sqliteTable('users', {
  id: id(),
  phone: text('phone').notNull().unique(),
  name: text('name'),
  email: text('email'),
  role: text('role').$type<Role>().notNull().default('CUSTOMER'),
  createdAt: createdAt(),
});

export const otps = sqliteTable(
  'otps',
  {
    id: id(),
    phone: text('phone').notNull(),
    codeHash: text('code_hash').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    usedAt: integer('used_at', { mode: 'timestamp_ms' }),
    createdAt: createdAt(),
  },
  (t) => ({ phoneIdx: index('otps_phone_idx').on(t.phone) }),
);

export const addresses = sqliteTable('addresses', {
  id: id(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  line1: text('line1').notNull(),
  line2: text('line2'),
  city: text('city').notNull(),
  state: text('state').notNull(),
  pincode: text('pincode').notNull(),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
});

export const uploads = sqliteTable('uploads', {
  id: id(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  key: text('key').notNull().unique(),
  url: text('url').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  createdAt: createdAt(),
});

// ---------------- Designer workspace ----------------

export const clients = sqliteTable('clients', {
  id: id(),
  designerId: text('designer_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  phone: text('phone'),
  email: text('email'),
  notes: text('notes'),
  createdAt: createdAt(),
});

// ---------------- Design ----------------

export const projects = sqliteTable(
  'projects',
  {
    id: id(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    /** HomePlan JSON */
    plan: text('plan').notNull(),
    coverUrl: text('cover_url'),
    clientId: text('client_id').references(() => clients.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({ ownerIdx: index('projects_owner_idx').on(t.ownerId) }),
);

export const designs = sqliteTable(
  'designs',
  {
    id: id(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    roomId: text('room_id').notNull(),
    name: text('name').notNull(),
    /** RoomDesign JSON */
    scene: text('scene').notNull(),
    version: integer('version').notNull().default(1),
    shareToken: text('share_token').unique(),
    renderUrl: text('render_url'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({ projectIdx: index('designs_project_idx').on(t.projectId) }),
);

export const designSnapshots = sqliteTable('design_snapshots', {
  id: id(),
  designId: text('design_id')
    .notNull()
    .references(() => designs.id, { onDelete: 'cascade' }),
  version: integer('version').notNull(),
  scene: text('scene').notNull(),
  label: text('label'),
  createdAt: createdAt(),
});

export const comments = sqliteTable('comments', {
  id: id(),
  designId: text('design_id')
    .notNull()
    .references(() => designs.id, { onDelete: 'cascade' }),
  authorId: text('author_id'),
  authorName: text('author_name').notNull(),
  body: text('body').notNull(),
  surface: text('surface'),
  resolved: integer('resolved', { mode: 'boolean' }).notNull().default(false),
  createdAt: createdAt(),
});

export type AiJobKind = 'floorplan' | 'redesign' | 'inpaint' | 'stage' | 'wallscan';
export type AiJobStatus = 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';

export const aiJobs = sqliteTable('ai_jobs', {
  id: id(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  kind: text('kind').$type<AiJobKind>().notNull(),
  status: text('status').$type<AiJobStatus>().notNull().default('QUEUED'),
  input: text('input').notNull(),
  output: text('output'),
  error: text('error'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const proposals = sqliteTable('proposals', {
  id: id(),
  designerId: text('designer_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  projectId: text('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  /** JSON array of design ids */
  designIds: text('design_ids').notNull(),
  title: text('title').notNull(),
  feePaise: integer('fee_paise').notNull().default(0),
  notes: text('notes'),
  status: text('status').$type<'DRAFT' | 'SENT' | 'ACCEPTED' | 'DECLINED'>().notNull().default('DRAFT'),
  shareToken: text('share_token').notNull().unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// ---------------- Commerce ----------------

export const categories = sqliteTable('categories', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  kind: text('kind').notNull(),
  image: text('image'),
  sort: integer('sort').notNull().default(0),
  parentId: text('parent_id'),
});

export type SellerStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export const sellers = sqliteTable('sellers', {
  id: id(),
  userId: text('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  businessName: text('business_name').notNull(),
  gstin: text('gstin'),
  pan: text('pan'),
  bankAccount: text('bank_account'),
  ifsc: text('ifsc'),
  pickupPincode: text('pickup_pincode').notNull(),
  pickupAddress: text('pickup_address'),
  status: text('status').$type<SellerStatus>().notNull().default('PENDING'),
  commissionPct: real('commission_pct').notNull().default(12),
  createdAt: createdAt(),
});

export type ProductStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';

export const products = sqliteTable(
  'products',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    brand: text('brand'),
    sellerId: text('seller_id')
      .notNull()
      .references(() => sellers.id, { onDelete: 'cascade' }),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    kind: text('kind').$type<'furniture' | 'decor' | 'lighting' | 'finish'>().notNull(),
    pricePaise: integer('price_paise').notNull(),
    mrpPaise: integer('mrp_paise').notNull(),
    unit: text('unit').notNull().default('piece'),
    width: integer('width').notNull(),
    depth: integer('depth').notNull(),
    height: integer('height').notNull(),
    shape: text('shape').notNull(),
    color: text('color').notNull(),
    /** JSON [{name, hex}] */
    variants: text('variants').notNull().default('[]'),
    material: text('material'),
    finishType: text('finish_type'),
    /** JSON CoverageSpec */
    coverage: text('coverage'),
    wallMounted: integer('wall_mounted', { mode: 'boolean' }).notNull().default(false),
    model3dUrl: text('model3d_url'),
    usdzUrl: text('usdz_url'),
    /** JSON string[] */
    images: text('images').notNull().default('[]'),
    stock: integer('stock').notNull().default(0),
    leadTimeDays: integer('lead_time_days').notNull().default(5),
    status: text('status').$type<ProductStatus>().notNull().default('PENDING'),
    /** comma separated */
    styleTags: text('style_tags').notNull().default(''),
    ratingAvg: real('rating_avg').notNull().default(0),
    ratingCount: integer('rating_count').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({
    catIdx: index('products_category_idx').on(t.categoryId),
    sellerIdx: index('products_seller_idx').on(t.sellerId),
    statusIdx: index('products_status_idx').on(t.status),
  }),
);

export const carts = sqliteTable('carts', {
  id: id(),
  userId: text('user_id')
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  updatedAt: updatedAt(),
});

export const cartItems = sqliteTable(
  'cart_items',
  {
    id: id(),
    cartId: text('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    qty: real('qty').notNull(),
    variant: text('variant'),
    designId: text('design_id'),
    surface: text('surface'),
  },
  (t) => ({ cartIdx: index('cart_items_cart_idx').on(t.cartId) }),
);

export const wishlistItems = sqliteTable(
  'wishlist_items',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => ({ uniq: uniqueIndex('wishlist_user_product').on(t.userId, t.productId) }),
);

export const reviews = sqliteTable(
  'reviews',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    title: text('title'),
    body: text('body').notNull(),
    photoUrl: text('photo_url'),
    verified: integer('verified', { mode: 'boolean' }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => ({ uniq: uniqueIndex('reviews_user_product').on(t.userId, t.productId) }),
);

export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';

export const orders = sqliteTable(
  'orders',
  {
    id: id(),
    number: text('number').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    status: text('status').$type<OrderStatus>().notNull().default('PENDING_PAYMENT'),
    subtotalPaise: integer('subtotal_paise').notNull(),
    shippingPaise: integer('shipping_paise').notNull(),
    installPaise: integer('install_paise').notNull().default(0),
    discountPaise: integer('discount_paise').notNull().default(0),
    taxPaise: integer('tax_paise').notNull(),
    totalPaise: integer('total_paise').notNull(),
    /** JSON address snapshot */
    address: text('address').notNull(),
    designId: text('design_id'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => ({ userIdx: index('orders_user_idx').on(t.userId) }),
);

export type ItemStatus = 'PLACED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURN_REQUESTED' | 'RETURNED';

export const shipments = sqliteTable('shipments', {
  id: id(),
  orderId: text('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  sellerId: text('seller_id')
    .notNull()
    .references(() => sellers.id),
  provider: text('provider').notNull(),
  awb: text('awb'),
  status: text('status').notNull().default('CREATED'),
  trackingUrl: text('tracking_url'),
  /** JSON [{at, status, note}] */
  events: text('events').notNull().default('[]'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const orderItems = sqliteTable(
  'order_items',
  {
    id: id(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id),
    sellerId: text('seller_id')
      .notNull()
      .references(() => sellers.id),
    title: text('title').notNull(),
    qty: real('qty').notNull(),
    unit: text('unit').notNull(),
    unitPricePaise: integer('unit_price_paise').notNull(),
    amountPaise: integer('amount_paise').notNull(),
    variant: text('variant'),
    status: text('status').$type<ItemStatus>().notNull().default('PLACED'),
    shipmentId: text('shipment_id').references(() => shipments.id),
  },
  (t) => ({ sellerIdx: index('order_items_seller_idx').on(t.sellerId), orderIdx: index('order_items_order_idx').on(t.orderId) }),
);

export const payments = sqliteTable('payments', {
  id: id(),
  orderId: text('order_id')
    .notNull()
    .unique()
    .references(() => orders.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(),
  providerOrderId: text('provider_order_id').notNull().unique(),
  providerPaymentId: text('provider_payment_id'),
  status: text('status').$type<'CREATED' | 'CAPTURED' | 'FAILED' | 'REFUNDED'>().notNull().default('CREATED'),
  amountPaise: integer('amount_paise').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const returnRequests = sqliteTable('return_requests', {
  id: id(),
  orderItemId: text('order_item_id')
    .notNull()
    .references(() => orderItems.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  reason: text('reason').notNull(),
  status: text('status').$type<'REQUESTED' | 'APPROVED' | 'REJECTED' | 'REFUNDED'>().notNull().default('REQUESTED'),
  createdAt: createdAt(),
});

export const payouts = sqliteTable('payouts', {
  id: id(),
  sellerId: text('seller_id')
    .notNull()
    .references(() => sellers.id, { onDelete: 'cascade' }),
  amountPaise: integer('amount_paise').notNull(),
  feePaise: integer('fee_paise').notNull(),
  status: text('status').$type<'PENDING' | 'PAID'>().notNull().default('PENDING'),
  reference: text('reference'),
  /** JSON array of order item ids settled by this payout */
  itemIds: text('item_ids').notNull().default('[]'),
  createdAt: createdAt(),
});

// ---------------- Relations (for db.query.* with `with`) ----------------

export const usersRelations = relations(users, ({ one, many }) => ({
  seller: one(sellers, { fields: [users.id], references: [sellers.userId] }),
  projects: many(projects),
  orders: many(orders),
  addresses: many(addresses),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, { fields: [projects.ownerId], references: [users.id] }),
  client: one(clients, { fields: [projects.clientId], references: [clients.id] }),
  designs: many(designs),
}));

export const designsRelations = relations(designs, ({ one, many }) => ({
  project: one(projects, { fields: [designs.projectId], references: [projects.id] }),
  comments: many(comments),
  snapshots: many(designSnapshots),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  design: one(designs, { fields: [comments.designId], references: [designs.id] }),
}));

export const snapshotsRelations = relations(designSnapshots, ({ one }) => ({
  design: one(designs, { fields: [designSnapshots.designId], references: [designs.id] }),
}));

export const clientsRelations = relations(clients, ({ many }) => ({ projects: many(projects) }));

export const categoriesRelations = relations(categories, ({ many }) => ({ products: many(products) }));

export const sellersRelations = relations(sellers, ({ one, many }) => ({
  user: one(users, { fields: [sellers.userId], references: [users.id] }),
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  seller: one(sellers, { fields: [products.sellerId], references: [sellers.id] }),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  reviews: many(reviews),
}));

export const cartsRelations = relations(carts, ({ many }) => ({ items: many(cartItems) }));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, { fields: [cartItems.cartId], references: [carts.id] }),
  product: one(products, { fields: [cartItems.productId], references: [products.id] }),
}));

export const wishlistRelations = relations(wishlistItems, ({ one }) => ({
  product: one(products, { fields: [wishlistItems.productId], references: [products.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  items: many(orderItems),
  payment: one(payments, { fields: [orders.id], references: [payments.orderId] }),
  shipments: many(shipments),
}));

export const orderItemsRelations = relations(orderItems, ({ one, many }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
  seller: one(sellers, { fields: [orderItems.sellerId], references: [sellers.id] }),
  shipment: one(shipments, { fields: [orderItems.shipmentId], references: [shipments.id] }),
  returns: many(returnRequests),
}));

export const shipmentsRelations = relations(shipments, ({ one, many }) => ({
  order: one(orders, { fields: [shipments.orderId], references: [orders.id] }),
  seller: one(sellers, { fields: [shipments.sellerId], references: [sellers.id] }),
  items: many(orderItems),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));

export const returnsRelations = relations(returnRequests, ({ one }) => ({
  orderItem: one(orderItems, { fields: [returnRequests.orderItemId], references: [orderItems.id] }),
  user: one(users, { fields: [returnRequests.userId], references: [users.id] }),
}));

export const payoutsRelations = relations(payouts, ({ one }) => ({
  seller: one(sellers, { fields: [payouts.sellerId], references: [sellers.id] }),
}));

export const aiJobsRelations = relations(aiJobs, ({ one }) => ({
  user: one(users, { fields: [aiJobs.userId], references: [users.id] }),
}));

export const proposalsRelations = relations(proposals, ({ one }) => ({
  project: one(projects, { fields: [proposals.projectId], references: [projects.id] }),
  designer: one(users, { fields: [proposals.designerId], references: [users.id] }),
}));

export { sql };
