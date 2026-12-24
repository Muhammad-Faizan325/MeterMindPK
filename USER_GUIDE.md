# MeterMind PK — Complete User Guide

Welcome to **MeterMind PK**, your smart electricity budget, K-Electric (KE) 200-unit slab protection, and solar tracking assistant for Karachi households.

---

## 1. Creating an Account or Trying the Demo

When you open **MeterMind PK**, you will see the **Sign In** screen (`/login`). You have two ways to start:

### Option A: Create Your Own Account (Starts Fresh)
1. Click **Create one** at the bottom of the Sign In screen (or go to `/register`).
2. Enter your **Full Name**, **Email**, and a **Password** (at least 6 characters).
3. Click **Create Account**.
4. Your new account starts **completely empty** with your own private data.

### Option B: Try the Demo Account (Instant Preview)
1. On either the **Sign In** or **Create Account** screen, click **Try Demo / Test App**.
2. You will be logged straight into a sample Karachi household with pre-loaded meter readings, appliances, solar data, and sample bills so you can test every feature right away.
3. A **"Demo Mode — Testing Account"** badge will appear in the sidebar while you are in demo mode.

---

## 2. Dashboard — Your 200-Unit Slab Shield (`/`)

In Karachi, crossing **200 units** on a K-Electric bill moves your household from the **Protected** slab (around Rs. 4,600 max) to the **Unprotected** slab (jumping to Rs. 10,500+ for 6 months). The Dashboard helps you stay safely below 200 units.

### Step 1: Activate Your Shield (First-Time Users)
If you created a new account, your Dashboard will show **"Activate Your 200-Unit Shield"**. You can add your first meter reading in two ways:
- **Scan Meter Photo (Recommended):**
  1. Click **Scan Meter Photo**.
  2. Upload or take a clear picture of your KE digital or dial meter.
  3. Click **Extract Reading with AI** — the app reads your kWh number automatically.
  4. Check or edit the number if needed, then click **Save to Dashboard**.
