-- Create user profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  country TEXT,
  field_of_study TEXT,
  academic_level TEXT,
  gpa DECIMAL(3,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Create scholarships table
CREATE TABLE public.scholarships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  provider TEXT NOT NULL,
  description TEXT,
  amount DECIMAL(12,2),
  currency TEXT DEFAULT 'USD',
  deadline DATE,
  eligibility_requirements TEXT,
  application_url TEXT,
  country_eligibility TEXT[],
  field_of_study TEXT[],
  academic_level TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for scholarships
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;

-- Scholarships policies (public read)
CREATE POLICY "Anyone can view scholarships"
  ON public.scholarships FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage scholarships"
  ON public.scholarships FOR ALL
  USING (auth.role() = 'service_role');

-- Create saved scholarships table
CREATE TABLE public.saved_scholarships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  scholarship_id UUID REFERENCES public.scholarships(id) ON DELETE CASCADE,
  notes TEXT,
  status TEXT DEFAULT 'saved',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, scholarship_id)
);

-- Enable RLS
ALTER TABLE public.saved_scholarships ENABLE ROW LEVEL SECURITY;

-- Saved scholarships policies
CREATE POLICY "Users can view own saved scholarships"
  ON public.saved_scholarships FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own saved scholarships"
  ON public.saved_scholarships FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own saved scholarships"
  ON public.saved_scholarships FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own saved scholarships"
  ON public.saved_scholarships FOR DELETE
  USING (auth.uid() = user_id);

-- Create trigger function for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scholarships_updated_at
  BEFORE UPDATE ON public.scholarships
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Insert sample scholarships
INSERT INTO public.scholarships (title, provider, description, amount, currency, deadline, eligibility_requirements, application_url, country_eligibility, field_of_study, academic_level) VALUES
('Mastercard Foundation Scholars Program', 'Mastercard Foundation', 'A comprehensive scholarship program for academically talented yet economically disadvantaged young people from Africa.', 50000, 'USD', '2025-06-30', 'Must be a citizen of an African country, demonstrate academic excellence, and show financial need.', 'https://mastercardfdn.org/scholars/', ARRAY['Kenya', 'Ghana', 'Nigeria', 'South Africa', 'Rwanda', 'Uganda'], ARRAY['All Fields'], ARRAY['Undergraduate', 'Graduate']),
('African Union Scholarship', 'African Union', 'Scholarships for African students to pursue studies in science and technology fields.', 30000, 'USD', '2025-05-15', 'Must be an African Union member state citizen with strong academic record in STEM fields.', 'https://au.int/education', ARRAY['All African Countries'], ARRAY['Computer Science', 'Engineering', 'Medicine', 'Agriculture'], ARRAY['Undergraduate', 'Graduate']),
('DAAD Development-Related Postgraduate Courses', 'DAAD Germany', 'Scholarships for development-related postgraduate programs in Germany for students from developing countries.', 25000, 'EUR', '2025-07-31', 'Bachelor degree, at least 2 years work experience, from a developing country.', 'https://www.daad.de/en/', ARRAY['All African Countries'], ARRAY['Development Studies', 'Public Health', 'Engineering'], ARRAY['Graduate', 'PhD']),
('Commonwealth Scholarship', 'Commonwealth Scholarship Commission', 'Full scholarships for Master and PhD study in the UK for Commonwealth citizens.', 40000, 'GBP', '2025-12-15', 'Must be a citizen of a Commonwealth country, hold an undergraduate degree, and demonstrate potential to contribute to development.', 'https://cscuk.fcdo.gov.uk/', ARRAY['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'Uganda'], ARRAY['All Fields'], ARRAY['Graduate', 'PhD']),
('Google Africa Developer Scholarship', 'Google', 'Training scholarships for aspiring and intermediate developers in Africa.', 5000, 'USD', '2025-04-30', 'Must be 18+ years old and resident in Africa with interest in mobile or web development.', 'https://developers.google.com/scholarship', ARRAY['All African Countries'], ARRAY['Computer Science', 'Software Engineering'], ARRAY['Undergraduate', 'Professional']),
('Tony Elumelu Foundation Entrepreneurship Programme', 'Tony Elumelu Foundation', 'Seed capital and training for African entrepreneurs.', 5000, 'USD', '2025-03-31', 'Must be an African entrepreneur with a viable business idea or early-stage business.', 'https://www.tonyelumelufoundation.org/', ARRAY['All African Countries'], ARRAY['Business', 'Entrepreneurship'], ARRAY['Professional']),
('Chevening Scholarships', 'UK Foreign Office', 'Fully funded scholarships for one-year master degrees in the UK for future leaders.', 35000, 'GBP', '2025-11-02', 'Undergraduate degree, 2+ years work experience, leadership potential, return to home country for 2 years.', 'https://www.chevening.org/', ARRAY['Nigeria', 'Kenya', 'South Africa', 'Ghana', 'Egypt'], ARRAY['All Fields'], ARRAY['Graduate']),
('World Bank Africa Fellowship Program', 'World Bank', 'Fellowship for African students pursuing graduate studies in development-related fields.', 30000, 'USD', '2025-06-15', 'Must be a national of a Sub-Saharan African country, enrolled in a graduate program in development studies.', 'https://www.worldbank.org/scholarships', ARRAY['All African Countries'], ARRAY['Economics', 'Development Studies', 'Public Policy'], ARRAY['Graduate', 'PhD'])