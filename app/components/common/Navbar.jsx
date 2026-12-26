'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/app/context/AuthContext'
import Dialog from '@/components/common/Dialog'

const CLOSING = 260 // ms, the same as in `.drawer` in globals.css
const MENU_BUTTON = 'min-h-13 w-full rounded-full px-6 flex items-center justify-center text-center text-sm font-semibold uppercase tracking-wide transition-colors cursor-pointer'
const LIGHT = 'bg-[#E0ECD9] text-[#173A00] hover:bg-[#C5D9B9]'
const DARK = 'bg-[#173A00] text-white hover:bg-[#0F2A00]'

const Navbar = () => {
  const [menu, setMenu] = useState('closed') // closed, open, or closing while it slides away
  const timer = useRef(null)
  const currentPath = usePathname()
  const router = useRouter()
  const { user, logout, loading } = useAuth()
  
  const openMenu = () => {
    clearTimeout(timer.current)
    setMenu('open')
  }
  const closeMenu = () => {
    clearTimeout(timer.current)
    setMenu('closing')
    timer.current = setTimeout(() => setMenu('closed'), CLOSING)
  }

  // On a screen that became wide, for example a turned tablet, the menu is hidden, so it must not stay open
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)')
    const close = () => wide.matches && setMenu('closed')
    wide.addEventListener('change', close)
    return () => {
      wide.removeEventListener('change', close)
      clearTimeout(timer.current)
    }
  }, [])

  const handleLogout = async () => {
    await logout()
    router.push('/')
  }

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Room', href: '/room' },
    { name: 'Gallery', href: '/gallery' },
    { name: 'Contact', href: '/contact' },
    { name: 'Reviews', href: '/reviews' },
    { name: 'About', href: '/about' }
  ]

  // Don't render auth buttons until loading is complete
  const renderAuthButtons = () => {
    if (loading) {
      return (
        <div className="rounded-full px-6 py-2 text-sm uppercase tracking-wide text-[#173A00]">
          <div className="w-16 h-4 bg-[#C5D9B9] rounded animate-pulse"></div>
        </div>
      )
    }

    if (user) {
      return (
        <button 
          className="rounded-full px-4 py-1 text-xs uppercase tracking-wide transition-all duration-200 font-light bg-transparent text-[#173A00] hover:bg-[#C5D9B9] flex items-center gap-2"
          onClick={() => router.push('/profile')}
        >
          Profile
        </button>
      )
    }

    return (
      <>
        <Link
          prefetch={false}
          href="/login"
          className="rounded-full px-4 py-1 text-xs uppercase tracking-wide transition-all duration-200 font-light bg-transparent text-[#173A00] hover:bg-[#C5D9B9]"
        >
          Login
        </Link>
        <Link
          prefetch={false}
          href="/signup"
          className="rounded-full px-4 py-1 text-xs uppercase tracking-wide transition-all duration-200 font-light bg-[#173A00] text-white border-2 border-[#173A00] hover:bg-[#0F2A00]"
        >
          Sign-up
        </Link>
      </>
    )
  }

  return (
    <>
      <nav aria-label="Main" className="w-full bg-[#173A00] py-2 border-b border-white/20">
        <div className="max-w-screen-xl mx-auto px-4 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center -my-2 ml-4 mr-4">
            <Image src="/logo.svg" alt="Breeze & Grains" width={1806} height={242} loading="eager" className="h-6 w-auto brightness-0 invert" />
          </div>

          {/* Desktop Links */}
          <div className="hidden lg:flex flex-1 justify-center">
            <div className="rounded-full px-6 py-2 flex items-center justify-between w-full max-w-6xl border-2 border-white/30">
              {navLinks.map((link) => (
                <Link
                  prefetch={false}
                  key={link.name}
                  href={link.href}
                  aria-current={currentPath === link.href ? 'page' : undefined}
                  className={`text-xs uppercase tracking-wide whitespace-nowrap transition-colors px-3 py-1 text-white ${
                    currentPath === link.href
                      ? 'font-bold'
                      : 'font-light hover:text-white/80'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Desktop Auth Buttons */}
          <div className="hidden lg:flex gap-4 h-12 bg-[#E0ECD9] rounded-full px-4 py-1 items-center ml-4">
            {renderAuthButtons()}
          </div>

          {/* Mobile Hamburger */}
          <button
            className="lg:hidden p-3 h-14 w-14 flex items-center justify-center"
            aria-label="Open the menu"
            aria-haspopup="dialog"
            onClick={openMenu}
          >
            <svg aria-hidden="true" className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile menu, slides in from the right and out again */}
      {menu !== 'closed' && (
        <Dialog
          label="Menu"
          onClose={closeMenu}
          data-closing={menu === 'closing' || undefined}
          className="drawer !m-0 !ml-auto h-dvh max-h-none w-[min(86vw,22rem)] max-w-none !bg-white shadow-2xl overflow-y-auto overscroll-contain lg:hidden"
        >
          <div className="min-h-full flex flex-col">
            <div className="bg-[#173A00] pl-6 pr-3 py-2 flex items-center justify-between">
              <Image src="/logo.svg" alt="Breeze & Grains" width={1806} height={242} loading="eager" className="h-6 w-auto brightness-0 invert" />
              <button type="button" aria-label="Close the menu" className="h-14 w-14 flex items-center justify-center text-white cursor-pointer" onClick={closeMenu}>
                <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex flex-col px-3 py-4">
              {navLinks.map((link) => (
                <Link
                  prefetch={false}
                  key={link.name}
                  href={link.href}
                  aria-current={currentPath === link.href ? 'page' : undefined}
                  className={`min-h-13 flex items-center rounded-xl px-4 text-base uppercase tracking-wide transition-colors text-[#173A00] ${
                    currentPath === link.href ? 'font-bold' : 'hover:bg-[#E0ECD9]'
                  }`}
                  onClick={closeMenu}
                >
                  {link.name}
                </Link>
              ))}
            </div>

            <div className="mx-6 pt-6 pb-8 flex flex-col gap-3 border-t border-gray-200">
              {loading ? (
                <div className="h-13 bg-gray-200 rounded-full animate-pulse" />
              ) : user ? (
                <>
                  <Link prefetch={false} href="/profile" className={`${MENU_BUTTON} ${LIGHT}`} onClick={closeMenu}>Profile</Link>
                  <button type="button" className={`${MENU_BUTTON} ${DARK}`} onClick={() => { handleLogout(); closeMenu() }}>Logout</button>
                </>
              ) : (
                <>
                  <Link prefetch={false} href="/login" className={`${MENU_BUTTON} ${LIGHT}`} onClick={closeMenu}>Login</Link>
                  <Link prefetch={false} href="/signup" className={`${MENU_BUTTON} ${DARK}`} onClick={closeMenu}>Sign-up</Link>
                </>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}

export default Navbar