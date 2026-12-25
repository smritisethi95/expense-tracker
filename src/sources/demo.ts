import type { RawEmail } from "../domain/types";

const merchants = [
  // Counterparty, January rupees, February rupees
  ["Nimbus Demo Salary", 78000, 78000],
  ["Lakeview Rent", 18000, 18000],
  ["Mango Moon Market", 2480, 2100],
  ["Sunrise Cafe", 320, 425],
  ["City Metro", 600, 450],
  ["Riverbend Bookstore", 899, 525],
  ["Corner Chai", 80, 120],
  ["Harbour Pharmacy", 540, 315],
  ["Garden Grocery", 1450, 1680],
  ["Skyline Taxi", 350, 490],
  ["Lotus Cinema", 650, 920],
  ["Meadow Electricity", 1350, 1210],
  ["Lime Tree Restaurant", 980, 1250],
  ["Northstar Broadband", 799, 799],
  ["Sunset Market", 1850, 990],
] as const;

export function buildDemoEmails(): RawEmail[] {
  const emails: RawEmail[] = [];
  for (const month of ["01", "02"]) {
    const shortMonth = month === "01" ? "Jan" : "Feb";
    merchants.forEach(([party, january, february], index) => {
      const day = String(Math.min(1 + index * 2, 28)).padStart(2, "0");
      const amount = (month === "01" ? january : february) + ".00";
      const id = `demo-2026-${month}-${day}`;
      const receivedAt = `2026-${month}-${day}T10:16:00+05:30`;
      const reference = `2026${month}${day}1234`;
      const subject = "Sahyadri Bank transaction alert";

      if (index % 3 === 0) {
        const salary = index === 0;
        const body = [
          "Sahyadri Bank A/c XX1234",
          salary ? `NEFT CREDIT: INR ${amount}` : `UPI DEBIT: INR ${amount}`,
          `On: ${day}/${month}/2026 10:15 IST`,
          `${salary ? "From" : "To"}: ${party}`,
          `Ref: S${reference}`,
        ].join("\n");
        emails.push({ id, receivedAt, from: "alerts@sahyadribank.example.com", subject, body });
      } else if (index % 3 === 1) {
        const date = `${day}-${shortMonth}-26 10:15`;
        const body = `Rs ${amount} debited from a/c **5678 on ${date} via UPI to ${party}. UPI Ref No ${reference}.`;
        emails.push({ id, receivedAt, from: "alerts@gangabank.example.com", subject: "Ganga Bank debit alert", body });
      } else {
        const date = `${day} ${shortMonth} 2026 at 10:15:30`;
        const body = `Your Konark Credit Card XX7788 was used for INR ${amount} at ${party} on ${date}. Ref: C${reference}.`;
        emails.push({ id, receivedAt, from: "noreply@konarkbank.example.com", subject: "Konark card alert", body });
      }
    });
  }

  emails.push(
    {
      id: "demo-otp",
      from: "alerts@gangabank.example.com",
      subject: "Login OTP",
      body: "Your Ganga Bank login OTP is 123456. Valid for five minutes.",
      receivedAt: "2026-01-10T09:10:00+05:30",
    },
    {
      id: "demo-statement",
      from: "noreply@konarkbank.example.com",
      subject: "January statement ready",
      body: "Dear Customer, your Konark Bank statement for January is ready.",
      receivedAt: "2026-02-01T08:00:00+05:30",
    },
  );
  return emails;
}
