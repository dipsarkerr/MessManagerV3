// All TypeScript interfaces used across MessMate live in this one file.
// Dates are stored as "yyyy-MM-dd" strings, date-times as ISO strings.

export const NAV_PATHS = [
  "/",
  "/dashboard",
  "/meals",
  "/expenses",
  "/deposits",
  "/members",
  "/rooms",
  "/reports",
  "/schedule",
  "/notifications",
  "/chat",
  "/polls",
  "/maintenance",
  "/to-let",
  "/marketplace",
  "/settings",
] as const;
export type NavPath = (typeof NAV_PATHS)[number];

export const ROLES = ["Admin", "Manager", "Member"] as const;
export type Role = (typeof ROLES)[number];

export interface Member {
  id: string;
  name: string;
  phone: string;
  email: string;
  joinDate: string;
  bloodGroup?: string;
  roomId: string | null;
  role: Role;
  /** Meal on/off switch: members with meals off are skipped when a day is auto-filled. */
  mealOn: boolean;
}

export interface MealEntry {
  id: string;
  date: string;
  memberId: string;
  breakfast: number;
  lunch: number;
  dinner: number;
  guest: number;
}

export const EXPENSE_CATEGORIES = [
  "Bazar",
  "Grocery",
  "Electricity",
  "Gas",
  "Water",
  "Internet",
  "Rent",
  "Maintenance",
  "Other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface Expense {
  id: string;
  date: string;
  amount: number;
  paidBy: string;
  category: ExpenseCategory;
  description: string;
  receipt: string | null;
}

export const PAYMENT_METHODS = ["Cash", "bKash", "Nagad", "Bank transfer"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type DepositStatus = "Approved" | "Pending" | "Rejected";

export interface Deposit {
  id: string;
  date: string;
  memberId: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  status: DepositStatus;
}

export const ROOM_TYPES = ["Single", "Double", "Shared"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export interface Room {
  id: string;
  number: string;
  type: RoomType;
  rent: number;
  capacity: number;
}

export interface BazarAssignment {
  id: string;
  date: string;
  memberId: string;
  note: string;
  done: boolean;
}

export const NOTIFICATION_TYPES = [
  "Meal reminder",
  "Deposit request",
  "Payment reminder",
  "Bazar entry",
  "Announcement",
  "Poll",
  "Maintenance",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  time: string;
  read: boolean;
  link: NavPath;
}

export interface ChatMessage {
  id: string;
  memberId: string;
  text: string;
  time: string;
}

export type PollStatus = "Active" | "Closed" | "Completed";

export interface PollOption {
  id: string;
  name: string;
  image: string | null;
}

export interface Poll {
  id: string;
  title: string;
  description: string;
  createdBy: string;
  deadline: string;
  status: PollStatus;
  options: PollOption[];
  /** memberId -> optionId. A map makes "one vote per member" impossible to break. */
  votes: Record<string, string>;
}

export const MAINTENANCE_CATEGORIES = [
  "Electricity",
  "Water",
  "Gas",
  "Internet",
  "Cleaning",
  "Other",
] as const;
export type MaintenanceCategory = (typeof MAINTENANCE_CATEGORIES)[number];
export const PRIORITIES = ["Low", "Medium", "High"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const MAINTENANCE_STATUSES = ["Pending", "In Progress", "Resolved"] as const;
export type MaintenanceStatus = (typeof MAINTENANCE_STATUSES)[number];

export interface MaintenanceRequest {
  id: string;
  title: string;
  description: string;
  category: MaintenanceCategory;
  priority: Priority;
  status: MaintenanceStatus;
  date: string;
  memberId: string;
  image: string | null;
  response: string;
}

export interface ToLetListing {
  id: string;
  title: string;
  location: string;
  rent: number;
  availableFrom: string;
  roomType: RoomType | "Seat";
  contactName: string;
  contactPhone: string;
  description: string;
  image: string | null;
  postedBy: string;
}

export const PRODUCT_CATEGORIES = [
  "Furniture",
  "Electronics",
  "Kitchen",
  "Bedding",
  "Other",
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export const CONDITIONS = ["Like new", "Good", "Fair"] as const;
export type Condition = (typeof CONDITIONS)[number];

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  condition: Condition;
  sellerId: string;
  phone: string;
  description: string;
  image: string | null;
  sold: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
  authorId: string;
}

/** Everything that belongs to one mess. Saved to localStorage as a single object. */
export interface AppData {
  members: Member[];
  meals: MealEntry[];
  expenses: Expense[];
  deposits: Deposit[];
  rooms: Room[];
  schedule: BazarAssignment[];
  notifications: AppNotification[];
  messages: ChatMessage[];
  polls: Poll[];
  maintenance: MaintenanceRequest[];
  tolet: ToLetListing[];
  products: Product[];
  announcements: Announcement[];
}

export interface MessInfo {
  id: string;
  name: string;
  address: string;
}

export type Language = "en" | "bn";
export type Theme = "light" | "dark";
export type CurrencyStyle = "symbol" | "code" | "tk";

/** App-wide preferences, shared by every mess. */
export interface Settings {
  theme: Theme;
  language: Language;
  currency: CurrencyStyle;
  currentMessId: string;
  /** messId -> the member the demo is currently "signed in" as. */
  viewAs: Record<string, string>;
  messes: MessInfo[];
  notificationPrefs: Record<NotificationType, boolean>;
  defaultMeals: { breakfast: boolean; lunch: boolean; dinner: boolean };
  weekStartsOn: 0 | 1 | 6;
  hideBalance: boolean;
}
