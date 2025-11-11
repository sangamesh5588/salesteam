-- Enhanced Sales Person Verification System - Professional Database Schema
-- This creates a well-organized, scalable database structure
-- Run this in your Supabase SQL Editor

-- 1. Create reference table for verification statuses (for dropdowns)
CREATE TABLE verification_statuses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    status_name VARCHAR(50) UNIQUE NOT NULL,
    status_description TEXT,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create reference table for identity types (for dropdowns)
CREATE TABLE identity_types (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    type_name VARCHAR(100) UNIQUE NOT NULL,
    type_description TEXT,
    requires_number BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create sales persons table (main records)
CREATE TABLE sales_persons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    employee_id VARCHAR(50) UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    department VARCHAR(100),
    hire_date DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create verification applications table
CREATE TABLE verification_applications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sales_person_id UUID REFERENCES sales_persons(id) ON DELETE CASCADE,
    status_id UUID REFERENCES verification_statuses(id),
    identity_type_id UUID REFERENCES identity_types(id),
    identity_number VARCHAR(100) NOT NULL,
    full_address TEXT NOT NULL,
    city VARCHAR(100),
    state_province VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'India',
    document_expiry_date DATE,
    notes TEXT,
    admin_notes TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Create identity documents table
CREATE TABLE identity_documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    application_id UUID REFERENCES verification_applications(id) ON DELETE CASCADE,
    document_type VARCHAR(50) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    is_primary BOOLEAN DEFAULT false,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Create admin users table (for future admin panel)
CREATE TABLE admin_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    admin_level VARCHAR(50) DEFAULT 'standard',
    full_name VARCHAR(200) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    department VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Create audit log table (for tracking changes)
CREATE TABLE verification_audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    application_id UUID REFERENCES verification_applications(id) ON DELETE CASCADE,
    admin_user_id UUID REFERENCES admin_users(id),
    action_type VARCHAR(50) NOT NULL, -- 'status_change', 'note_added', 'document_uploaded'
    old_value TEXT,
    new_value TEXT,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Insert reference data for verification statuses
INSERT INTO verification_statuses (status_name, status_description, display_order) VALUES
('pending', 'Application submitted, awaiting review', 1),
('under_review', 'Currently being reviewed by admin', 2),
('approved', 'Application approved - verification successful', 3),
('rejected', 'Application rejected - additional documentation required', 4),
('expired', 'Application expired - resubmission required', 5);

-- 9. Insert reference data for identity types
INSERT INTO identity_types (type_name, type_description) VALUES
('passport', 'International Passport'),
('driving_license', 'Driver''s License'),
('national_id', 'National ID Card'),
('aadhaar_card', 'Aadhaar Card'),
('voter_id', 'Voter ID'),
('pan_card', 'PAN Card'),
('ration_card', 'Ration Card'),
('other_govt_id', 'Other Government Issued ID');

-- 10. Create indexes for better performance
CREATE INDEX idx_sales_persons_user_id ON sales_persons(user_id);
CREATE INDEX idx_sales_persons_email ON sales_persons(email);
CREATE INDEX idx_sales_persons_employee_id ON sales_persons(employee_id);
CREATE INDEX idx_verification_applications_sales_person_id ON verification_applications(sales_person_id);
CREATE INDEX idx_verification_applications_status_id ON verification_applications(status_id);
CREATE INDEX idx_verification_applications_submitted_at ON verification_applications(submitted_at DESC);
CREATE INDEX idx_verification_applications_reviewed_at ON verification_applications(reviewed_at);
CREATE INDEX idx_identity_documents_application_id ON identity_documents(application_id);
CREATE INDEX idx_admin_users_user_id ON admin_users(user_id);
CREATE INDEX idx_audit_log_application_id ON verification_audit_log(application_id);

-- 11. Enable Row Level Security (RLS) on all tables
ALTER TABLE verification_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_audit_log ENABLE ROW LEVEL SECURITY;

-- 12. Create RLS policies for sales_persons
CREATE POLICY "Users can view their own sales person record" ON sales_persons
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sales person record" ON sales_persons
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sales person record" ON sales_persons
    FOR UPDATE USING (auth.uid() = user_id);

-- 13. Create RLS policies for verification_applications
CREATE POLICY "Users can view their own applications" ON verification_applications
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM sales_persons 
            WHERE sales_persons.id = verification_applications.sales_person_id 
            AND sales_persons.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert their own applications" ON verification_applications
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM sales_persons 
            WHERE sales_persons.id = verification_applications.sales_person_id 
            AND sales_persons.user_id = auth.uid()
        )
    );

-- 14. Create RLS policies for identity_documents
CREATE POLICY "Users can view their own documents" ON identity_documents
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM verification_applications va
            JOIN sales_persons sp ON sp.id = va.sales_person_id
            WHERE va.id = identity_documents.application_id 
            AND sp.user_id = auth.uid()
        )
    );

-- 15. Admin users can view all data (for future admin panel)
CREATE POLICY "Admin users can view all sales persons" ON sales_persons
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM admin_users 
            WHERE admin_users.user_id = auth.uid() 
            AND admin_users.is_active = true
        )
    );

CREATE POLICY "Admin users can view all applications" ON verification_applications
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM admin_users 
            WHERE admin_users.user_id = auth.uid() 
            AND admin_users.is_active = true
        )
    );

-- 16. Reference tables are readable by all authenticated users
CREATE POLICY "Authenticated users can read verification statuses" ON verification_statuses
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can read identity types" ON identity_types
    FOR SELECT USING (auth.role() = 'authenticated');

-- 17. Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 18. Create triggers for updated_at
CREATE TRIGGER update_sales_persons_updated_at 
    BEFORE UPDATE ON sales_persons 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_verification_applications_updated_at 
    BEFORE UPDATE ON verification_applications 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_users_updated_at 
    BEFORE UPDATE ON admin_users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 19. Create function to log audit changes
CREATE OR REPLACE FUNCTION log_verification_change()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status_id IS DISTINCT FROM NEW.status_id THEN
        INSERT INTO verification_audit_log (
            application_id, 
            admin_user_id, 
            action_type, 
            old_value, 
            new_value
        ) VALUES (
            NEW.id,
            NEW.reviewed_by,
            'status_change',
            (SELECT status_name FROM verification_statuses WHERE id = OLD.status_id),
            (SELECT status_name FROM verification_statuses WHERE id = NEW.status_id)
        );
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 20. Create audit log trigger
CREATE TRIGGER log_verification_status_changes
    AFTER UPDATE ON verification_applications
    FOR EACH ROW EXECUTE FUNCTION log_verification_change();

-- 21. Grant necessary permissions
GRANT ALL ON verification_statuses TO authenticated;
GRANT ALL ON identity_types TO authenticated;
GRANT ALL ON sales_persons TO authenticated;
GRANT ALL ON verification_applications TO authenticated;
GRANT ALL ON identity_documents TO authenticated;
GRANT ALL ON admin_users TO authenticated;
GRANT ALL ON verification_audit_log TO authenticated;
GRANT ALL ON storage.objects TO authenticated;

-- 22. Create storage bucket for identity documents (if not exists)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('identity-documents', 'identity-documents', true)
ON CONFLICT (id) DO NOTHING;

-- 23. Create storage policies for documents
CREATE POLICY "Users can upload their own identity documents" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'identity-documents' 
        AND name LIKE (auth.uid()::text || '_%')
    );

CREATE POLICY "Users can view their own identity documents" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'identity-documents' 
        AND name LIKE (auth.uid()::text || '_%')
    );

-- Schema setup complete!
-- This creates a professional, scalable database structure with dropdown support
