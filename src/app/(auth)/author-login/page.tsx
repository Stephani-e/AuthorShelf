'use client'

import React, { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { Mail, Lock, EyeOff, Eye, CheckCircle2 } from 'lucide-react'
import { authClient } from '@/lib/auth/client'
import { inspectLoginEmailAction } from '@/app/actions/authAction'

const SUPPORT_EMAIL = 'byteandsecurity.support+authorshelf-author@gmail.com'
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    'AuthorShelf Login Support'
)}&body=${encodeURIComponent(
    'Hi AuthorShelf Support,\n\nI am having trouble signing in to my account.\n\nAccount Email: \nWhat happened: '
)}`

function LoginFormContent() {
    const router = useRouter()
    const searchParams = useSearchParams()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)

    const [isEmailValid, setIsEmailValid] = useState(false)

    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{
        text: string
        type: 'success' | 'error'
        variant?: 'google-only' | 'invalid-credentials' | 'generic'
    } | null>(null)

    useEffect(() => {
        const callbackError = searchParams.get('error')
        if (callbackError) {
            setMessage({
                text:
                    callbackError === 'account_not_linked'
                        ? 'This email already has a sign-in method. Sign in with your email and password below.'
                        : 'Authentication failed. Please try again.',
                type: 'error',
                variant: 'generic',
            })
        }
    }, [searchParams])

    useEffect(() => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        setIsEmailValid(emailRegex.test(email))
    }, [email])

    const isFormValid = isEmailValid && password.length > 0

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!isFormValid) return

        setLoading(true)
        setMessage(null)

        try {
            const cleanEmail = email.trim()
            const { error } = await authClient.signIn.email({
                email: cleanEmail,
                password,
                callbackURL: '/dashboard',
            })

            if (error) {
                const rawMsg = error.message || 'Invalid login credentials.'
                if (rawMsg.toLowerCase().includes('credential') || rawMsg.toLowerCase().includes('password')) {
                    const { isGoogleOnlyAccount } = await inspectLoginEmailAction(cleanEmail)
                    if (isGoogleOnlyAccount) {
                        setMessage({
                            text: 'This account was created with Google and does not have a password attached yet. Sign in with Google and set a password in Profile → Settings, use Forgot Password, or reach out to support below.',
                            type: 'error',
                            variant: 'google-only',
                        })
                        return
                    }

                    setMessage({
                        text: 'Invalid email or password. If you have forgotten your password, use Forgot Password or reach out to support below.',
                        type: 'error',
                        variant: 'invalid-credentials',
                    })
                    return
                }
                throw new Error(rawMsg)
            }

            setMessage({
                text: 'Signed in! Redirecting you to your Creator Studio...',
                type: 'success',
            })

            setTimeout(() => {
                router.refresh()
                router.push('/dashboard')
            }, 1200)
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Invalid login credentials.'
            setMessage({ text: msg, type: 'error', variant: 'generic' })
        } finally {
            setLoading(false)
        }
    }

    const handleGoogleAuth = async () => {
        setMessage(null)
        const { error } = await authClient.signIn.social({
            provider: 'google',
            callbackURL: '/dashboard?welcome=google',
        })
        if (error) {
            setMessage({ text: error.message || 'Google sign-in failed.', type: 'error', variant: 'generic' })
        }
    }

    return (
        <main className="min-h-screen flex bg-linear-to-br from-[#2D4A3E] to-[#EAE6DF] font-sans text-zinc-900">
            <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8">
                <div className="w-full max-w-md bg-white rounded-4xl shadow-xl p-8 relative overflow-hidden">
                    <div className="text-center mb-8">
                        <Link href="/" className="font-serif text-2xl font-bold text-[#2D4A3E] tracking-tight">
                            AuthorShelf.
                        </Link>
                        <div className="mt-6 flex items-center justify-center gap-4">
                            <div className="h-px bg-zinc-200 flex-1"></div>
                            <h2 className="text-lg font-semibold text-zinc-800">Log In</h2>
                            <div className="h-px bg-zinc-200 flex-1"></div>
                        </div>
                    </div>

                    {message && (
                        <div
                            role="status"
                            aria-live="polite"
                            className={`mb-6 rounded-xl p-3.5 text-sm font-medium border ${
                                message.type === 'error'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                        >
                            <div className="flex items-start gap-2.5">
                                {message.type === 'success' && (
                                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                                )}
                                <div className="space-y-2">
                                    <p>{message.text}</p>
                                    {message.type === 'error' && (
                                        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                                            <Link href="/forgot-password" className="underline text-[#2D4A3E] hover:text-[#1d3028]">
                                                Forgot Password
                                            </Link>
                                            <span className="text-rose-300">•</span>
                                            <a href={SUPPORT_MAILTO} className="underline text-[#2D4A3E] hover:text-[#1d3028]">
                                                Email AuthorShelf Support
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold text-zinc-700 mb-1 ml-1">Login / Email</label>
                            <div
                                className={`flex items-center bg-zinc-50 border rounded-xl overflow-hidden transition-all ${
                                    email && !isEmailValid ? 'border-rose-300' : 'border-zinc-200'
                                }`}
                            >
                                <div className="p-3 text-[#2D4A3E] border-r border-zinc-200 bg-white">
                                    <Mail size={18} />
                                </div>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="author@example.com"
                                    className="flex-1 p-3 bg-transparent text-sm outline-none w-full"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-zinc-700 mb-1 ml-1">Password</label>
                            <div className="flex items-center bg-zinc-50 border focus-within:border-[#2D4A3E] rounded-xl overflow-hidden transition-all">
                                <div className="p-3 text-[#2D4A3E] border-r border-zinc-200 bg-white">
                                    <Lock size={18} />
                                </div>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="flex-1 p-3 bg-transparent text-sm outline-none w-full"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="px-3 text-zinc-400 hover:text-zinc-600 transition-colors focus:outline-none"
                                >
                                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                </button>
                            </div>

                            <div className="mt-3 text-right">
                                <Link href="/forgot-password" className="text-xs font-medium text-[#2D4A3E] hover:text-[#1d3028]">
                                    Forgot your password?
                                </Link>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || !isFormValid}
                            className="w-full rounded-full bg-gradient-to-r from-[#2D4A3E] to-[#436D5A] py-3.5 text-sm font-bold text-white shadow-lg hover:shadow-xl hover:shadow-[#2D4A3E]/20 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-40 hover:cursor-pointer mt-4"
                        >
                            {loading ? 'Authenticating...' : 'Sign In'}
                        </button>
                    </form>

                    <div className="mt-6 flex items-center justify-center gap-4">
                        <div className="h-px bg-zinc-200 flex-1"></div>
                        <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Or</span>
                        <div className="h-px bg-zinc-200 flex-1"></div>
                    </div>

                    <button
                        type="button"
                        onClick={handleGoogleAuth}
                        className="mt-6 w-full flex items-center justify-center gap-3 rounded-full border border-zinc-200 bg-white py-3 text-sm font-semibold text-zinc-700 shadow-sm hover:cursor-pointer hover:bg-zinc-50 hover:shadow-[#2D4A3E]/20 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                    >
                        <svg viewBox="0 0 24 24" className="w-5 h-5">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Continue with Google
                    </button>

                    <div className="mt-8 text-center text-sm font-medium text-zinc-600 space-y-2">
                        <p>
                            Don&apos;t have an account?{' '}
                            <Link href="/author-signup" className="text-[#2D4A3E] hover:text-[#1d3028] font-bold">
                                Sign Up here
                            </Link>
                        </p>
                        <p className="text-xs text-zinc-500">
                            Having trouble signing in? Email us at{' '}
                            <a href={SUPPORT_MAILTO} className="text-[#2D4A3E] hover:underline font-semibold">
                                AuthorShelf Support
                            </a>
                        </p>
                    </div>
                </div>
            </div>

            <div className="hidden lg:flex w-1/2 flex-col items-center justify-center p-12 lg:pr-16 xl:pr-24 relative">
                <div className="text-center z-10">
                    <div className="w-16 h-16 bg-white rounded-2xl shadow-lg flex items-center justify-center mx-auto">
                        <span className="font-serif text-3xl font-bold text-[#2D4A3E]">A</span>
                    </div>
                    <h1 className="text-3xl font-bold text-zinc-800 mb-4">
                        Welcome to the AuthorShelf<br />Creator Studio
                    </h1>
                </div>

                <div className="relative w-full max-w-lg aspect-square rounded-4xl overflow-hidden shadow-[0_20px_60px_-20px_rgba(45,74,62,0.3)] border border-white">
                    <Image
                        src="/Images/AuthorLogin.jpg"
                        alt="Author Workspace"
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                    />
                </div>
            </div>
        </main>
    )
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-[#EAE6DF]" />}>
            <LoginFormContent />
        </Suspense>
    )
}