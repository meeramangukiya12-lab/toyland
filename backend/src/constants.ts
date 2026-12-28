export const AGE_GROUPS = ["0-2", "3-5", "6-8", "9-12", "13+"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const ORDER_STATUSES = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export const PAYMENT_METHODS = ["CASH_ON_DELIVERY", "CARD_ON_DELIVERY"] as const;
