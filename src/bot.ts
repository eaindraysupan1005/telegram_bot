import fs from "fs";
import path from "path";
import { Bot, InlineKeyboard } from "grammy";
import { getSettings } from "./settings";
import { addPayment } from "./payments";

// pending state: userId -> { type, itemName } — persisted to disk so bot restarts don't lose state
const PENDING_PATH = path.join(process.cwd(), "pending.json");
const pendingPayment = new Map<number, { type: string; itemName: string }>();

function loadPending(): void {
  try {
    const raw = fs.readFileSync(PENDING_PATH, "utf-8");
    const obj = JSON.parse(raw) as Record<string, { type: string; itemName: string }>;
    for (const [k, v] of Object.entries(obj)) pendingPayment.set(Number(k), v);
  } catch { /* no file yet, start empty */ }
}

function savePending(): void {
  const obj: Record<string, { type: string; itemName: string }> = {};
  pendingPayment.forEach((v, k) => { obj[k] = v; });
  fs.writeFileSync(PENDING_PATH, JSON.stringify(obj), "utf-8");
}

loadPending();

export function createBot(token: string): Bot {
  const bot = new Bot(token);

  const mainMenu = (): InlineKeyboard => {
    const s = getSettings();
    return new InlineKeyboard()
      .text(s.vipButtonText || "👑 VIP Membership", "vip").row()
      .text(s.dramaButtonText || "🎬 Single Drama Channel", "drama");
  };

  const backOnly = (target: string): InlineKeyboard =>
    new InlineKeyboard().text("🔙 Back", `back_${target}`);

  const dramaListMenu = (): InlineKeyboard => {
    const kb = new InlineKeyboard();
    const { dramaList } = getSettings();
    dramaList.forEach((d, i) => {
      kb.text(d.name, d.id);
      if (i < dramaList.length - 1) kb.row();
    });
    return kb.row().text("🔙 Back", "back_main");
  };

  const payKeyboard = (): InlineKeyboard =>
    new InlineKeyboard()
      .text("✅ ငွေပေးချေပြီးရင် ဒီကိုနှိပ်ပေးပါ", "send_screenshot").row()
      .text("🔙 Back", "back_main");

  bot.command("start", async (ctx) => {
    pendingPayment.delete(ctx.from!.id);
    savePending();
    await ctx.reply("👋 Welcome! Please choose a membership type:", {
      reply_markup: mainMenu(),
    });
  });

  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;
    await ctx.answerCallbackQuery();
    const settings = getSettings();

    if (data === "vip") {
      pendingPayment.set(ctx.from.id, { type: "vip", itemName: "VIP Membership" });
      savePending();
      await ctx.editMessageText(
        settings.vipDescription + "\n\n💳 To proceed, tap the button below after making payment.",
        { reply_markup: payKeyboard() }
      );
    } else if (data === "drama") {
      await ctx.editMessageText("🎬 1 Drama Paid Channel\n\nChoose a drama:", {
        reply_markup: dramaListMenu(),
      });
    } else if (data === "send_screenshot") {
      await ctx.editMessageText(
        "📸 ငွေလွှဲ screenshot လေးပို့ပေးနော်",
        { parse_mode: "Markdown" }
      );
    } else if (data === "back_main") {
      pendingPayment.delete(ctx.from.id);
      savePending();
      await ctx.editMessageText("👋 Please choose a membership type:", {
        reply_markup: mainMenu(),
      });
    } else if (data === "back_drama") {
      await ctx.editMessageText("🎬 1 Drama Paid Channel\n\nChoose a drama:", {
        reply_markup: dramaListMenu(),
      });
    } else {
      const drama = settings.dramaList.find((d) => d.id === data);
      if (drama) {
        pendingPayment.set(ctx.from.id, { type: "drama", itemName: drama.name });
        savePending();
        const parts: string[] = [`🎬 *${drama.name}*`];
        if (drama.description) parts.push(`\n📖 ${drama.description}`);
        if (drama.price) parts.push(`\n💰 *Price:* ${drama.price}`);
        if (settings.paymentDetails) parts.push(`\n🏦 *Payment Details:*\n${settings.paymentDetails}`);
        parts.push(`\n\n💳 ငွေလွှဲပြီးရင် အောက်က ခလုပ်လေးကို နှိပ်ပေးနော်`);
        await ctx.editMessageText(parts.join("\n"), {
          parse_mode: "Markdown",
          reply_markup: payKeyboard(),
        });
      }
    }
  });

  // Receive payment screenshot photo
  bot.on("message:photo", async (ctx) => {
    const pending = pendingPayment.get(ctx.from.id);
    if (!pending) {
      await ctx.reply("Please use /start to begin.");
      return;
    }
    const photo = ctx.message.photo.at(-1)!;
    addPayment({
      userId: ctx.from.id,
      username: ctx.from.username ?? ctx.from.first_name ?? String(ctx.from.id),
      fileId: photo.file_id,
      type: pending.type,
      itemName: pending.itemName,
    });
    pendingPayment.delete(ctx.from.id);
    savePending();
    await ctx.reply(
      "✅Admin က 1နာရီအတွင်းစစ်ပြီး Linkပို့ပေးမယ်နော်.\n\nအားပေးလို့ ကျေးဇူးပါ! 🙏"
    );
  });

  return bot;
}
