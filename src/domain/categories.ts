export const categories = [
  "Food & Dining",
  "Groceries",
  "Shopping",
  "Travel",
  "Bills & Utilities",
  "Rent",
  "Income",
  "Transfers",
  "Entertainment",
  "Health",
  "Books",
  "Other",
] as const;

export type Category = (typeof categories)[number];
