export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  available: boolean;
  isVeg: boolean;
};

export type MenuCategory = {
  id: string;
  name: string;
  items: MenuItem[];
};

export type Special = {
  id: string;
  name: string;
  price: number;
  description: string;
};

export type WaiterCall = {
  id: string;
  table: string;
  note: string;
  createdAt: string;
  status: "pending" | "done";
};

export type Feedback = {
  id: string;
  createdAt: string;
  table: string;
  itemId: string;
  itemName: string;
  rating: number;
  message: string;
};

export type RestaurantStatus = "pending" | "approved" | "rejected";

export type PushSubscriptionRecord = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  role: "owner" | "staff";
  createdAt: string;
};

export type Restaurant = {
  id: string;
  slug: string;
  status: RestaurantStatus;
  name: string;
  tagline: string;
  phone: string;
  address: string;
  hours: string;
  googleReviewUrl: string;
  upiId: string;
  upiName: string;
  ownerPin: string;
  staffPin: string;
  callWaiterEnabled: boolean;
  specials: Special[];
  categories: MenuCategory[];
  calls: WaiterCall[];
  feedbacks: Feedback[];
  pushSubscriptions?: PushSubscriptionRecord[];
  scanCount: number;
  menuViewCount: number;
  createdAt: string;
};
