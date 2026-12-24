# MeterMind PK — Complete User Guide

Welcome to **MeterMind PK**, your smart electricity budget, K-Electric (KE) 200-unit slab protection, solar forecasting, and load-shedding assistant for Karachi households.

---

## 1. Creating an Account or Trying the Demo

When you open **MeterMind PK**, you start on the **Sign In** page (`/login`).

### Option A: Create Your Own Account (Starts Empty)
1. Click **Create one** on the Sign In page (or open `/register`).
2. Enter your **Full Name**, **Email**, and **Password** (minimum 6 characters).
3. Click **Create Account**.
4. Your account starts completely empty with your own private data.

### Option B: Try the Demo Account (Instant Preview)
1. On the **Sign In** or **Create Account** page, click **Try Demo / Test App**.
2. You will be logged straight into a sample Karachi household with pre-loaded meter readings, appliances, solar logs, sample bills, and notifications.
3. On the **Account** page (`/account`), a **"Demo Testing Account"** badge identifies the demo session.

---

## 2. Navigation & Sidebar

- **Desktop:** Use the left sidebar to switch between **Dashboard**, **Appliances**, **Solar Hub**, **Bill Decoder**, **Load Shedding**, **Account**, and **Notifications**. Click the **`<` / `>`** toggle button on the sidebar edge to collapse or expand it anytime.
- **Mobile:** Use the bottom navigation bar (**Home**, **Devices**, **Solar**, **Bills**, **Outages**, **Account**) and the **Notifications** bell in the top bar.

---

## 3. Dashboard — Your 200-Unit Slab Shield (`/`)

In Karachi, crossing **200 units** on a K-Electric bill moves your home from the **Protected** slab (~Rs. 4,600 max) to the **Unprotected** slab (Rs. 10,500+ for 6 months).

### Step 1: Activate Your Shield
If you have not logged a reading yet, you will see **"Activate Your 200-Unit Shield"** with two choices:
- **Scan Meter Photo (Recommended):**
  1. Click **Scan Meter Photo**.
  2. Upload or take a clear photo of your KE meter display.
  3. Click **Extract Reading with AI** to read your kWh automatically.
  4. Review/edit the number if needed and click **Save to Dashboard**.
- **Enter Reading Manually (Optional):**
  1. Click **Enter Reading Manually (Optional)** to open the popup.
  2. Enter your **Previous Reading (kWh)**, **Current Reading (kWh)**, and **Current Billing Day (1–30)**.
  3. Click **Activate Shield**.

### Step 2: Monitor Your Usage
Once active, the Dashboard displays:
- **Cycle Usage Gauge:** Units used out of 200 kWh (`Green` = Safe, `Amber` = Caution, `Red` = Over 200).
- **Burn Rate:** Average daily consumption (`kWh/d`).
- **Safe Budget:** Daily kWh limit to stay under 200 units.
- **Est. Bill:** Estimated current bill in PKR.
- **Projection:** Shows **"Safe this cycle"** or the projected date you will cross 200 units.
- **Update Meter Reading:** Type any new reading at the bottom of the card and click **Log Reading**.

---

## 4. "What-If 201" Cliff-Edge Simulator (On Dashboard)

Below the Shield card, use the **"What-If 201" Cliff-Edge Simulator** to test changes before they hit your bill:
1. Adjust **Extra AC / Heavy Load Hours per Day** (`0` to `12 hrs/day`).
2. Adjust **Water Motor / Laundry Days Left** (`0` to `15 days`).
3. Adjust **Daytime Solar Offset %** (`0%` to `100%`).
4. See **Projected Month-End Units**, **Projected Bill**, and **PKR Lost to Cliff** update live.
5. If a **CLIFF BREACH** is predicted, click **Generate Survival Plan** for a 3-step cutback plan, then click **Send to AI Agent** for quick advice.

---

## 5. Appliance Load Tracker (`/appliances`)