- **Enter Reading Manually (Optional):**
  1. Click **Enter Reading Manually (Optional)** to open the popup.
  2. Enter your **Previous Reading (kWh)** (from last month's bill), **Current Reading (kWh)** (on your meter today), and **Current Billing Day (1–30)**.
  3. Click **Activate Shield**.

### Step 2: Read Your Shield & Metrics
Once active, you will see:
- **Cycle Usage Gauge:** Shows how many units you have used out of 200 kWh (`Green` = Safe, `Amber` = Approaching cliff, `Red` = Crossed 200 units).
- **Burn Rate:** Your average units used per day (`kWh/d`).
- **Safe Budget:** How many units per day you can safely use for the rest of the month without crossing 200.
- **Est. Bill:** Your estimated bill in PKR based on current usage.
- **Projection:** Tells you if you are **"Safe this cycle"** or the exact day you might cross 200 units.
- **Quick Update Box:** Anytime you check your meter again, type the new reading in **Update meter reading** and click **Log Reading**.

---

## 3. "What-If 201" Cliff-Edge Simulator (On Dashboard)

Right below the 200-Unit Shield card is the **"What-If 201" Cliff-Edge Simulator**. Use it to test changes before they happen on your bill:
1. Move the **Extra AC / Heavy Load Hours per Day** slider (`0` to `12 hrs/day`).
2. Move the **Water Motor / Laundry Days Left** slider (`0` to `15 days`).
3. Move the **Daytime Solar Offset %** slider (`0%` to `100%`) if you have solar panels.
4. Watch **Projected Month-End Units**, **Projected Bill**, and the status badge update live:
   - **Protected Status SAFE** (Green): You stay at or under 200 units.
   - **CLIFF BREACH** (Red): Shows how many units over 200 you will go, the exact day you will cross, and how much extra PKR you would lose.
5. If you see a **CLIFF BREACH**, click **Generate Survival Plan** to get a 3-step cutback plan. You can also click **Send to AI Agent** to ask the chatbot for advice on following that plan.

---

## 4. Appliance Load Tracker (`/appliances`)

Find out which home appliances use the most electricity and cost you the most money:
1. Go to **Appliances** in the menu (`Devices` on mobile).
2. Click a quick preset (like **+ 1.5T Inverter AC**, **+ Water Motor (1 HP)**, **+ Refrigerator**, **+ Electric Iron**) or type your own **Appliance Name**, **Watts (W)**, **Hours / Day**, and **Quantity**.
3. Check the live monthly kWh and PKR preview, then click **Add**.
4. Scroll down to **Top Money-Saving Changes** — your appliances are automatically ranked from **#1 highest savings** down, showing simple habits (like cutting AC runtime or shifting the water motor to peak sun) and how many Rupees per month each change saves.
5. Click the trash icon next to any appliance to remove it.

---

## 5. Karachi Solar Hub (`/solar`)

Track your rooftop solar generation and plan heavy chores around Karachi's weather:
1. Go to **Solar Hub** (`Solar` on mobile).
2. If it is your first visit, enter your **Solar System Size (kW)** (e.g., `5`) and click **Load Forecast**.
3. View your **Generated Today**, **Used Today**, and **Net Export / Surplus** cards.
4. Switch between **7-Day** and **14-Day** forecast views:
   - **Amber bars** = Sunny / Partly Cloudy days (best solar output)
   - **Slate bars** = Cloudy days
   - **Blue bars** = Rainy days
5. Check the **Peak Solar Day** tip (best day to run water motors/laundry) and **Weather Advisory** (warns you when cloudy/rainy days are ahead so you protect your 200-unit grid buffer).
6. Use **Log Today's Solar Output** at the bottom to save your daily generated and used kWh.

---

## 6. KE Bill Decoder & Bills Ledger (`/bill-decoder`)

Understand every charge on your K-Electric bill and catch sudden bill spikes:

### Decode a Bill Photo
1. Go to **Bill Decoder** (`Bills` on mobile).
2. Click **Select KE Bill Image** and upload a photo of your KE bill.
3. Click **Decode Bill with AI**.
4. Switch between **English**, **Roman Urdu**, and **اردو** using the one-click toggle to read your bill summary in your preferred language.
5. Review **Detected Billing Anomalies** (such as FPA, QTA, or slab jumps) and the itemized **Breakdown**.
6. Click **Save to Bills Ledger** to store this bill in your history, or click **Copy Draft** to copy a ready-to-send complaint email for K-Electric.

### Track Monthly Spikes (Bills Ledger)
1. Scroll to **Bills Ledger & Spike Detection**.
2. Add bills manually by choosing **Location Name**, **Type** (`Home`, `Campus`, or `Hospital`), **Month**, **Units (kWh)**, and **Cost (PKR)**, then click **Add**.
3. MeterMind PK automatically compares consecutive months and flags any jump **greater than 20%** with a red **SPIKE** badge.

---

## 7. KE Load Shedding Schedule (`/load-shedding`)

Check Karachi outage timings by neighborhood or GPS location:
1. Go to **Load Shedding** (`Outages` on mobile).
2. Click **Use My Location** to automatically match your nearest Karachi zone, or pick your area from the **Karachi Neighborhood / Area** dropdown.
3. View your **Feeder Category** (Low-Loss/Exempt, Medium-Loss, or High-Loss), total daily outage hours, and exact **Scheduled Outage Windows**.
4. *(Optional)* Enter your **13-Digit KE Account #** and click **Copy SMS** to copy the exact `LS <Account#>` text to send to **8119** (or call **118** / click **KE Official Portal** for live feeder details).

---

## 8. Ask MeterMind AI (Floating Chatbot)

Need quick advice anytime?
1. Click the floating **MeterMind AI** icon in the bottom-right corner.
2. Tap a quick prompt like *"Can I run the AC tonight?"*, *"How do I stay under 200 units?"*, or *"Best day for water motor?"*, or type your own question in **English** or **Roman Urdu**.
3. The AI replies using your actual meter reading, remaining days, appliances, and 14-day solar forecast.

---

## 9. Account & Usage Analytics (`/account`)

1. Go to **Account** in the menu.
2. View your profile details, member-since date, and small analytics: **Meter Readings Logged**, **Tracked Appliances**, **Bills & Spike Alerts**, **Avg Monthly Bill**, and your **Energy Health Snapshot**.
3. Click **Sign Out** whenever you want to log out or switch accounts.
