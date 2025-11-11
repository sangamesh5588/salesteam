"use client"

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

interface SalesPersonForm {
  firstName: string
  lastName: string
  employeeId: string
  phone: string
  department: string
  hireDate: string
  identityTypeId: string
  identityNumber: string
  fullAddress: string
  city: string
  stateProvince: string
  postalCode: string
  documentExpiryDate: string
  notes: string
  identityImage: File | null
}

interface IdentityType {
  id: string
  type_name: string
  type_description: string
}

export default function EnhancedVerificationForm() {
  const [form, setForm] = useState<SalesPersonForm>({
    firstName: '',
    lastName: '',
    employeeId: '',
    phone: '',
    department: '',
    hireDate: '',
    identityTypeId: '',
    identityNumber: '',
    fullAddress: '',
    city: '',
    stateProvince: '',
    postalCode: '',
    documentExpiryDate: '',
    notes: '',
    identityImage: null
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [identityTypes, setIdentityTypes] = useState<IdentityType[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    loadIdentityTypes()
    getCurrentUser()
  }, [])

  const loadIdentityTypes = async () => {
    try {
      const { data: types } = await supabase
        .from('identity_types')
        .select('*')
        .eq('is_active', true)
        .order('type_name')

      setIdentityTypes(types || [])
    } catch (err) {
      console.error('Error loading identity types:', err)
    }
  }

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setCurrentUser(user)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setForm(prev => ({ ...prev, identityImage: file }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      if (!currentUser) {
        setError('You must be logged in to submit the form')
        return
      }

      // Check if user already has a sales person record
      let { data: salesPerson } = await supabase
        .from('sales_persons')
        .select('*')
        .eq('user_id', currentUser.id)
        .single()

      // If no sales person record exists, create one
      if (!salesPerson) {
        const { data: newSalesPerson, error: createError } = await supabase
          .from('sales_persons')
          .insert({
            user_id: currentUser.id,
            first_name: form.firstName,
            last_name: form.lastName,
            employee_id: form.employeeId || null,
            email: currentUser.email,
            phone: form.phone || null,
            department: form.department || null,
            hire_date: form.hireDate || null
          })
          .select()
          .single()

        if (createError) {
          setError('Failed to create sales person record: ' + createError.message)
          return
        }
        salesPerson = newSalesPerson
      }

      let identityImageUrl = ''

      // Upload file if provided
      if (form.identityImage) {
        const fileExt = form.identityImage.name.split('.').pop()
        const fileName = `${currentUser.id}_${Date.now()}.${fileExt}`

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('identity-documents')
          .upload(fileName, form.identityImage)

        if (uploadError) {
          setError('Failed to upload identity document: ' + uploadError.message)
          return
        }

        const { data: urlData } = supabase.storage
          .from('identity-documents')
          .getPublicUrl(fileName)

        identityImageUrl = urlData.publicUrl
      }

      // Get pending status ID
      const { data: pendingStatus } = await supabase
        .from('verification_statuses')
        .select('id')
        .eq('status_name', 'pending')
        .single()

      // Submit verification application
      const { data: newApplication, error: submitError } = await supabase
        .from('verification_applications')
        .insert({
          sales_person_id: salesPerson.id,
          status_id: pendingStatus?.id,
          identity_type_id: form.identityTypeId,
          identity_number: form.identityNumber,
          full_address: form.fullAddress,
          city: form.city || null,
          state_province: form.stateProvince || null,
          postal_code: form.postalCode || null,
          document_expiry_date: form.documentExpiryDate || null,
          notes: form.notes || null
        })
        .select()
        .single()

      if (submitError) {
        setError('Failed to submit application: ' + submitError.message)
        return
      }

      setSuccess('Enhanced verification application submitted successfully! Your application will be reviewed by our admin team.')
      
      setTimeout(() => {
        router.push('/dashboard')
      }, 3000)

    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900">
              Enhanced Sales Person Verification
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Please provide your complete details for identity verification.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-8">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 rounded-md p-4">
                <p className="text-sm text-green-600">{success}</p>
              </div>
            )}

            {/* Personal Information Section */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
                    First Name *
                  </label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={form.firstName}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-black focus:border-black"
                  />
                </div>

                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={form.lastName}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-black focus:border-black"
                  />
                </div>

                <div>
                  <label htmlFor="identityTypeId" className="block text-sm font-medium text-gray-700">
                    Identity Type *
                  </label>
                  <select
                    id="identityTypeId"
                    name="identityTypeId"
                    value={form.identityTypeId}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-black focus:border-black"
                  >
                    <option value="">Select identity type</option>
                    {identityTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.type_name} - {type.type_description}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="identityNumber" className="block text-sm font-medium text-gray-700">
                    Identity Number *
                  </label>
                  <input
                    type="text"
                    id="identityNumber"
                    name="identityNumber"
                    value={form.identityNumber}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-black focus:border-black"
                  />
                </div>
              </div>
            </div>

            {/* Address Information Section */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Address Information</h3>
              <div className="space-y-6">
                <div>
                  <label htmlFor="fullAddress" className="block text-sm font-medium text-gray-700">
                    Complete Address *
                  </label>
                  <textarea
                    id="fullAddress"
                    name="fullAddress"
                    value={form.fullAddress}
                    onChange={handleInputChange}
                    required
                    rows={3}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-black focus:border-black"
                  />
                </div>
              </div>
            </div>

            {/* Document Upload Section */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Document Upload</h3>
              <div>
                <label htmlFor="identityImage" className="block text-sm font-medium text-gray-700">
                  Identity Document
                </label>
                <input
                  type="file"
                  id="identityImage"
                  onChange={handleFileChange}
                  accept="image/*,.pdf"
                  className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-black file:text-white hover:file:bg-gray-800"
                />
                <p className="mt-1 text-sm text-gray-500">
                  Upload a clear photo or scan of your identity document
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading || success !== ''}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Submitting Application...' : 'Submit Enhanced Verification Application'}
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Back to Dashboard
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