1. Go to **Appliances** (`Devices` on mobile).
2. Use a quick preset (**+ 1.5T Inverter AC**, **+ Water Motor (1 HP)**, **+ Refrigerator**, **+ Electric Iron**) or enter your own **Appliance Name**, **Watts (W)**, **Hours / Day**, and **Quantity**, then click **Add**.
3. Scroll to **Top Money-Saving Changes** to see your appliances ranked from **#1 highest monthly PKR savings** down, with practical tips like trimming AC hours or shifting motors to peak solar.

---

## 6. Karachi Solar Hub (`/solar`)

1. Go to **Solar Hub** (`Solar` on mobile).
2. Enter your **Solar System Size (kW)** (e.g., `5`) and click **Load Forecast**.
3. View **Generated Today**, **Used Today**, and **Net Export / Surplus**.
4. Toggle between **7-Day** and **14-Day** weather & solar yield forecasts:
   - **Amber** = Sunny / Partly Cloudy
   - **Slate** = Cloudy
   - **Blue** = Rainy
5. Check the **Peak Solar Day** tip and **Weather Advisory** (alerts you when cloudy/rainy days are ahead).
6. Use **Log Today's Solar Output** to save your daily solar stats.

---

## 7. KE Bill Decoder & Bills Ledger (`/bill-decoder`)

### Decode a KE Bill Photo
1. Go to **Bill Decoder** (`Bills` on mobile) and upload a photo of your KE bill.
2. Click **Decode Bill with AI**.
3. Switch between **English**, **Roman Urdu**, and **اردو** using the summary toggle.
4. Review **Detected Billing Anomalies**, the itemized **Breakdown**, and click **Copy Draft** for a ready-to-send KE complaint email.
5. Click **Save to Bills Ledger** to store the bill in your history.

### Bills Ledger & Spike Detection
1. Add bills manually under **Bills Ledger & Spike Detection** with **Location Name**, **Type** (`Home`, `Campus`, `Hospital`), **Month**, **Units (kWh)**, and **Cost (PKR)**.
2. MeterMind PK compares consecutive months and flags any jump **over 20%** with a red **SPIKE** badge.

---

## 8. KE Load Shedding Schedule (`/load-shedding`)

1. Go to **Load Shedding** (`Outages` on mobile).
2. Click **Use My Location** to detect your nearest Karachi zone automatically, or choose an area from the **Karachi Neighborhood / Area** dropdown.
3. View your **Feeder Category**, total daily outage hours, and **Scheduled Outage Windows**.
4. *(Optional)* Enter your **13-Digit KE Account #** and click **Copy SMS** to send `LS <Account#>` to **8119** (or call **118** / open **KE Official Portal**).

---

## 9. Notifications Drawer

1. Click **Notifications** in the sidebar (or the bell icon at the top on mobile) to open the slide-over panel.
2. Click **Enable Browser Push** to allow desktop/mobile alert popups.
3. Click **Check Alerts** to scan your latest meter reading and bills for slab warnings or spikes. *(Demo accounts also see a **Send Test** button.)*
4. On live accounts, click **Add Bill Details** to jump straight to Bill Decoder.
5. Click outside the drawer, press `Esc`, or click `×` to close it.

---

## 10. Ask MeterMind AI (Floating Chatbot)

1. Click the circular chatbot icon in the bottom-right corner (it shows **"Ask MeterMind"** for 3 seconds on load, then shrinks to a compact icon).
2. Tap a quick prompt or type any question in **English** or **Roman Urdu**.
3. The AI gives short, simple, 1–2 line answers grounded in your actual units, remaining days, appliances, and solar forecast.

---

## 11. Account & Usage Analytics (`/account`)

1. Go to **Account** to view your profile details, account type (**Standard Household** or **Demo Testing Account**), and small analytics:
   - **Meter Readings Logged**
   - **Tracked Appliances**
   - **Bills & Spike Alerts**
   - **Avg Monthly Bill**
   - **Energy Health Snapshot** (200-unit slab bar & solar capacity)
2. Click **Sign Out** to log out securely.
