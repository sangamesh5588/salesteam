"use client"

import { useState } from 'react'
import SignInForm from '@/components/SignInForm'
import SignUpForm from '@/components/SignUpForm'

export default function AuthPage() {
  const [isSignIn, setIsSignIn] = useState(true)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isSignIn ? 'Sign In' : 'Sign Up'}
          </h1>
          <p className="text-gray-600">
            {isSignIn ? 'Welcome back! Please sign in to your account.' : 'Create your new account to get started.'}
          </p>
        </div>
        
        <div className="mt-8">
          {isSignIn ? <SignInForm /> : <SignUpForm />}
        </div>
        
        <div className="text-center">
          <button
            onClick={() => setIsSignIn(!isSignIn)}
            className="text-sm text-gray-600 hover:text-gray-900 underline"
          >
            {isSignIn ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        </div>
      </div>
    </div>
  )
}
