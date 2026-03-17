# Telegram VIP & Drama Membership Bot

A Telegram bot built with TypeScript, [grammY](https://grammy.dev/), and Express. It allows users to purchase VIP memberships or access to single drama channels. The bot handles membership selection, accepts payment screenshots via Telegram, and stores pending payments for admin review.

## Features

- **VIP Membership Purchase**: Users can purchase VIP access.
- **Single Drama Channels**: Users can select and buy access to specific dramas.
- **Payment Verification**: Users send screenshots of their payments, which are stored and forwarded for admin approval.
- **Local State & Settings**: Persists settings and pending payments locally in JSON (`settings.json`, `pending.json`, `payments.json`), making it lightweight and easy to deploy.
- **Express Server**: Runs a lightweight express server alongside the bot (likely for webhooks or admin panel).

## Prerequisites

- Node.js (v18+ recommended)
- TypeScript

## Setup

1. **Clone the repository** (if you haven't already).
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and fill in your details:
   ```env
   BOT_TOKEN=your_telegram_bot_token_here
   ADMIN_PASSWORD=your_admin_password_here
   PORT=3000
   ```
4. **Build the project**:
   ```bash
   npm run build
   ```

## Running the Bot

**Development Mode** (uses `ts-node`):
```bash
npm run dev
```

**Production Mode** (runs compiled JS):
```bash
npm run start
```

## Configuration
Dynamic settings such as drama lists, button texts, prices, and payment details can be configured via the bot's settings system (handled internally and saved to `settings.json`). Payments are tracked in `payments.json` and pending sessions are kept in `pending.json`.
