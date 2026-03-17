import "dotenv/config";
import { loadSettings } from "./settings";
import { loadPayments } from "./payments";
import { createBot } from "./bot";
import { createServer } from "./server";

const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) throw new Error("BOT_TOKEN is missing in .env");

const PORT = parseInt(process.env.PORT || "3000", 10);

async function main() {
  loadSettings();
  loadPayments();

  const bot = createBot(BOT_TOKEN as string);
  const server = createServer(bot);

  server.listen(PORT, () => {
    console.log(`Admin panel → http://localhost:${PORT}`);
  });

  // bot.start() runs forever — do not await
  bot.start({ onStart: () => console.log("Bot is running...") }).catch(console.error);
}

main().catch(console.error);
