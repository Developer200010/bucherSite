// ---------- Types ----------
import beefHomeImage from './assets/hero-img/beef.png'
import chickenHomeImage from './assets/hero-img/chicken.png'
import goatHomeImage from './assets/hero-img/goat.png'
import lambHomeImage from './assets/hero-img/lamb.png'
import minceHomeImage from './assets/hero-img/mince.png'

export type Role = 'customer' | 'coordinator' | 'admin' | 'owner'

export type OrderStatus =
  | 'New'
  | 'Assigned'
  | 'In Process'
  | 'Ready for Pickup'
  | 'Delayed Pickup'
  | 'Missed Pickup'
  | 'Cancelled'
  | 'Complete'

export const ORDER_STATUSES: OrderStatus[] = [
  'New',
  'Assigned',
  'In Process',
  'Ready for Pickup',
  'Delayed Pickup',
  'Missed Pickup',
  'Cancelled',
  'Complete',
]

export interface User {
  id: string
  name: string
  phone: string
  email: string
  role: Role
  storeId?: string // coordinators: assigned store · owners: owned store
  password?: string // staff & shop-owner demo accounts only
}

export interface Store {
  id: string
  name: string
  area: string
  address: string
  phone: string
  openHour: number // 24h
  closeHour: number // 24h
  active: boolean
  paused: boolean // coordinator paused order acceptance
  image: string
  rating?: number
  description?: string
  // ----- Shop-owner fields (independent shop model) -----
  ownerId?: string
  logo?: string // data URL or remote URL
  gallery?: string[] // landing-page images; first is the cover
  categories?: Category[] // categories the shop sells; undefined = all
  commissionRate?: number // platform commission, 0..1
  onboardedAt?: number
}

/** Default platform commission charged on each completed order. */
export const PLATFORM_COMMISSION = 0.02

export interface CleaningOption {
  label: string
  loss: number // expected weight loss, 0..1
}

export interface Product {
  id: string
  sku: string
  name: string
  category: Category
  description: string
  image: string
  pricePerKg: number // master price; live price comes from Business Central
  weights: number[] // kg
  cuts: string[]
  cleaning: CleaningOption[]
  portions: string[]
  tag?: string
}

export interface CartItem {
  key: string
  productId: string
  name: string
  image: string
  sku: string
  weight: number
  cut: string
  cleaning: string
  cleaningLoss: number
  portion: string
  qty: number
  unitPrice: number // accepted price at time of adding
  ackWeight: boolean
  ackCleaning: boolean
}

export interface Order {
  id: string
  ref: string
  customerId: string
  customerName: string
  phone: string
  storeId: string
  items: CartItem[]
  total: number
  pickupDate: string // yyyy-mm-dd
  pickupWindow: number // index into PICKUP_WINDOWS
  status: OrderStatus
  butcherId?: string
  cancelRequest?: 'pending' | 'rejected'
  reminderSent?: boolean
  notes?: string
  createdAt: number
  history: { status: OrderStatus | 'Cancellation requested' | 'Cancellation rejected'; at: number }[]
}

export interface Butcher {
  id: string
  storeId: string
  name: string
  available: boolean
}

export interface SmsLog {
  id: string
  to: string
  text: string
  at: number
}

// ---------- Static config ----------
export const CATEGORIES = ['Beef', 'Goat', 'Lamb', 'Chicken', 'Fish'] as const
export type Category = (typeof CATEGORIES)[number]

export const PICKUP_WINDOWS = [
  { start: 10, end: 12, label: '10 AM – 12 PM' },
  { start: 12, end: 14, label: '12 PM – 2 PM' },
  { start: 14, end: 16, label: '2 PM – 4 PM' },
  { start: 16, end: 18, label: '4 PM – 6 PM' },
  { start: 18, end: 20, label: '6 PM – 8 PM' },
  { start: 20, end: 22, label: '8 PM – 10 PM' },
]

