// Centralized mock data. createSeedData() builds a realistic three-month history
// for a mess, relative to today's date, so the demo always looks current.
// It is deterministic (same mess -> same numbers) and only runs in the browser.

import { addDays, endOfMonth, format, startOfMonth, subDays, subMonths } from "date-fns";
import type {
  AppData,
  Deposit,
  Expense,
  MealEntry,
  Member,
  MessInfo,
  PaymentMethod,
  Role,
  Room,
  RoomType,
  Settings,
} from "./types";

export const DEFAULT_MESSES: MessInfo[] = [
  { id: "shantinibash", name: "Shantinibash Mess", address: "House 14, Road 6, Mirpur 10, Dhaka" },
  { id: "padma", name: "Padma Boys Mess", address: "House 32/A, Road 15, Dhanmondi, Dhaka" },
];

export const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  language: "en",
  currency: "symbol",
  currentMessId: "shantinibash",
  viewAs: {},
  messes: DEFAULT_MESSES,
  notificationPrefs: {
    "Meal reminder": true,
    "Deposit request": true,
    "Payment reminder": true,
    "Bazar entry": true,
    Announcement: true,
    Poll: true,
    Maintenance: true,
  },
  defaultMeals: { breakfast: false, lunch: true, dinner: true },
  weekStartsOn: 6,
  hideBalance: false,
};

interface MessTemplate {
  seed: number;
  members: { name: string; phone: string; role: Role; room: number | null }[];
  rooms: { number: string; type: RoomType; rent: number; capacity: number }[];
}

const TEMPLATES: Record<string, MessTemplate> = {
  shantinibash: {
    seed: 11,
    members: [
      { name: "Tanvir Ahmed", phone: "01712-345678", role: "Admin", room: 0 },
      { name: "Rakib Hasan", phone: "01815-224466", role: "Manager", room: 0 },
      { name: "Sabbir Rahman", phone: "01911-908172", role: "Member", room: 1 },
      { name: "Mehedi Hasan Emon", phone: "01620-551234", role: "Member", room: 1 },
      { name: "Arif Hossain", phone: "01733-778899", role: "Member", room: 2 },
      { name: "Nayeem Islam", phone: "01521-436587", role: "Member", room: 2 },
      { name: "Shuvo Das", phone: "01876-112233", role: "Member", room: 2 },
      { name: "Fahim Chowdhury", phone: "01319-664422", role: "Member", room: 3 },
    ],
    rooms: [
      { number: "101", type: "Double", rent: 7000, capacity: 2 },
      { number: "102", type: "Double", rent: 7000, capacity: 2 },
      { number: "201", type: "Shared", rent: 9000, capacity: 3 },
      { number: "202", type: "Single", rent: 4500, capacity: 1 },
      { number: "203", type: "Single", rent: 4500, capacity: 1 },
    ],
  },
  padma: {
    seed: 29,
    members: [
      { name: "Tanvir Ahmed", phone: "01712-345678", role: "Member", room: 1 },
      { name: "Imran Kabir", phone: "01711-090807", role: "Admin", room: 0 },
      { name: "Jubayer Alam", phone: "01912-334455", role: "Manager", room: 0 },
      { name: "Sourav Saha", phone: "01670-889900", role: "Member", room: 1 },
      { name: "Rifat Mahmud", phone: "01533-212121", role: "Member", room: 2 },
    ],
    rooms: [
      { number: "A1", type: "Double", rent: 9000, capacity: 2 },
      { number: "A2", type: "Double", rent: 8500, capacity: 2 },
      { number: "A3", type: "Single", rent: 5500, capacity: 1 },
      { number: "A4", type: "Single", rent: 5000, capacity: 1 },
    ],
  },
};

const BAZAR_ITEMS = [
  "Chicken, potato, onion, eggs",
  "Rui fish, potol, spinach",
  "Beef, potato, green chilli",
  "Eggs, masoor dal, vegetables",
  "Pangas fish, cauliflower, tomato",
  "Vegetables, spices, soybean oil",
  "Tilapia, lau, coriander",
  "Chicken, cabbage, garlic, ginger",
];

const METHODS: PaymentMethod[] = ["bKash", "Cash", "Nagad", "bKash", "Bank transfer"];

