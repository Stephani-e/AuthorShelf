'use client'

import React, { useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Lock, Eye, EyeOff, CheckCircle2, Circle, ArrowLeft } from 'lucide-react'
import { authClient } from '@/lib/auth/client'

const SUPPORT_EMAIL = 'byteandsecurity.support+authorshelf-author@gmail.com'
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    'AuthorShelf Password Reset Issue'
)}&body=${encodeURIComponent(
    'Hi AuthorShelf Support,\n\nI ran into an issue while setting my new password.\n\nAccount Email: \nWhat happened: '
)}`

function ResetPasswordContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const token = searchParams.get('token') || ''

    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

    const pwdChecks = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password),
    }

    const isPasswordValid = Object.values(pwdChecks).every(Boolean) && password === confirmPassword

    const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!token) {
            setMessage({ text: 'Missing or invalid reset token. Please request a new reset link.', type: 'error' })
            return
        }
        if (!isPasswordValid) return

        setLoading(true)
        setMessage(null)

        try {
            const { error } = await authClient.resetPassword({
                newPassword: password,
                token,
            })

            if (error) {
                throw new Error(error.message || 'Password reset failed.')
            }

            setMessage({
                text: 'Your password has been reset! Sending you to the login page...',
                type: 'success',
            })

            setTimeout(() => {
                router.push('/author-login')
            }, 1800)
        } catch (err: unknown) {
            setMessage({
                text: err instanceof Error ? err.message : 'Password reset failed.',
                type: 'error',
            })
        } finally {
            setLoading(false)
        }
    }

    const Requirement = ({ met, text }: { met: boolean; text: string }) => (
        <div className={`flex items-center gap-1.5 text-xs ${met ? 'text-[#2D4A3E]' : 'text-zinc-400'}`}>
            {met ? <CheckCircle2 size={14} /> : <Circle size={14} />}
            <span>{text}</span>
        </div>
    )

    return (
        <main className="min-h-screen flex items-center justify-center bg-linear-to-br from-[#2D4A3E] to-[#EAE6DF] p-4 font-sans text-zinc-900">
            <div className="w-full max-w-md bg-white rounded-4xl shadow-xl p-8">
                <div className="text-center mb-8">
                    <Link href="/" className="font-serif text-2xl font-bold text-[#2D4A3E] tracking-tight">
                        AuthorShelf.
                    </Link>
                    <h1 className="mt-4 text-xl font-bold text-zinc-800">Set New Password</h1>
                    <p className="mt-1 text-sm text-zinc-500">Choose a strong new password for your account.</p>
                </div>

                {message && (
                    <div
                        role="status"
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
                                            Request New Link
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

                <form onSubmit={handleReset} className="space-y-5">
                    <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1 ml-1">New Password</label>
                        <div className="flex items-center bg-zinc-50 border border-zinc-200 focus-within:border-[#2D4A3E] rounded-xl overflow-hidden">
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
                                className="px-3 text-zinc-400 hover:text-zinc-600"
                            >
                                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 ml-1">
                            <Requirement met={pwdChecks.length} text="8+ characters" />
                            <Requirement met={pwdChecks.uppercase} text="Uppercase letter" />
                            <Requirement met={pwdChecks.number} text="At least 1 number" />
                            <Requirement met={pwdChecks.special} text="Special character" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1 ml-1">Confirm Password</label>
                        <div className="flex items-center bg-zinc-50 border border-zinc-200 focus-within:border-[#2D4A3E] rounded-xl overflow-hidden">
                            <div className="p-3 text-[#2D4A3E] border-r border-zinc-200 bg-white">
                                <Lock size={18} />
                            </div>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="••••••••"
                                className="flex-1 p-3 bg-transparent text-sm outline-none w-full"
                            />
                        </div>
                        {confirmPassword && password !== confirmPassword && (
                            <p className="mt-1 text-xs text-rose-500 ml-1">Passwords do not match.</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading || !isPasswordValid || !token}
                        className="w-full rounded-full bg-gradient-to-r from-[#2D4A3E] to-[#436D5A] py-3.5 text-sm font-bold text-white shadow-lg hover:shadow-xl transition-all disabled:opacity-40 hover:cursor-pointer"
                    >
                        {loading ? 'Updating Password...' : 'Update Password'}
                    </button>
                </form>

                <div className="mt-6 text-center space-y-2">
                    <Link
                        href="/author-login"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2D4A3E] hover:underline"
                    >
                        <ArrowLeft size={15} /> Back to Log In
                    </Link>
                    <p className="text-xs text-zinc-500">
                        Need assistance? Email us at{' '}
                        <a href={SUPPORT_MAILTO} className="text-[#2D4A3E] hover:underline font-semibold">
                            AuthorShelf Support
                        </a>
                    </p>
                </div>
            </div>
        </main>
    )
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-[#EAE6DF]" />}>
            <ResetPasswordContent />
        </Suspense>
    )
}