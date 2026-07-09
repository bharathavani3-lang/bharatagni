# BharatAgni Supabase Setup Guide 🚀

To ensure the mobile application functions correctly with the new **Agni (🔥)** branding and real-time tracking, follow these steps to configure your Supabase project.

---

## 1. Storage Buckets 📦

The application requires a bucket to store user identity documents safely.

1.  Go to **Storage** in your Supabase Dashboard.
2.  Create a **New Bucket** named `identity-docs`.
3.  Set the bucket to **Private** (Not Public).

### RLS Policies for `identity-docs`
Add the following policies to the `identity-docs` bucket:

*   **Policy: Authenticated Upload**
    *   **Allowed Operations**: `INSERT`
    *   **Target**: Authenticated Users
    *   **Expression**: `(role() = 'authenticated')`
*   **Policy: Own Document Access**
    *   **Allowed Operations**: `SELECT`
    *   **Target**: Authenticated Users
    *   **Expression**: `(owner = auth.uid())`

---

## 2. Database Tables 🗄️

Run the following SQL in your **SQL Editor** to ensure the schema matches the BharatAgni blueprint.

### 2a. Users Profile Table (Required for Auth & KYC)
```sql
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  phone TEXT,
  current_role TEXT DEFAULT 'customer', -- 'customer', 'partner'
  id_verification JSONB DEFAULT '{"status": "Pending"}'::jsonb,
  profile JSONB DEFAULT '{"isRegistered": false, "emergencyContacts": []}'::jsonb,
  rating DOUBLE PRECISION DEFAULT 5.0,
  total_ratings INTEGER DEFAULT 0,
  earnings JSONB DEFAULT '{"total": 0, "today": 0, "week": 0, "month": 0}'::jsonb,
  fcm_token TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 2b. Services Table (Real-time Dispatch)
```sql
CREATE TABLE public.services (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID REFERENCES auth.users(id),
  partner_id UUID REFERENCES auth.users(id),
  service_type TEXT, -- 'sos', 'garage', 'medical'
  status TEXT DEFAULT 'requested', -- 'requested', 'accepted', 'completed'
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  customer_profile JSONB,
  priority TEXT DEFAULT 'NORMAL',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Migration query to add missing columns to services table if it was created earlier:
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS customer_profile JSONB;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'NORMAL';
```

### 2c. Bookings Table (For Customer Bookings)
```sql
CREATE TABLE public.bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES auth.users(id),
  partner_id UUID REFERENCES auth.users(id),
  service_type TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  problem_description TEXT,
  partner_notes TEXT,
  rejection_reason TEXT,
  final_cost NUMERIC,
  payment_status TEXT DEFAULT 'pending',
  payment_id TEXT,
  rating DOUBLE PRECISION,
  review TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ
);
```

### 2d. Payments Table (Razorpay Records)
```sql
CREATE TABLE public.payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id TEXT NOT NULL,
  booking_doc_id UUID REFERENCES public.bookings(id),
  customer_id UUID REFERENCES auth.users(id),
  partner_id UUID REFERENCES auth.users(id),
  amount NUMERIC NOT NULL,
  currency TEXT DEFAULT 'INR',
  razorpay_payment_id TEXT NOT NULL,
  razorpay_order_id TEXT NOT NULL,
  method TEXT,
  status TEXT DEFAULT 'captured',
  paid_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 2e. Partner Live Locations (For Real-time Map)
```sql
CREATE TABLE public.partner_locations (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  geohash TEXT,
  is_online BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### Enable Real-time for these tables
```sql
-- Enable Real-time for postgres changes replication
ALTER PUBLICATION supabase_realtime ADD TABLE services;
ALTER PUBLICATION supabase_realtime ADD TABLE partner_locations;
ALTER PUBLICATION supabase_realtime ADD TABLE bookings;
```

---

## 3. Real-time Permissions ⚡

1.  Go to **Database** -> **Replication**.
2.  Ensure that the `services`, `partner_locations` and `bookings` tables are enabled in the `supabase_realtime` publication.
3.  This allows the **Active Job Tracking Map** to receive live GPS and status updates.

---

## 4. Environment Variables 🔑

Ensure your `.env` or `src/services/supabase.js` has the correct keys:

```javascript
export const SUPABASE_URL = "YOUR_PROJECT_URL";
export const SUPABASE_ANON_KEY = "YOUR_ANON_KEY";
```

---

## 5. Summary of Screens
*   **Customer SOS**: Writes to `services`.
*   **Partner Dashboard**: Listens to `services` (INSERT).
*   **Live Tracking**: Reads from `partner_locations` (Real-time).
*   **KYC Portal**: Uploads to `identity-docs` bucket.

BharatAgni is now ready for mission-critical highway support! 🔥
