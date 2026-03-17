import express, { Request, Response, NextFunction } from "express";
import path from "path";
import { Bot } from "grammy";
import { getSettings, saveSettings, BotSettings } from "./settings";
import { addPayment, getPayments, confirmPayment, getPayment } from "./payments";

export function createServer(bot: Bot): express.Application {
  const app = express();
  app.use(express.json({ limit: "10mb" }));
  app.use(express.static(path.join(process.cwd(), "public")));

  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

  if (!ADMIN_PASSWORD) {
    console.warn("⚠  ADMIN_PASSWORD not set — admin API is unprotected!");
  }

  function requireAuth(req: Request, res: Response, next: NextFunction): void {
    if (!ADMIN_PASSWORD) return next();
    const auth = req.headers.authorization;
    if (auth !== `Bearer ${ADMIN_PASSWORD}`) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    next();
  }

  app.get("/api/settings", requireAuth, (_req: Request, res: Response) => {
    res.json(getSettings());
  });

  app.post("/api/settings", requireAuth, (req: Request, res: Response) => {
    const body = req.body as BotSettings;
    if (
      typeof body.vipDescription !== "string" ||
      !Array.isArray(body.dramaList)
    ) {
      res.status(400).json({ error: "Invalid settings format" });
      return;
    }
    // Sanitize drama list entries
    const clean: BotSettings = {
      vipButtonText: (typeof body.vipButtonText === "string" ? body.vipButtonText : "").slice(0, 200),
      dramaButtonText: (typeof body.dramaButtonText === "string" ? body.dramaButtonText : "").slice(0, 200),
      vipDescription: body.vipDescription,
      vipChannelLink: (typeof body.vipChannelLink === "string" ? body.vipChannelLink : "").slice(0, 500),
      paymentDetails: (typeof body.paymentDetails === "string" ? body.paymentDetails : "").slice(0, 1000),
      dramaList: body.dramaList
        .filter((d) => d && typeof d.id === "string" && typeof d.name === "string")
        .map((d) => ({
          id: d.id.slice(0, 50),
          name: d.name.slice(0, 200),
          description: (typeof d.description === "string" ? d.description : "").slice(0, 500),
          price: (typeof d.price === "string" ? d.price : "").slice(0, 100),
          channelLink: (typeof d.channelLink === "string" ? d.channelLink : "").slice(0, 500),
        })),
    };
    saveSettings(clean);
    res.json({ ok: true });
  });

  // ── Payments ──────────────────────────────────
  app.get("/api/payments", requireAuth, (_req: Request, res: Response) => {
    res.json(getPayments());
  });

  // User submits payment screenshot (called from bot via internal API)
  app.post("/api/payments", (req: Request, res: Response) => {
    const { userId, username, fileId, type, itemName } = req.body as {
      userId: number;
      username: string;
      fileId: string;
      type: string;
      itemName: string;
    };
    if (!userId || !fileId) {
      res.status(400).json({ error: "Missing fields" });
      return;
    }
    const payment = addPayment({ userId, username, fileId, type, itemName });
    res.json({ ok: true, id: payment.id });
  });

  app.post("/api/payments/:id/confirm", requireAuth, async (req: Request, res: Response) => {
    const payment = getPayment(req.params.id);
    if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
    if (payment.confirmed) { res.json({ ok: true, already: true }); return; }

    const settings = getSettings();
    // Pick the right link: drama payment uses the drama's own channel link, VIP uses the VIP link
    let accessLink = settings.vipChannelLink;
    if (payment.type === "drama") {
      const drama = settings.dramaList.find((d) => d.name === payment.itemName);
      if (drama?.channelLink) accessLink = drama.channelLink;
    }
    try {
      await bot.api.sendMessage(
        payment.userId,
        `✅ Your payment has been confirmed!\n\n` +
        `Here is your access link:\n${accessLink}\n\n` +
        `Thank you for your purchase! 🎉`
      );
      confirmPayment(req.params.id);
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: "Failed to send message to user", detail: String(e) });
    }
  });

  // Proxy Telegram photo so admin panel can display it
  app.get("/api/payments/:id/photo", requireAuth, async (req: Request, res: Response) => {
    const payment = getPayment(req.params.id);
    if (!payment) { res.status(404).end(); return; }
    try {
      const file = await bot.api.getFile(payment.fileId);
      const url = `https://api.telegram.org/file/bot${process.env.BOT_TOKEN}/${file.file_path}`;
      const fetch = (await import("node-fetch")).default;
      const upstream = await fetch(url);
      res.setHeader("Content-Type", upstream.headers.get("content-type") || "image/jpeg");
      upstream.body?.pipe(res);
    } catch (e) {
      res.status(500).end();
    }
  });

  return app;
}
