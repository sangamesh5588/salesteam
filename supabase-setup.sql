-- Sales Person Verification System Database Setup
-- Run this script in your Supabase SQL Editor

-- 1. Create the sales person applications table
CREATE TABLE sales_person_applications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    address TEXT NOT NULL,
    identity_type TEXT NOT NULL CHECK (identity_type IN ('Passport', 'Driver''s License', 'National ID Card', 'Aadhaar Card', 'Voter ID', 'Other Government ID')),
    identity_number TEXT NOT NULL,
    identity_image_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    admin_notes TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID REFERENCES auth.users(id)
);

-- 2. Create indexes for better performance
CREATE INDEX idx_sales_person_applications_user_id ON sales_person_applications(user_id);
CREATE INDEX idx_sales_person_applications_status ON sales_person_applications(status);
CREATE INDEX idx_sales_person_applications_submitted_at ON sales_person_applications(submitted_at DESC);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE sales_person_applications ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS policies
-- Users can only view their own applications
CREATE POLICY "Users can view their own applications" ON sales_person_applications
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own applications
CREATE POLICY "Users can insert their own applications" ON sales_person_applications
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 5. Create storage bucket for identity documents
INSERT INTO storage.buckets (id, name, public) 
VALUES ('identity-documents', 'identity-documents', true)
ON CONFLICT (id) DO NOTHING;

-- 6. Create storage policy for identity documents
CREATE POLICY "Users can upload their own identity documents" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'identity-documents' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can view their own identity documents" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'identity-documents' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- 7. Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at column if it doesn't exist
ALTER TABLE sales_person_applications ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create trigger for updated_at
CREATE TRIGGER update_sales_person_applications_updated_at 
    BEFORE UPDATE ON sales_person_applications 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 8. Grant necessary permissions (simplified for compatibility)
GRANT ALL ON sales_person_applications TO authenticated;
GRANT ALL ON storage.objects TO authenticated;
