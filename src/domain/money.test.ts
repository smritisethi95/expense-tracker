import { toPaise } from "./money";

test.each([
  ["Rs. 1,234.50", 123450],
  ["INR 1234.5", 123450],
  ["₹1,234", 123400],
  ["₹125.50", 12550],
  ["₹1,23,456.07", 12345607],
  ["INR 0.01", 1],
  ["Rs. 0", 0],
])("converts %s to integer paise", (input, expected) => {
  expect(toPaise(input)).toBe(expected);
});

test.each(["", "₹-2", "INR 12,34", "₹0.001", "Rs. 1e3", "₹90071992547409.92"])(
  "rejects invalid or unsafe amount %s",
  (input) => {
    expect(toPaise(input)).toBeNull();
  },
);
