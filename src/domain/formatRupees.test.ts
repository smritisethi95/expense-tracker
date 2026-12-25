import { formatRupees } from "./money";

test.each([
  [0, "₹0.00"],
  [7, "₹0.07"],
  [99999, "₹999.99"],
  [100000, "₹1,000.00"],
  [12345607, "₹1,23,456.07"],
  [-1234567890, "-₹1,23,45,678.90"],
])("formats %i paise with Indian grouping", (paise, expected) => {
  expect(formatRupees(paise)).toBe(expected);
});
