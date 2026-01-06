# Ky'Orda v6 Setup Instructions

## New Features in v6
- 🔊 **Text-to-Speech** - Ky'Orda reads explanations aloud (OpenAI TTS)
- 🔐 **Authentication** - Students log in with email/password
- 📊 **Progress Tracking** - Saves completed concepts, scores, confidence
- 💡 **Adaptive Help** - Alternate explanations when students struggle
- 📈 **Admin Dashboard** - Monitor all students' progress at /admin

---

## Setup Steps

### 1. Create Supabase Project

1. Go to https://supabase.com and create a free account
2. Create a new project (remember your database password!)
3. Wait for project to finish setting up (~2 min)

### 2. Create Database Tables

Go to **SQL Editor** in Supabase and run this SQL:

```sql
-- Users table (handled by Supabase Auth, but we need a reference)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Progress tracking table
CREATE TABLE IF NOT EXISTS user_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  concept_id TEXT NOT NULL,
  completed BOOLEAN DEFAULT true,
  score DECIMAL(3,2) DEFAULT 0,
  confidence INTEGER DEFAULT 3,
  attempts INTEGER DEFAULT 1,
  time_spent_seconds INTEGER DEFAULT 0,
  needed_help BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, concept_id)
);

-- Trigger to auto-create user record when they sign up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Row Level Security
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own progress" ON user_progress
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress" ON user_progress
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress" ON user_progress
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow service key to read all (for admin)
CREATE POLICY "Service can read all" ON user_progress
  FOR SELECT USING (true);
```

### 3. Get Your API Keys

In Supabase Dashboard:
1. Go to **Settings** → **API**
2. Copy these values:
   - `Project URL` → use as `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → use as `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → use as `SUPABASE_SERVICE_KEY`

### 4. Configure Vercel Environment Variables

In your Vercel project dashboard → Settings → Environment Variables:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
ADMIN_SECRET_KEY=your-secret-admin-password
```

**Important:** 
- `OPENAI_API_KEY` is needed for text-to-speech
- `ADMIN_SECRET_KEY` is the password to access /admin dashboard

### 5. Deploy

1. Upload all files to your GitHub repo
2. Vercel will auto-deploy
3. Redeploy after adding environment variables

---

## Using the Admin Dashboard

1. Go to `https://your-app.vercel.app/admin`
2. Enter the `ADMIN_SECRET_KEY` you set
3. View:
   - Total students and completions
   - Which concepts students struggle with (flagged in orange)
   - Per-concept scores, confidence, and time
   - Per-student progress

---

## Costs Estimate (50 students completing all 12 concepts)

| Service | Cost |
|---------|------|
| Supabase | Free (within free tier) |
| OpenAI TTS | ~$50 (if everyone uses voice) |
| Anthropic Chat | ~$10 (if everyone asks questions) |
| Vercel Hosting | Free |
| **Total** | **~$60** |

---

## Files Changed/Added in v6

```
kyorda-full/
├── lib/
│   └── supabase.ts          # NEW: Supabase client
├── pages/
│   ├── api/
│   │   ├── chat.ts          # Chat API (unchanged)
│   │   ├── tts.ts           # NEW: Text-to-speech API
│   │   ├── progress.ts      # NEW: Save/load progress
│   │   └── admin/
│   │       └── analytics.ts # NEW: Admin analytics API
│   ├── index.tsx            # Unchanged
│   ├── _app.tsx             # Unchanged
│   └── admin.tsx            # NEW: Admin dashboard page
├── components/
│   └── KyordaApp.tsx        # UPDATED: Auth, TTS, progress, adaptive help
└── package.json             # UPDATED: Added @supabase/supabase-js
```
