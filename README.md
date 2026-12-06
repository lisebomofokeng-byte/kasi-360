# Kasi360 mobile app

A shopping and safety app for township businesses. Customers buy from nearby kasi
shops, pay with KasiPay, track orders and send KasiProtect alerts. Admins approve
shops, handle refunds and respond to alerts.

| Folder | What it is | Built with |
| --- | --- | --- |
| `app/` | The mobile app for Android, iPhone and the web | React Native, Expo SDK 58, Expo Router, JavaScript |
| `server/` | The API for shops, orders, KasiPay and KasiProtect | Node.js 20+, Express 5 |
| `prototypes/` | The earlier clickable HTML prototypes: the full platform and the shop app with admin and safety screens | Plain HTML and JavaScript; open in a browser |

![Kasi360 screens: Shop, shop page, Orders, KasiProtect and Admin](screenshots.png)

## Run it

You need Node.js 20 or newer. Install the dependencies once:

```bash
npm install --prefix server
npm install --prefix app
```

Start the API (port 4000):

```bash
npm start --prefix server
```

In a second terminal, start the app:

```bash
npm start --prefix app
```

Then either:

- scan the QR code with the **Expo Go** app on your phone (the phone and computer must be on the same Wi-Fi), or
- press `a` for an Android emulator, `i` for the iOS simulator, or `w` for the web.

The app finds the API on the computer running Expo automatically. To use a deployed
API instead, set `EXPO_PUBLIC_API_URL`, for example
`EXPO_PUBLIC_API_URL=https://api.example.com/api npm start --prefix app`.

### One-server web version

```bash
npm run build:web --prefix app
npm start --prefix server
```

Open http://localhost:4000. The API serves the web build and the API on one port.

## Screens

- **Shop**: area picker, search, live order banner, categories, featured shops and shops near you
- **Shop page**: products with +/- steppers, save to favourites, cart shortcut
- **Cart**: collect, delivery or book a slot per shop; delivery address; Pay with KasiPay
- **Orders**: step tracker, cancel and refund (two taps), "I've got it", rating, Report a problem, Order again
- **Safety (KasiProtect)**: hold HELP for 1.5 seconds; alert timeline (sent, received, acknowledged);
  "Sent by mistake? Cancel alert" for 10 seconds; "I'm safe" to close; tap-to-call SAPS 10111,
  ambulance 10177 and 112; emergency contacts; location sharing
- **Account**: details, saved shops, KasiPay statement, help chat, admin sign-in
- **Admin** (after entering the admin key): dashboard, shop approvals, orders and refunds,
  safety alerts, fees and prices, audit log

## Rules the code keeps

- **Prices come from the server.** Checkout recalculates every total; the app only sends product IDs and quantities.
- **No card data.** KasiPay records only the payment partner's reference. In production, connect an approved
  South African payment provider's hosted checkout where `POST /api/checkout` marks the payment.
- **No dispatch claims.** KasiProtect alerts contacts and community responders. No message says police or an
  ambulance were sent, and emergency numbers are always one tap away. A test checks this.
- **The KasiPay fee is configurable** (1% by default, paid by the shop) under Admin, Settings.
- **Accessibility.** 44px touch targets, WCAG AA contrast, labelled controls. An automated WCAG 2.2 AA
  scan of the web build passes on every screen.

## Demo settings

| Setting | Default | Meaning |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `ADMIN_KEY` | `kasi-admin-demo` | Key for the admin screens. Change it for any real use. |
| `SIM_MS` | `15000` | How often the demo moves orders forward and acknowledges alerts. `0` turns it off. |
| `DATA_FILE` | `server/data.json` | Where demo data is saved. Delete it to start fresh. |

Shops, prices, ratings and people are sample data. SMS to emergency contacts is simulated: messages are
recorded on the alert rather than sent.

## Tests

```bash
npm test --prefix server
```

11 API tests cover checkout pricing, cancel rules, order steps, alert cancel and close, admin access and settings.

## Before launch

- Real sign-in (phone number and one-time PIN) to replace the single demo customer and the admin key
- A database (for example PostgreSQL) in place of the JSON file
- Payment partner integration and payout to shops
- SMS provider for KasiProtect messages, and push notifications for order updates
- A separate admin build, as the design review recommends
- App store builds: `npx eas-cli@latest build`