/** Past and currently-active windows are disabled for new orders (SOW 7.4). */
export function isWindowAvailable(index: number, now = new Date()): boolean {
  const hour = now.getHours() + now.getMinutes() / 60
  return hour < PICKUP_WINDOWS[index].start
}

const u = (id: string, w = 1400) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`

export const IMG = {
  hero: u('1558030006-450675393462', 2000),
  heritage: u('1607623814075-e51df1bdc82f'),
  steak: u('1546964124-0cce460f38ef'),
  rawBeef: u('1603048297172-c92544798d5a'),
  mince: u('1588168333986-5078d3ae3976'),
  chicken: u('1604503468506-a8da13d82791'),
  fish: u('1519708227418-c8fd9a32b7a2'),
  ribs: u('1544025162-d76694265947'),
  skewers: u('1555939594-58d7cb561ad1'),
  plated: u('1600891964092-4316c288032e'),
  spices: u('1596040033229-a9821ebd058d'),
  lamb: u('1514516345957-556ca7d90a29'),
}

export const CATEGORY_IMAGES: Record<Category, string> = {
  Beef: IMG.rawBeef,
  Goat: IMG.ribs,
  Lamb: IMG.lamb,
  Chicken: IMG.chicken,
  Fish: IMG.fish,
}

export const HOME_CATEGORY_CARDS = [
  { label: 'Beef', image: beefHomeImage, category: 'Beef' as Category },
  { label: 'Goat', image: goatHomeImage, category: 'Goat' as Category },
  { label: 'Lamb', image: lambHomeImage, category: 'Lamb' as Category },
  { label: 'Chicken', image: chickenHomeImage, category: 'Chicken' as Category },
  { label: 'Mince', image: minceHomeImage, category: null },
] as const

// ---------- Seed data (demo only — replace with client data) ----------
export const SEED_STORES: Store[] = [
  {
    id: 'thorncliffe',
    name: 'Prime Cut Market',
    area: 'Thorncliffe Park',
    address: 'Thorncliffe Park, Toronto, ON',
    phone: '+1 (416) 000-0001',
    openHour: 9,
    closeHour: 22,
    active: true,
    paused: false,
    image: IMG.heritage,
    ownerId: 'u-owner',
    commissionRate: PLATFORM_COMMISSION,
    rating: 4.9,
    description: 'Our neighbourhood counter for hand-cut halal meat, everyday cuts and same-day pickup.',
  },
  {
    id: 'mississauga',
    name: 'The Fresh Butcher',
    area: 'Mississauga',
    address: 'Mississauga, ON',
    phone: '+1 (905) 000-0002',
    openHour: 9,
    closeHour: 22,
    active: true,
    paused: false,
    image: IMG.plated,
    rating: 4.8,
    description: 'Fresh chicken, beef and goat prepared to your preference by our friendly counter team.',
  },
  {
    id: 'scarborough',
    name: 'Heritage Halal Meats',
    area: 'Scarborough',
    address: 'Scarborough, ON',
    phone: '+1 (416) 000-0003',
    openHour: 10,
    closeHour: 21,
    active: true,
    paused: false,
    image: IMG.skewers,
    rating: 4.9,
    description: 'A trusted Scarborough stop for curry cuts, premium grills and ready-to-collect orders.',
  },
  {
    id: 'brampton',
    name: 'The Meat Counter',
    area: 'Brampton',
    address: 'Brampton, ON',
    phone: '+1 (905) 000-0004',
    openHour: 9,
    closeHour: 22,
    active: true,
    paused: false,
    image: IMG.rawBeef,
    rating: 4.8,
    description: 'Quality halal cuts for family dinners, weekend gatherings and everything in between.',
  },
  {
    id: 'etobicoke',
    name: 'Urban Butchery',
    area: 'Etobicoke',
    address: 'Etobicoke, ON',
    phone: '+1 (416) 000-0005',
    openHour: 10,
    closeHour: 21,
    active: true,
    paused: false,
    image: IMG.chicken,
    rating: 4.7,
    description: 'Order your favourite cuts online and collect them fresh from our Etobicoke counter.',
  },
]

const BONE_CUTS = ['Curry cut (bone-in)', 'Boneless cubes', 'Mince', 'Whole / uncut']
const FISH_CLEAN: CleaningOption[] = [
  { label: 'Uncleaned', loss: 0 },
  { label: 'Scaled & gutted', loss: 0.15 },
  { label: 'Cleaned, head & tail off', loss: 0.3 },
]
const MEAT_CLEAN: CleaningOption[] = [
  { label: 'Standard trim', loss: 0 },
  { label: 'Fat trimmed', loss: 0.08 },
  { label: 'Extra lean trim', loss: 0.15 },
]
const CHICKEN_CLEAN: CleaningOption[] = [
  { label: 'Skin-on', loss: 0 },
  { label: 'Skinless', loss: 0.12 },
  { label: 'Skinless & cleaned', loss: 0.18 },
]
const PORTIONS = ['Small pieces', 'Medium pieces', 'Large pieces']

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'beef-ribeye', sku: 'BF-1001', name: 'Beef Ribeye Steak', category: 'Beef',
    description: 'Well-marbled ribeye, hand-cut by our butchers. Rich, tender and full of flavour.',
    image: IMG.steak, pricePerKg: 42.99, weights: [0.5, 1, 1.5, 2],
    cuts: ['Steak – 1"', 'Steak – 1.5"', 'Whole / uncut'], cleaning: MEAT_CLEAN, portions: ['Single steaks', 'Pairs'], tag: 'Best seller',
  },
  {
    id: 'beef-boneless', sku: 'BF-1002', name: 'Boneless Beef Cubes', category: 'Beef',
    description: 'Lean boneless beef from the shoulder, ideal for karahi, stews and nihari.',
    image: IMG.rawBeef, pricePerKg: 21.49, weights: [0.5, 1, 2, 3, 5],
    cuts: ['Boneless cubes', 'Strips', 'Mince'], cleaning: MEAT_CLEAN, portions: PORTIONS,
  },
  {
    id: 'beef-mince', sku: 'BF-1003', name: 'Lean Beef Mince', category: 'Beef',
    description: 'Freshly ground to order. Perfect for kebabs, keema and burgers.',
    image: IMG.mince, pricePerKg: 16.99, weights: [0.5, 1, 2, 3],
    cuts: ['Regular grind', 'Double grind (kebab)'], cleaning: MEAT_CLEAN, portions: ['Single pack', 'Split in 500 g packs'],
  },
  {
    id: 'goat-curry', sku: 'GT-2001', name: 'Goat Curry Cut', category: 'Goat',
    description: 'Tender young goat, bone-in and cut for curry. A family favourite.',
    image: IMG.ribs, pricePerKg: 26.99, weights: [1, 2, 3, 5], cuts: BONE_CUTS, cleaning: MEAT_CLEAN, portions: PORTIONS, tag: 'Fresh daily',
  },
  {
    id: 'goat-leg', sku: 'GT-2002', name: 'Goat Leg', category: 'Goat',
    description: 'Whole or portioned leg, great for roasts and slow-cooked dishes.',
    image: IMG.plated, pricePerKg: 28.49, weights: [1.5, 2, 3], cuts: ['Whole leg', 'Curry cut (bone-in)', 'Boneless cubes'], cleaning: MEAT_CLEAN, portions: PORTIONS,
  },
  {
    id: 'lamb-chops', sku: 'LB-3001', name: 'Lamb Chops', category: 'Lamb',
    description: 'Frenched rib chops with a tidy fat cap — made for the grill.',
    image: IMG.lamb, pricePerKg: 34.99, weights: [0.5, 1, 2], cuts: ['Single rib', 'Double rib'], cleaning: MEAT_CLEAN, portions: ['Single chops', 'Pairs'], tag: 'Premium',
  },
  {
    id: 'lamb-shoulder', sku: 'LB-3002', name: 'Lamb Shoulder', category: 'Lamb',
    description: 'Succulent shoulder, bone-in for deep flavour in roasts and pulao.',
    image: IMG.skewers, pricePerKg: 24.99, weights: [1, 2, 3], cuts: BONE_CUTS, cleaning: MEAT_CLEAN, portions: PORTIONS,
  },
  {
    id: 'chicken-whole', sku: 'CK-4001', name: 'Whole Chicken', category: 'Chicken',
    description: 'Fresh, hand-slaughtered whole chicken. Cut to your liking.',
    image: IMG.chicken, pricePerKg: 9.99, weights: [1.2, 1.5, 2], cuts: ['Whole', '8 pieces', '12 pieces (curry cut)'], cleaning: CHICKEN_CLEAN, portions: PORTIONS,
  },
  {
    id: 'chicken-boneless', sku: 'CK-4002', name: 'Boneless Chicken Breast', category: 'Chicken',
    description: 'Skinless breast fillets — versatile and lean.',
    image: IMG.spices, pricePerKg: 14.99, weights: [0.5, 1, 2, 3], cuts: ['Whole fillet', 'Cubes', 'Strips', 'Mince'], cleaning: CHICKEN_CLEAN, portions: PORTIONS,
  },
  {
    id: 'fish-salmon', sku: 'FS-5001', name: 'Atlantic Salmon', category: 'Fish',
    description: 'Fresh salmon, filleted or steaked to order.',
    image: IMG.fish, pricePerKg: 29.99, weights: [0.5, 1, 2], cuts: ['Fillet', 'Steaks', 'Whole'], cleaning: FISH_CLEAN, portions: PORTIONS,
  },
]

export const SEED_USERS: User[] = [
  { id: 'u-admin', name: 'Head Office', phone: '', email: 'admin@iqbalfoods.demo', role: 'admin', password: 'admin123' },
  { id: 'u-coord-1', name: 'Thorncliffe Coordinator', phone: '', email: 'thorncliffe@iqbalfoods.demo', role: 'coordinator', storeId: 'thorncliffe', password: 'coord123' },
  { id: 'u-coord-2', name: 'Mississauga Coordinator', phone: '', email: 'mississauga@iqbalfoods.demo', role: 'coordinator', storeId: 'mississauga', password: 'coord123' },
  { id: 'u-owner', name: 'Iqbal Demo Owner', phone: '+14165550100', email: 'owner@iqbalfoods.demo', role: 'owner', storeId: 'thorncliffe', password: 'owner123' },
]

export const SEED_BUTCHERS: Butcher[] = [
  { id: 'b1', storeId: 'thorncliffe', name: 'Rashid', available: true },
  { id: 'b2', storeId: 'thorncliffe', name: 'Imran', available: true },
  { id: 'b3', storeId: 'thorncliffe', name: 'Bilal', available: false },
  { id: 'b4', storeId: 'mississauga', name: 'Kamran', available: true },
  { id: 'b5', storeId: 'mississauga', name: 'Usman', available: true },
]

// ---------- Helpers ----------
export const money = (n: number) =>
  n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD' })

export const kg = (n: number) => (n < 1 ? `${Math.round(n * 1000)} g` : `${n} kg`)

export const uid = () => Math.random().toString(36).slice(2, 10)

export const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Mock of the Business Central inbound pricing API (SOW §6). */
export function fetchBcPrice(product: Product): Promise<number | null> {
  return new Promise((resolve) =>
    setTimeout(() => resolve(product.pricePerKg > 0 ? product.pricePerKg : null), 350),
  )
}

export const STATUS_TONE: Record<OrderStatus, string> = {
  New: 'info',
  Assigned: 'info',
  'In Process': 'warn',
  'Ready for Pickup': 'ok',
  'Delayed Pickup': 'warn',
  'Missed Pickup': 'bad',
  Cancelled: 'bad',
  Complete: 'ok',
}
