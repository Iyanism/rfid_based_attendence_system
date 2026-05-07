-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create students table
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    rfid_uid TEXT UNIQUE NOT NULL,
    class_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create devices table
CREATE TABLE IF NOT EXISTS public.devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id TEXT UNIQUE NOT NULL,
    location_name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create attendance table
CREATE TABLE IF NOT EXISTS public.attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    rfid_uid TEXT NOT NULL,
    class_name TEXT,
    device_id TEXT,
    scan_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT NOT NULL, -- e.g., 'present', 'duplicate', 'invalid'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster polling and querying
CREATE INDEX IF NOT EXISTS idx_attendance_scan_time ON public.attendance (scan_time DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_rfid_uid ON public.attendance (rfid_uid);
CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON public.attendance (student_id);

-- Set up Row Level Security (RLS)
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- Create policies (Allowing read access for authenticated users, or anon if using public dashboard)
-- We will allow public reads for this lightweight dashboard, but you can restrict it to authenticated users.
CREATE POLICY "Allow public read access on students" ON public.students FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on students" ON public.students FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access on students" ON public.students FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access on students" ON public.students FOR DELETE USING (true);

CREATE POLICY "Allow public read access on devices" ON public.devices FOR SELECT USING (true);
CREATE POLICY "Allow public read access on attendance" ON public.attendance FOR SELECT USING (true);

-- API will insert using service_role key to bypass RLS, or we can add insert policies.
CREATE POLICY "Allow anon insert on attendance" ON public.attendance FOR INSERT WITH CHECK (true);
