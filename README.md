# Sales Person Verification System

A complete Next.js authentication system with sales person identity verification functionality, built with Supabase integration.

## 🚀 Features

- **User Authentication**: Sign up, sign in, and dashboard with Supabase Auth
- **Sales Person Verification**: Complete form system for identity verification
- **Status Tracking**: Real-time verification status display
- **File Upload**: Identity document upload to Supabase Storage
- **Responsive Design**: Professional UI with Tailwind CSS
- **Security**: Row Level Security (RLS) policies in Supabase

## 🏗️ System Architecture

### User Flow
1. **Authentication**: Users sign up and sign in through `/auth`
2. **Dashboard**: Users land on dashboard showing their verification status
3. **Verification Form**: Users can submit identity verification at `/verification`
4. **Status Updates**: Dashboard shows current verification status (pending/approved/rejected)

### Database Schema
- **sales_person_applications** table stores verification requests
- **identity-documents** storage bucket for document uploads
- Row Level Security ensures users only access their own data

## 📁 Project Structure

```
auth-app/
├── app/
│   ├── auth/page.tsx          # Sign in/up page
│   ├── dashboard/page.tsx     # Main dashboard with verification status
│   ├── verification/page.tsx  # Identity verification form
│   └── page.ts               # Home page (redirects to auth/dashboard)
├── components/
│   ├── SignInForm.tsx        # Sign in component
│   ├── SignUpForm.tsx        # Sign up component
│   └── SalesPersonVerificationForm.tsx  # Verification form
├── lib/
│   └── supabase.ts           # Supabase client configuration
└── supabase-setup.sql        # Database setup script
```

## 🛠️ Setup Instructions

### 1. Environment Variables
Copy `.env.example` to `.env.local` and add your Supabase credentials:

```bash
cp .env.example .env.local
```

Add your Supabase project details:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. Database Setup
Run the SQL setup script in your Supabase SQL Editor:

1. Go to your Supabase project dashboard
2. Navigate to "SQL Editor"
3. Copy and paste the contents of `supabase-setup.sql`
4. Run the script to create tables and policies

### 3. Storage Setup (Automatic)
The setup script automatically creates:
- `identity-documents` storage bucket
- Storage policies for secure file access

### 4. Run the Application
```bash
npm install
npm run dev
```

Visit `http://localhost:3000` to see the app running.

## 📋 Verification Form Fields

The verification form collects:
- **Full Name**: User's complete name
- **Address**: Complete residential address
- **Identity Type**: 
  - Passport
  - Driver's License
  - National ID Card
  - Aadhaar Card
  - Voter ID
  - Other Government ID
- **Identity Number**: Document number
- **Identity Document**: Optional image/PDF upload

## 🔒 Security Features

- **Row Level Security (RLS)**: Users only access their own applications
- **File Upload Security**: Users can only upload/view their own documents
- **Authentication Required**: All pages require valid authentication
- **Input Validation**: Client and server-side validation

## 🎨 UI Features

- **Status Badges**: Visual indicators for pending/approved/rejected status
- **Loading States**: Spinners and skeleton screens
- **Error Handling**: User-friendly error messages
- **Responsive Design**: Works on all device sizes
- **Professional Styling**: Clean, modern interface

## 🚦 Current Status

✅ **Completed Features:**
- User authentication system
- Sales person verification form
- Dashboard with verification status
- File upload to Supabase Storage
- Database schema and RLS policies
- Responsive UI design
- Error handling and validation

## 🔄 Next Steps (For Admin Panel)

The system is ready for an admin panel to be added later:

1. **Admin Authentication**: Separate admin login system
2. **Verification Management**: View all applications
3. **Approval Workflow**: Approve/reject with notes
4. **Document Review**: View uploaded identity documents
5. **User Management**: Admin controls for user accounts

## 📱 Usage Example

1. **User signs up** → Redirected to auth page
2. **User signs in** → Redirected to dashboard
3. **Dashboard shows** "No verification application submitted"
4. **User clicks** "Start Verification" → Goes to form
5. **User fills form** and submits → Data stored in Supabase
6. **Dashboard updates** → Shows "pending" status
7. **Admin reviews** and updates status (future feature)

## 🛠️ Technical Details

- **Framework**: Next.js 14 with App Router
- **Database**: Supabase PostgreSQL
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **Styling**: Tailwind CSS
- **TypeScript**: Full type safety
- **State Management**: React hooks
- **File Upload**: Supabase Storage API

## 📄 License

This project is ready for production use and can be extended with additional features as needed.
