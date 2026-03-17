import fs from "fs";
import path from "path";
import crypto from "crypto";

export interface Payment {
  id: string;
  userId: number;
  username: string;
  fileId: string;      // Telegram file_id of the screenshot
  type: string;        // "vip" | drama name
  itemName: string;
  confirmedAt: string | null;
  confirmed: boolean;
  createdAt: string;
}

const PAYMENTS_PATH = path.join(process.cwd(), "payments.json");

let payments: Payment[] = [];

export function loadPayments(): void {
  try {
    const raw = fs.readFileSync(PAYMENTS_PATH, "utf-8");
    payments = JSON.parse(raw) as Payment[];
    console.log(`Loaded ${payments.length} payments from payments.json`);
  } catch {
    payments = [];
  }
}

function persist(): void {
  fs.writeFileSync(PAYMENTS_PATH, JSON.stringify(payments, null, 2), "utf-8");
}

export function addPayment(data: Omit<Payment, "id" | "confirmed" | "confirmedAt" | "createdAt">): Payment {
  const payment: Payment = {
    ...data,
    id: crypto.randomUUID(),
    confirmed: false,
    confirmedAt: null,
    createdAt: new Date().toISOString(),
  };
  payments.unshift(payment);
  persist();
  return payment;
}

export function getPayments(): Payment[] {
  return payments;
}

export function getPayment(id: string): Payment | undefined {
  return payments.find((p) => p.id === id);
}

export function confirmPayment(id: string): void {
  const p = payments.find((p) => p.id === id);
  if (p) {
    p.confirmed = true;
    p.confirmedAt = new Date().toISOString();
    persist();
  }
}
