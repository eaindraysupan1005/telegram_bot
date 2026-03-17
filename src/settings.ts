import fs from "fs";
import path from "path";

export interface Drama {
  id: string;
  name: string;
  description: string;
  price: string;
  channelLink: string;
}

export interface BotSettings {
  vipButtonText: string;
  dramaButtonText: string;
  vipDescription: string;
  vipChannelLink: string;
  paymentDetails: string;
  dramaList: Drama[];
}

const SETTINGS_PATH = path.join(process.cwd(), "settings.json");

const DEFAULT_SETTINGS: BotSettings = {
  vipButtonText: "👑 ဇာတ်လမ်း 15ပုဒ်ပါတဲ့ VIP Channel ဝင်ချင်ပါသလား?",
  dramaButtonText: "🎬 ဇာတ်လမ်းတစ်ပုဒ်ချင်းဝယ်ချင်ပါသလား?",
  vipDescription:
    "👑 VIP Membership\n\nGet unlimited access to ALL drama paid channels.\n\n✔ Access every drama channel\n✔ New episodes added daily\n✔ Priority support\n\nContact an admin to get your VIP access!",
  vipChannelLink: "https://t.me/+your_private_channel_link",
  paymentDetails: "Bank: Example Bank\nAccount Name: Your Name\nAccount Number: 000-0000-000\n\nPlease include your Telegram username in the transfer note.",
  dramaList: [
    { id: "d1", name: "The Princess and the Warrior", description: "A warrior princess fights for her kingdom in this epic tale.", price: "$4.99", channelLink: "https://t.me/+drama1link" },
    { id: "d2", name: "Love in the Moonlight", description: "A romantic story set in the Joseon era.", price: "$4.99", channelLink: "https://t.me/+drama2link" },
    { id: "d3", name: "Crash Landing on You", description: "A South Korean heiress accidentally lands in North Korea.", price: "$4.99", channelLink: "https://t.me/+drama3link" },
    { id: "d4", name: "My Love from the Star", description: "An alien who landed on Earth 400 years ago falls in love.", price: "$4.99", channelLink: "https://t.me/+drama4link" },
    { id: "d5", name: "Goblin", description: "An immortal goblin searches for his human bride.", price: "$4.99", channelLink: "https://t.me/+drama5link" },
  ],
};

let current: BotSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

export function loadSettings(): void {
  try {
    const raw = fs.readFileSync(SETTINGS_PATH, "utf-8");
    current = JSON.parse(raw) as BotSettings;
    console.log("Settings loaded from settings.json");
  } catch {
    console.log("No settings.json found, using defaults.");
    current = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    saveSettings();
  }
}

export function saveSettings(updated?: BotSettings): void {
  if (updated) current = updated;
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(current, null, 2), "utf-8");
}

export function getSettings(): BotSettings {
  return current;
}
