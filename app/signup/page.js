'use client'

import Photo from '@/components/common/Photo'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/app/context/AuthContext'
import { PASSWORD_HINT, passwordProblem } from '@/app/lib/password-rules'
import GoogleLoginButton from '@/components/common/GoogleLoginButton'

export default function SignupPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const { login } = useAuth()

  const handleSignup = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const problem = passwordProblem(password, { email }) || (password !== confirmPassword && 'Passwords do not match')
    if (problem) {
      setError(problem)
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password, rememberMe }),
      })

      const data = await response.json()

      if (data.success) {
        login(data.user)
        
        // Redirect to profile or home page
        router.push('/profile')
        router.refresh()
      } else {
        setError(data.error || 'Registration failed')
      }
    } catch (err) {
      setError('An error occurred during registration')
      console.error('Signup error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white py-8">
      <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] max-w-6xl mx-auto gap-8 px-4">
        {/* Left side - Image card */}
        <div className="w-full lg:w-1/2 px-2 lg:px-6">
          <div className="h-full rounded-3xl relative overflow-hidden">
            {/* Background Image */}
            <Photo src="/image/image2.jpg" sizes="(min-width: 1024px) 560px, 92vw" loading="eager"
            />
            
            {/* Gradient overlay - transparent top to dark bottom */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/40 to-black/80"></div>
            
            {/* Content */}
            <div className="relative h-full p-8 md:p-12 flex flex-col justify-between">
              {/* Decorative icon */}
              <div aria-hidden className="text-white text-4xl md:text-5xl">✽</div>
              
              {/* Bottom text */}
              <div className="text-white">
                <p className="text-base md:text-lg mb-3 opacity-90">Join our community</p>
                <h2 className="text-2xl md:text-3xl font-bold leading-tight">
                  Create your Breeze & Grains account
                </h2>
              </div>
            </div>
          </div>
        </div>

        {/* Right side - Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center px-2 lg:px-8">
          <div className="w-full max-w-md">
            {/* Back Button */}
            <button 
              onClick={() => router.push('/')}
              className="flex items-center gap-2 text-[#173A00] hover:text-[#594B00] mb-6 md:mb-8 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span className="font-medium">Back to Home</span>
            </button>

            {/* Logo/Icon */}
            <div aria-hidden className="text-[#594B00] text-4xl mb-4 md:mb-6">✽</div>
            
            {/* Heading */}
            <h1 className="text-3xl md:text-4xl font-bold text-[#173A00] mb-2 md:mb-3">
              Create an account
            </h1>
            
            {/* Subtitle */}
            <p className="text-[#594B00] mb-6 md:mb-8">
              Join our community and unlock personalized experiences.
            </p>

            {/* Error message */}
            {error && (
              <div role="alert" className="mb-4 p-3 bg-red-100 text-red-800 rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSignup}>
            {/* Name Input */}
            <div className="mb-5 md:mb-6">
              <label htmlFor="name" className="block text-sm font-semibold text-[#173A00] mb-2">
                Full Name
              </label>
              <input
                type="text"
                id="name"
                autoComplete="name"
                maxLength={100}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-4 py-3 border border-[#594B00]/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594B00] focus:border-transparent bg-[#FFFBE6]"
              />
            </div>

            {/* Email Input */}
            <div className="mb-5 md:mb-6">
              <label htmlFor="email" className="block text-sm font-semibold text-[#173A00] mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-3 border border-[#594B00]/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594B00] focus:border-transparent bg-[#FFFBE6]"
              />
            </div>

            {/* Password Input */}
            <div className="mb-5 md:mb-6">
              <label htmlFor="password" className="block text-sm font-semibold text-[#173A00] mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  aria-describedby="password-hint"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  className="w-full px-4 py-3 border border-[#594B00]/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594B00] focus:border-transparent bg-[#FFFBE6]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 p-2 top-1/2 -translate-y-1/2 text-[#594B00] hover:text-[#173A00]"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </button>
              </div>
            </div>

            <p id="password-hint" className="-mt-3 mb-5 text-sm text-[#594B00]">{PASSWORD_HINT}</p>

            {/* Confirm Password Input */}
            <div className="mb-5 md:mb-6">
              <label htmlFor="confirm-password" className="block text-sm font-semibold text-[#173A00] mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirm-password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className="w-full px-4 py-3 border border-[#594B00]/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594B00] focus:border-transparent bg-[#FFFBE6]"
                />
                <button
                  type="button"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2 p-2 top-1/2 -translate-y-1/2 text-[#594B00] hover:text-[#173A00]"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Remember Me and Signup Button */}
            <div className="flex items-center justify-between mb-5 md:mb-6">
              <label className="flex items-center gap-2 text-[#173A00]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-[#594B00] border border-[#594B00]/30 rounded focus:ring-[#594B00] focus:ring-2"
                />
                <span>Remember me</span>
              </label>
              
              <button 
                type="submit"
                disabled={loading}
                className={`px-6 py-2 ${loading ? 'bg-gray-600' : 'bg-[#594B00] hover:bg-[#173A00]'} text-white font-semibold rounded-xl transition-colors`}
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </div>

            </form>

            {/* Divider */}
            <div className="flex items-center mb-5 md:mb-6">
              <div className="flex-1 border-t border-[#594B00]/30"></div>
              <span className="px-4 text-sm text-[#594B00]">or continue with</span>
              <div className="flex-1 border-t border-[#594B00]/30"></div>
            </div>

            {/* Social Signup Buttons */}
            <div className="flex gap-3 mb-6 md:mb-8">
              <GoogleLoginButton />
            </div>

            <p className="text-center text-sm text-[#594B00] mb-6">
              By creating an account you accept our <Link href="/terms" className="underline">Terms and Conditions</Link>. Our <Link href="/privacy" className="underline">Privacy Policy</Link> says how we use your information.
            </p>

            {/* Login link */}
            <p className="text-center text-[#594B00]">
              Already have an account?{' '}
              <a href="/login" className="text-[#594B00] font-semibold hover:text-[#173A00]">
                Login
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}