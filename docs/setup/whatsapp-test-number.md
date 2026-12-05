# Try the bot on your own phone (Meta's free WhatsApp test number)

About 45 minutes the first time. You need: a Facebook account, a computer, and the phones of up to 5 testers (you, Nofar, Tali).

**Use invented details only while testing.** The test number belongs to Meta, shows as a US +1 555 number, and is not for real clients.

---

## Part A — Meta (in the browser)

1. Go to **developers.facebook.com**, log in with Facebook and register as a developer if asked.
2. **My Apps → Create App.** Give it a name (e.g. "Tali Office Bot"), choose the use case **Connect with customers through WhatsApp**, pick or create a business portfolio for the office, and click **Create app**.
3. On the app's **Quickstart** page, click **Start using the API**. This opens **API Setup**. Write down:
   - **Phone number ID** (of the test number in the "From" field) → `WHATSAPP_PHONE_NUMBER_ID`
   - The **API version** in the sample request URL, the part that looks like `v22.0` → `WHATSAPP_API_VERSION`
4. Click **Generate access token** and copy it → `WHATSAPP_TOKEN`. This token expires after about a day; see "Token" below.
5. In the **To** field, add each tester's phone number. Each phone gets a code to confirm. Up to 5 numbers. Send the sample `hello_world` message to check that it arrives.
6. In the left menu, open **App settings → Basic**, click **Show** next to **App secret**, and copy it → `WHATSAPP_APP_SECRET`.

## Part B — your computer

7. Install **Node.js 22 LTS** (nodejs.org) and **Git** (git-scm.com).
8. In a terminal:
   ```bash
   git clone https://github.com/sinaya77/law-office-platform
   cd law-office-platform
   cp .env.example .env
   ```
9. Open `.env` in a text editor and fill in:
   ```
   MESSAGING_MODE=live
   WHATSAPP_TOKEN=<from step 4>
   WHATSAPP_PHONE_NUMBER_ID=<from step 3>
   WHATSAPP_API_VERSION=<from step 3, e.g. v22.0>
   WHATSAPP_APP_SECRET=<from step 6>
   WHATSAPP_VERIFY_TOKEN=<make up a long phrase, e.g. tali-office-7Hq2-verify>
   ```
   `.env` stays on your computer. It is excluded from Git; never paste these values into a chat.
10. Start the system: `npm start`. You should see `messaging=live`.
11. Meta needs a public address to reach your computer. Open a second terminal and run a free tunnel, for example Cloudflare's (install `cloudflared` from Cloudflare's site first):
    ```bash
    cloudflared tunnel --url http://localhost:3000
    ```
    It prints an address like `https://something-random.trycloudflare.com`. Keep both terminals open. Each time you restart the tunnel the address changes, and you repeat step 12. (ngrok's free plan works the same way.)

## Part C — connect Meta to your computer

12. Back in the Meta dashboard: **WhatsApp → Configuration → Webhook → Edit**.
    - **Callback URL:** `https://something-random.trycloudflare.com/webhooks/whatsapp`
    - **Verify token:** the same phrase as `WHATSAPP_VERIFY_TOKEN`
    - Click **Verify and save**.
13. Under **Webhook fields**, click **Manage** and subscribe to **messages**.
14. From a tester's phone, send **שלום** to the test number. The bot should answer with Tali's greeting and the language menu. Continue: `1` (עברית), then a practice area number, then answer the questions.

The terminal shows one line per incoming message (`whatsapp in …`).

---

## Token
The token from step 4 expires after about a day. When replies stop and the terminal shows a 401 from Meta, generate a new one and update `.env`, then restart. For longer testing, create a permanent token: **Business Settings → System users → Add**, give it the app and the WhatsApp account with full control, click **Generate token**, and use that instead.

## If something doesn't work
| What you see | Likely cause |
|---|---|
| Meta says the callback URL could not be verified | Verify token differs between Meta and `.env`, the tunnel isn't running, or `npm start` isn't running |
| Terminal shows `bad signature` (401) | `WHATSAPP_APP_SECRET` is wrong |
| Message arrives in the terminal but no reply on the phone | Token expired, or the phone isn't on the recipient list (step 5) |
| Nothing in the terminal at all | Webhook field **messages** not subscribed (step 13), or the tunnel address changed |

## Limits of the test setup
- Only the verified recipient numbers can talk to it.
- The bot can reply freely within 24 hours of the client's last message. Messages the office starts later (meeting reminders, missing-document reminders) need templates approved by Meta; that comes with the office's real number.
- Files sent on WhatsApp are recorded by name and caption, not yet downloaded.
