
-- Profiles table (extends auth.users)
CREATE TABLE public.profiles (
  id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT,
  birthdate DATE,
  height_cm INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Training Sessions
CREATE TABLE public.training_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.training_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own sessions" ON public.training_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sessions" ON public.training_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sessions" ON public.training_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own sessions" ON public.training_sessions FOR DELETE USING (auth.uid() = user_id);

-- Training Sets
CREATE TABLE public.training_sets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.training_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_name TEXT NOT NULL,
  body_area TEXT NOT NULL,
  primary_muscles TEXT NOT NULL,
  secondary_muscles TEXT,
  set_type TEXT NOT NULL,
  reps INTEGER,
  duration_minutes INTEGER,
  weight_kg NUMERIC,
  skipped BOOLEAN NOT NULL DEFAULT false,
  time_logged TIME,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.training_sets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own sets" ON public.training_sets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sets" ON public.training_sets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sets" ON public.training_sets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own sets" ON public.training_sets FOR DELETE USING (auth.uid() = user_id);

-- Body Measurements
CREATE TABLE public.body_measurements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  weight_kg NUMERIC NOT NULL,
  body_fat_pct NUMERIC,
  waist_cm NUMERIC,
  chest_cm NUMERIC,
  hip_cm NUMERIC,
  neck_cm NUMERIC,
  upper_arm_left_cm NUMERIC,
  upper_arm_right_cm NUMERIC,
  thigh_left_cm NUMERIC,
  thigh_right_cm NUMERIC,
  calf_left_cm NUMERIC,
  calf_right_cm NUMERIC,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own measurements" ON public.body_measurements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own measurements" ON public.body_measurements FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own measurements" ON public.body_measurements FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own measurements" ON public.body_measurements FOR DELETE USING (auth.uid() = user_id);

-- Lab Results
CREATE TABLE public.lab_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  label TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.lab_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own lab results" ON public.lab_results FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own lab results" ON public.lab_results FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own lab results" ON public.lab_results FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own lab results" ON public.lab_results FOR DELETE USING (auth.uid() = user_id);

-- Lab Values
CREATE TABLE public.lab_values (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lab_result_id UUID NOT NULL REFERENCES public.lab_results(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  marker_name TEXT NOT NULL,
  value NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  reference_min NUMERIC,
  reference_max NUMERIC,
  status TEXT NOT NULL DEFAULT 'normal',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.lab_values ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own lab values" ON public.lab_values FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own lab values" ON public.lab_values FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own lab values" ON public.lab_values FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own lab values" ON public.lab_values FOR DELETE USING (auth.uid() = user_id);

-- Lab Images
CREATE TABLE public.lab_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lab_result_id UUID NOT NULL REFERENCES public.lab_results(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.lab_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own lab images" ON public.lab_images FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own lab images" ON public.lab_images FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own lab images" ON public.lab_images FOR DELETE USING (auth.uid() = user_id);

-- Personal Notes
CREATE TABLE public.personal_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('injury', 'condition', 'goal', 'allergy', 'general')),
  content TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.personal_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own notes" ON public.personal_notes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own notes" ON public.personal_notes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own notes" ON public.personal_notes FOR UPDATE USING (auth.uid() = user_id);

-- Coach Conversations
CREATE TABLE public.coach_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.coach_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own conversations" ON public.coach_conversations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own conversations" ON public.coach_conversations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own conversations" ON public.coach_conversations FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own conversations" ON public.coach_conversations FOR DELETE USING (auth.uid() = user_id);

-- Coach Messages
CREATE TABLE public.coach_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.coach_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.coach_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own messages" ON public.coach_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own messages" ON public.coach_messages FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Storage bucket for lab images
INSERT INTO storage.buckets (id, name, public) VALUES ('lab-images', 'lab-images', false);
CREATE POLICY "Users can view own lab image files" ON storage.objects FOR SELECT USING (bucket_id = 'lab-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can upload own lab image files" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'lab-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own lab image files" ON storage.objects FOR DELETE USING (bucket_id = 'lab-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_personal_notes_updated_at
  BEFORE UPDATE ON public.personal_notes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes for performance
CREATE INDEX idx_training_sessions_user_date ON public.training_sessions(user_id, date DESC);
CREATE INDEX idx_training_sets_session ON public.training_sets(session_id);
CREATE INDEX idx_training_sets_user ON public.training_sets(user_id);
CREATE INDEX idx_body_measurements_user_date ON public.body_measurements(user_id, date DESC);
CREATE INDEX idx_lab_results_user_date ON public.lab_results(user_id, date DESC);
CREATE INDEX idx_lab_values_result ON public.lab_values(lab_result_id);
CREATE INDEX idx_personal_notes_user ON public.personal_notes(user_id);
CREATE INDEX idx_coach_messages_conversation ON public.coach_messages(conversation_id);
