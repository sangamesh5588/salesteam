'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
}

interface VerificationStatus {
  id: string
  full_name: string
  address: string
  identity_type: string
  identity_number: string
  status: 'pending' | 'approved' | 'rejected' | 'under_review' | 'expired'
  submitted_at: string
  admin_notes?: string
  status_name: string
  status_description: string
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null)
  const [verificationsLoading, setVerificationsLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/auth')
        return
      }
      
      setUser(user as User)
      setLoading(false)
      
      // Check for verification status using new enhanced schema
      await checkVerificationStatus(user.id)
    }

    getUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          router.push('/auth')
        } else {
          setUser(session.user as User)
          setLoading(false)
          await checkVerificationStatus(session.user.id)
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [router])

  const checkVerificationStatus = async (userId: string) => {
    setVerificationsLoading(true)
    try {
      // First, get or create the sales person record
      const { data: salesPerson, error: salesPersonError } = await supabase
        .from('sales_persons')
        .select('*')
        .eq('user_id', userId)
        .single()

      // If no sales person record exists, user hasn't submitted any applications yet
      if (salesPersonError && salesPersonError.code === 'PGRST116') {
        setVerificationStatus(null)
        return
      }

      if (salesPersonError) {
        console.error('Error fetching sales person:', salesPersonError)
        return
      }

      // Now check for verification applications using the enhanced schema
      const { data, error } = await supabase
        .from('verification_applications')
        .select(`
          *,
          verification_statuses (
            status_name,
            status_description
          ),
          identity_types (
            type_name,
            type_description
          )
        `)
        .eq('sales_person_id', salesPerson.id)
        .order('submitted_at', { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching verification status:', error)
        return
      }

      if (data) {
        // Format the data to match our interface
        setVerificationStatus({
          id: data.id,
          full_name: `${salesPerson.first_name} ${salesPerson.last_name}`,
          address: data.full_address || '',
          identity_type: data.identity_types?.type_name || '',
          identity_number: data.identity_number || '',
          status: data.verification_statuses?.status_name || 'pending',
          submitted_at: data.submitted_at,
          admin_notes: data.admin_notes,
          status_name: data.verification_statuses?.status_name || '',
          status_description: data.verification_statuses?.status_description || ''
        })
      } else {
        setVerificationStatus(null)
      }
    } catch (err) {
      console.error('Error checking verification status:', err)
    } finally {
      setVerificationsLoading(false)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/auth')
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium"
    switch (status) {
      case 'pending':
        return `${baseClasses} bg-yellow-100 text-yellow-800 border border-yellow-200`
      case 'under_review':
        return `${baseClasses} bg-blue-100 text-blue-800 border border-blue-200`
      case 'approved':
        return `${baseClasses} bg-green-100 text-green-800 border border-green-200`
      case 'rejected':
        return `${baseClasses} bg-red-100 text-red-800 border border-red-200`
      case 'expired':
        return `${baseClasses} bg-gray-100 text-gray-800 border border-gray-200`
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 border border-gray-200`
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return '⏳'
      case 'under_review':
        return '🔍'
      case 'approved':
        return '✅'
      case 'rejected':
        return '❌'
      case 'expired':
        return '⏰'
      default:
        return '📋'
    }
  }

  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Your application is being reviewed by our admin team.'
      case 'under_review':
        return 'Your documents are currently under review.'
      case 'approved':
        return 'Congratulations! Your verification has been approved.'
      case 'rejected':
        return 'Your application was rejected. You can submit a new application.'
      case 'expired':
        return 'Your application has expired. Please submit a new one.'
      default:
        return 'Status update pending.'
    }
  }

  const canResubmit = (status: string) => {
    return status === 'rejected' || status === 'expired'
  }

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Modern Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-sm">SV</span>
              </div>
              <h1 className="text-xl font-bold text-slate-800">Sales Verification</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden sm:block">
                <p className="text-sm text-slate-600">{user.email}</p>
              </div>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors duration-200"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Welcome Section */}
        <div className="mb-8">
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-white text-2xl">👋</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-2">
                {getGreeting()}, {user.email.split('@')[0]}!
              </h2>
              <p className="text-slate-600 text-lg max-w-2xl mx-auto">
                Welcome to your sales verification dashboard. Track your application status and manage your identity verification process.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Verification Status Section */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-800">Verification Status</h3>
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 text-lg">🛡️</span>
                </div>
              </div>
              
              {verificationsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                    <p className="text-slate-600">Checking your verification status...</p>
                  </div>
                </div>
              ) : !verificationStatus ? (
                <div className="text-center py-8">
                  <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-blue-600 text-3xl">📝</span>
                  </div>
                  <h4 className="text-lg font-semibold text-slate-800 mb-2">No Application Submitted</h4>
                  <p className="text-slate-600 mb-6 max-w-md mx-auto">
                    Start your sales person verification process by submitting your identity documents for review.
                  </p>
                  <button
                    onClick={() => router.push('/verification')}
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-200 transform hover:scale-105 shadow-lg"
                  >
                    <span className="mr-2">🚀</span>
                    Start Verification
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Status Card */}
                  <div className="bg-slate-50 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{getStatusIcon(verificationStatus.status)}</span>
                        <div>
                          <h4 className="font-semibold text-slate-800">
                            {verificationStatus.status_name ? 
                              verificationStatus.status_name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 
                              'Unknown'
                            }
                          </h4>
                          <p className="text-sm text-slate-600">{getStatusMessage(verificationStatus.status)}</p>
                        </div>
                      </div>
                      <span className={getStatusBadge(verificationStatus.status)}>
                        {verificationStatus.status_name ? 
                          verificationStatus.status_name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 
                          'Unknown'
                        }
                      </span>
                    </div>
                    
                    {/* Application Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-white rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-slate-500">👤</span>
                          <span className="text-sm font-medium text-slate-700">Full Name</span>
                        </div>
                        <p className="text-slate-800">{verificationStatus.full_name}</p>
                      </div>
                      
                      <div className="bg-white rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-slate-500">🆔</span>
                          <span className="text-sm font-medium text-slate-700">Identity Type</span>
                        </div>
                        <p className="text-slate-800">{verificationStatus.identity_type}</p>
                      </div>
                      
                      <div className="bg-white rounded-lg p-4 sm:col-span-2">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-slate-500">📍</span>
                          <span className="text-sm font-medium text-slate-700">Address</span>
                        </div>
                        <p className="text-slate-800">{verificationStatus.address}</p>
                      </div>
                      
                      <div className="bg-white rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-slate-500">📅</span>
                          <span className="text-sm font-medium text-slate-700">Submitted</span>
                        </div>
                        <p className="text-slate-800">
                          {new Date(verificationStatus.submitted_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                      
                      <div className="bg-white rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-slate-500">🔢</span>
                          <span className="text-sm font-medium text-slate-700">ID Number</span>
                        </div>
                        <p className="text-slate-800 font-mono text-sm">
                          {verificationStatus.identity_number ? 
                            `${verificationStatus.identity_number.substring(0, 4)}${'•'.repeat(Math.max(0, verificationStatus.identity_number.length - 4))}` : 
                            'Not provided'
                          }
                        </p>
                      </div>
                    </div>
                    
                    {verificationStatus.admin_notes && (
                      <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-blue-600">💬</span>
                          <span className="text-sm font-medium text-blue-800">Admin Notes</span>
                        </div>
                        <p className="text-blue-700 text-sm">{verificationStatus.admin_notes}</p>
                      </div>
                    )}
                    
                    {/* Action Buttons */}
                    <div className="mt-6 flex flex-col sm:flex-row gap-3">
                      {verificationStatus.status === 'pending' && (
                        <div className="flex-1 bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
                          <span className="text-yellow-600 text-2xl mb-2 block">⏳</span>
                          <p className="text-yellow-800 font-medium">Awaiting Review</p>
                          <p className="text-yellow-600 text-sm mt-1">Our team will review your application soon</p>
                        </div>
                      )}
                      
                      {verificationStatus.status === 'under_review' && (
                        <div className="flex-1 bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                          <span className="text-blue-600 text-2xl mb-2 block">🔍</span>
                          <p className="text-blue-800 font-medium">Under Review</p>
                          <p className="text-blue-600 text-sm mt-1">Your documents are being verified</p>
                        </div>
                      )}
                      
                      {verificationStatus.status === 'approved' && (
                        <div className="flex-1 bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                          <span className="text-green-600 text-2xl mb-2 block">🎉</span>
                          <p className="text-green-800 font-medium">Approved!</p>
                          <p className="text-green-600 text-sm mt-1">You are now a verified sales person</p>
                        </div>
                      )}
                      
                      {canResubmit(verificationStatus.status) && (
                        <button
                          onClick={() => router.push('/verification')}
                          className="flex-1 inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-red-500 to-pink-600 text-white font-medium rounded-xl hover:from-red-600 hover:to-pink-700 transition-all duration-200 transform hover:scale-105 shadow-lg"
                        >
                          <span className="mr-2">📝</span>
                          Submit New Application
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => router.push('/verification')}
                  className="w-full flex items-center space-x-3 p-3 text-left hover:bg-slate-50 rounded-lg transition-colors duration-200"
                >
                  <span className="text-blue-600 text-xl">📝</span>
                  <div>
                    <p className="font-medium text-slate-800">Submit Verification</p>
                    <p className="text-sm text-slate-600">Start or update your application</p>
                  </div>
                </button>
                
                <div className="flex items-center space-x-3 p-3 text-left">
                  <span className="text-green-600 text-xl">✅</span>
                  <div>
                    <p className="font-medium text-slate-800">Verification Guide</p>
                    <p className="text-sm text-slate-600">Learn about the process</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Help & Support */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 border border-blue-200">
              <div className="text-center">
                <span className="text-3xl mb-3 block">💬</span>
                <h3 className="font-bold text-slate-800 mb-2">Need Help?</h3>
                <p className="text-slate-600 text-sm mb-4">
                  Contact our support team for assistance with your verification process.
                </p>
                <button className="inline-flex items-center px-4 py-2 bg-white text-blue-600 font-medium rounded-lg hover:bg-blue-50 transition-colors duration-200 border border-blue-200">
                  <span className="mr-2">📧</span>
                  Contact Support
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