/** Small deterministic random number generator (mulberry32). */
function createRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const day = (d: Date) => format(d, "yyyy-MM-dd");

export function createSeedData(messId: string, today: Date): AppData {
  const template = TEMPLATES[messId] ?? TEMPLATES["shantinibash"]!;
  const random = createRandom(template.seed);
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));

  const rooms: Room[] = template.rooms.map((r, i) => ({ id: `${messId}-r${i + 1}`, ...r }));

  const members: Member[] = template.members.map((m, i) => ({
    id: `${messId}-m${i + 1}`,
    name: m.name,
    phone: m.phone,
    email: `${m.name.toLowerCase().replace(/[^a-z]+/g, ".")}@gmail.com`,
    joinDate: day(subMonths(startOfMonth(today), 4 + ((i * 5) % 14))),
    roomId: m.room === null ? null : (rooms[m.room]?.id ?? null),
    role: m.role,
    mealOn: true,
  }));
  // members is never empty, so these lookups are safe.
  const member = (i: number) => members[i % members.length]!;
  const me = member(0);
  const manager = members.find((m) => m.role === "Manager") ?? me;

  const rentOf = (m: Member) => {
    const room = rooms.find((r) => r.id === m.roomId);
    if (!room) return 0;
    return room.rent / members.filter((x) => x.roomId === room.id).length;
  };

  const meals: MealEntry[] = [];
  const expenses: Expense[] = [];
  const deposits: Deposit[] = [];
  let n = 0;
  const id = (prefix: string) => `${messId}-${prefix}${++n}`;

  for (let back = 2; back >= 0; back--) {
    const first = startOfMonth(subMonths(today, back));
    const last = back === 0 ? today : endOfMonth(first);
    const days = last.getDate();

    for (let d = 1; d <= days; d++) {
      const date = day(addDays(first, d - 1));

      for (const m of members) {
        const away = random() < 0.06;
        meals.push({
          id: id("meal"),
          date,
          memberId: m.id,
          breakfast: !away && random() < 0.55 ? 1 : 0,
          lunch: away ? 0 : random() < 0.85 ? 1 : random() < 0.5 ? 0.5 : 0,
          dinner: away ? 0 : random() < 0.92 ? 1 : 0,
          guest: random() < 0.04 ? 1 : 0,
        });
      }

      if (d % 2 === 1) {
        const monthly = d === 1;
        expenses.push({
          id: id("exp"),
          date,
          amount: monthly ? between(380, 460) * 10 : between(16, 30) * members.length * 10,
          paidBy: member(d).id,
          category: monthly ? "Grocery" : "Bazar",
          description: monthly
            ? "Rice (50kg), oil, lentils for the month"
            : BAZAR_ITEMS[between(0, BAZAR_ITEMS.length - 1)]!,
          receipt: null,
        });
      }
    }

    const fixed: [number, Expense["category"], number, string][] = [
      [1, "Other", 500 * members.length, "Cook (khala) salary"],
      [2, "Internet", 1000, "Broadband 20 Mbps"],
      [3, "Gas", 1080, "Titas gas, double burner"],
      [5, "Electricity", between(280, 360) * 10, "DESCO electricity bill"],
      [6, "Water", 500, "WASA water bill"],
      [12, "Maintenance", between(3, 8) * 100, "Kitchen tap and light repair"],
    ];
    for (const [d, category, amount, description] of fixed) {
      if (d > days) continue;
      expenses.push({
        id: id("exp"),
        date: day(addDays(first, d - 1)),
        amount,
        paidBy: d % 2 === 0 ? manager.id : me.id,
        category,
        description,
        receipt: null,
      });
    }

    members.forEach((m, i) => {
      const firstDay = 1 + (i % 4);
      if (firstDay <= days) {
        deposits.push({
          id: id("dep"),
          date: day(addDays(first, firstDay - 1)),
          memberId: m.id,
          amount: Math.round((rentOf(m) + between(30, 38) * 100) / 100) * 100,
          method: METHODS[i % METHODS.length]!,
          reference: `TXN${between(100000, 999999)}`,
          status: "Approved",
        });
      }
      const secondDay = 14 + (i % 3);
      if (secondDay <= days) {
        deposits.push({
          id: id("dep"),
          date: day(addDays(first, secondDay - 1)),
          memberId: m.id,
          amount: between(12, 26) * 100,
          method: METHODS[(i + 2) % METHODS.length]!,
          reference: `TXN${between(100000, 999999)}`,
          status: "Approved",
        });
      }
    });
  }

  // Two requests waiting for the manager's approval.
  deposits.push(
    {
      id: id("dep"),
      date: day(today),
      memberId: member(2).id,
      amount: 2000,
      method: "bKash",
      reference: "BK7H2L9QX1",
      status: "Pending",
    },
    {
      id: id("dep"),
      date: day(subDays(today, 1)),
      memberId: member(4).id,
      amount: 1500,
      method: "Nagad",
      reference: "NG55A810PZ",
      status: "Pending",
    },
  );

  // Bazar duty: every second day, from the start of this month to 10 days ahead.
  const schedule: AppData["schedule"] = [];
  const monthStart = startOfMonth(today);
  for (let d = monthStart, i = 0; d <= addDays(today, 10); d = addDays(d, 2), i++) {
    schedule.push({
      id: id("duty"),
      date: day(d),
      memberId: member(i).id,
      note: i % 3 === 0 ? "Fish day" : i % 3 === 1 ? "Chicken and vegetables" : "",
      done: d < today && day(d) !== day(today),
    });
  }

  const at = (daysAgo: number, hour: number, minute = 0) => {
    const d = subDays(today, daysAgo);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };
  const fridayOffset = (5 - today.getDay() + 7) % 7 || 7;
  const nextFriday = addDays(today, fridayOffset);
  const deadline = addDays(nextFriday, -1);
  deadline.setHours(20, 0, 0, 0);

  const food = (pollNo: number, names: [string, string | null][]) =>
    names.map(([name, image], i) => ({ id: `${messId}-p${pollNo}o${i + 1}`, name, image }));
  const votes = (pollNo: number, picks: number[]) => {
    const result: Record<string, string> = {};
    picks.forEach((option, i) => {
      // The first member (you) has not voted in the active poll yet.
      const voter = members[pollNo === 1 ? i + 1 : i];
      if (voter) result[voter.id] = `${messId}-p${pollNo}o${option}`;
    });
    return result;
  };

  return {
    members,
    rooms,
    meals,
    expenses,
    deposits,
    schedule,
    announcements: [
      {
        id: id("ann"),
        title: "Deposit by the 5th, please",
        body: "Everyone please clear this month's deposit by the 5th so bazar is not delayed.",
        date: day(subDays(today, 1)),
        authorId: manager.id,
      },
      {
        id: id("ann"),
        title: "Khala is on leave this Friday",
        body: "No cooking on Friday morning. Lunch will be arranged from the weekend poll winner.",
        date: day(subDays(today, 3)),
        authorId: manager.id,
      },
      {
        id: id("ann"),
        title: "Water tank cleaning on Saturday",
        body: "Water supply will be off from 10am to 1pm. Store water beforehand.",
        date: day(subDays(today, 6)),
        authorId: me.id,
      },
    ],
    notifications: [
      {
        id: id("ntf"),
        type: "Poll",
        title: "New weekend poll",
        body: "Vote for this Friday's special meal before Thursday 8pm.",
        time: at(0, 9, 15),
        read: false,
        link: "/polls",
      },
      {
        id: id("ntf"),
        type: "Deposit request",
        title: `${member(2).name} requested a deposit approval`,
        body: "৳2,000 via bKash is waiting for approval.",
        time: at(0, 8, 40),
        read: false,
        link: "/deposits",
      },
      {
        id: id("ntf"),
        type: "Meal reminder",
        title: "Update tomorrow's meals",
        body: "Turn your meal off before 10pm if you will be away tomorrow.",
        time: at(0, 7, 0),
        read: false,
        link: "/meals",
      },
      {
        id: id("ntf"),
        type: "Bazar entry",
        title: `${member(1).name} added a bazar entry`,
        body: "Chicken, potato, onion, eggs.",
        time: at(1, 19, 20),
        read: false,
        link: "/expenses",
      },
      {
        id: id("ntf"),
        type: "Announcement",
        title: "Deposit by the 5th, please",
        body: "Everyone please clear this month's deposit by the 5th.",
        time: at(1, 10, 5),
        read: true,
        link: "/dashboard",
      },
      {
        id: id("ntf"),
        type: "Maintenance",
        title: "Kitchen exhaust fan: in progress",
        body: "The electrician is coming tomorrow morning.",
        time: at(2, 16, 30),
        read: true,
        link: "/maintenance",
      },
      {
        id: id("ntf"),
        type: "Payment reminder",
        title: "Internet bill is due",
        body: "Broadband bill of ৳1,000 is due on the 7th.",
        time: at(3, 11, 0),
        read: true,
        link: "/expenses",
      },
    ],
    messages: [
      { id: id("msg"), memberId: member(1).id, text: "Bazar done. Got good rui fish today 🐟", time: at(0, 9, 5) },
      { id: id("msg"), memberId: member(3).id, text: "Nice! Is the gas cylinder okay or should we call?", time: at(0, 9, 12) },
      { id: id("msg"), memberId: me.id, text: "Gas is fine, Titas line is back since morning.", time: at(0, 9, 20) },
      { id: id("msg"), memberId: member(4).id, text: "I'll be late tonight, keep my dinner please 🙏", time: at(0, 13, 45) },
      { id: id("msg"), memberId: member(2).id, text: "Sent my deposit on bKash, please approve.", time: at(0, 14, 2) },
      { id: id("msg"), memberId: me.id, text: "Got it, will approve after checking.", time: at(0, 14, 10) },
      { id: id("msg"), memberId: member(1).id, text: "Everyone vote in the Friday poll. Kacchi is losing 😅", time: at(0, 17, 30) },
    ],
    polls: [
      {
        id: `${messId}-poll1`,
        title: "What should we cook this Friday?",
        description: "Friday lunch special. The winner goes on the bazar list for Thursday evening.",
        createdBy: manager.id,
        deadline: deadline.toISOString(),
        status: "Active",
        options: food(1, [
          ["Chicken Biryani", "/images/chicken-biryani.jpg"],
          ["Beef Tehari", "/images/beef-tehari.jpg"],
          ["Kacchi Biryani", "/images/kacchi-biryani.jpg"],
          ["Chicken Roast & Polao", "/images/roast-polao.jpg"],
          ["Special Khichuri", "/images/khichuri.jpg"],
        ]),
        votes: votes(1, [2, 1, 2, 4, 3, 2]),
      },
      {
        id: `${messId}-poll2`,
        title: "Rainy Saturday dinner",
        description: "Forecast says rain all weekend. Pick the comfort food.",
        createdBy: manager.id,
        deadline: at(5, 20),
        status: "Closed",
        options: food(2, [
          ["Special Khichuri", "/images/khichuri.jpg"],
          ["Beef Tehari", "/images/beef-tehari.jpg"],
          ["Chicken Roast & Polao", "/images/roast-polao.jpg"],
        ]),
        votes: votes(2, [1, 1, 2, 1, 3, 1, 2, 1]),
      },
      {
        id: `${messId}-poll3`,
        title: "Month-end feast",
        description: "One big meal before the monthly accounts are closed.",
        createdBy: me.id,
        deadline: at(13, 20),
        status: "Completed",
        options: food(3, [
          ["Kacchi Biryani", "/images/kacchi-biryani.jpg"],
          ["Chicken Biryani", "/images/chicken-biryani.jpg"],
          ["Beef Tehari", "/images/beef-tehari.jpg"],
        ]),
        votes: votes(3, [1, 1, 2, 1, 3, 2, 1, 1]),
      },
    ],
    maintenance: [
      {
        id: id("mnt"),
        title: "Kitchen exhaust fan not working",
        description: "The exhaust fan stopped yesterday. Kitchen gets very smoky while cooking.",
        category: "Electricity",
        priority: "High",
        status: "In Progress",
        date: day(subDays(today, 2)),
        memberId: member(3).id,
        image: null,
        response: "Called the electrician, he is coming tomorrow morning.",
      },
      {
        id: id("mnt"),
        title: "Low water pressure in the second bathroom",
        description: "Shower and tap pressure is very low since Monday.",
        category: "Water",
        priority: "Medium",
        status: "Pending",
        date: day(subDays(today, 1)),
        memberId: me.id,
        image: null,
        response: "",
      },
      {
        id: id("mnt"),
        title: "WiFi drops in the back room",
        description: "The connection disconnects every few minutes in the room furthest from the router.",
        category: "Internet",
        priority: "Low",
        status: "Pending",
        date: day(subDays(today, 4)),
        memberId: member(members.length - 1).id,
        image: null,
        response: "",
      },
      {
        id: id("mnt"),
        title: "Stairs not cleaned this week",
        description: "The cleaner missed the stairs and the rooftop this week.",
        category: "Cleaning",
        priority: "Low",
        status: "Resolved",
        date: day(subDays(today, 9)),
        memberId: member(2).id,
        image: null,
        response: "Spoke with the caretaker. Cleaned on Tuesday.",
      },
    ],
    tolet: [
      {
        id: id("let"),
        title: "Single room with attached bath",
        location: "Mirpur 10, Block C",
        rent: 6500,
        availableFrom: day(addDays(today, 12)),
        roomType: "Single",
        contactName: me.name,
        contactPhone: me.phone,
        description: "South-facing single room on the 3rd floor. Gas, lift and generator included.",
        image: "/images/room-single.jpg",
        postedBy: me.id,
      },
      {
        id: id("let"),
        title: "One seat in a shared room",
        location: "Mohammadpur, Tajmahal Road",
        rent: 3200,
        availableFrom: day(addDays(today, 5)),
        roomType: "Seat",
        contactName: member(1).name,
        contactPhone: member(1).phone,
        description: "One seat free in a two-person room. Students preferred, meals available in the mess.",
        image: "/images/room-shared.jpg",
        postedBy: member(1).id,
      },
      {
        id: id("let"),
        title: "Double room with balcony",
        location: "Dhanmondi 15",
        rent: 11000,
        availableFrom: day(addDays(today, 28)),
        roomType: "Double",
        contactName: member(3).name,
        contactPhone: member(3).phone,
        description: "Large room with a balcony, 5 minutes from the main road. Suitable for two job holders.",
        image: "/images/room-balcony.jpg",
        postedBy: member(3).id,
      },
    ],
    products: [
      {
        id: id("prd"),
        name: "Walton table fan",
        category: "Electronics",
        price: 1800,
        condition: "Good",
        sellerId: member(2).id,
        phone: member(2).phone,
        description: "16 inch table fan, used for one summer. Works perfectly, all three speeds.",
        image: "/images/table-fan.jpg",
        sold: false,
      },
      {
        id: id("prd"),
        name: "Study chair with writing pad",
        category: "Furniture",
        price: 900,
        condition: "Good",
        sellerId: me.id,
        phone: me.phone,
        description: "Sturdy steel-frame chair with a folding writing pad. Selling because I bought a table.",
        image: "/images/study-chair.jpg",
        sold: false,
      },
      {
        id: id("prd"),
        name: "Wooden reading table",
        category: "Furniture",
        price: 2500,
        condition: "Fair",
        sellerId: member(3).id,
        phone: member(3).phone,
        description: "4ft reading table with one drawer. A few scratches on the top.",
        image: "/images/reading-table.jpg",
        sold: false,
      },
      {
        id: id("prd"),
        name: "Single mattress (4 inch)",
        category: "Bedding",
        price: 1500,
        condition: "Like new",
        sellerId: member(4).id,
        phone: member(4).phone,
        description: "Used for three months only, with cover. Leaving the mess next month.",
        image: "/images/mattress.jpg",
        sold: false,
      },
      {
        id: id("prd"),
        name: "Rice cooker 1.8L",
        category: "Kitchen",
        price: 1200,
        condition: "Good",
        sellerId: member(1).id,
        phone: member(1).phone,
        description: "Miyako rice cooker with steamer tray. Cooks for four people.",
        image: "/images/rice-cooker.jpg",
        sold: false,
      },
      {
        id: id("prd"),
        name: "Mini refrigerator (50L)",
        category: "Electronics",
        price: 7500,
        condition: "Good",
        sellerId: member(members.length - 1).id,
        phone: member(members.length - 1).phone,
        description: "Small single-door fridge, two years old. Good for a single room.",
        image: "/images/mini-fridge.jpg",
        sold: false,
      },
    ],
  };
}
