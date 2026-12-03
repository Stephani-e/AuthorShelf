'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Mail, CheckCircle2, ArrowLeft } from 'lucide-react'
import { authClient } from '@/lib/auth/client'

const SUPPORT_EMAIL = 'byteandsecurity.support+authorshelf-author@gmail.com'
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    'AuthorShelf Password Reset Support'
)}&body=${encodeURIComponent(
    'Hi AuthorShelf Support,\n\nI need help resetting my password.\n\nAccount Email: \nWhat happened: '
)}`

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!isEmailValid) return

        setLoading(true)
        setMessage(null)

        try {
            const { error } = await authClient.requestPasswordReset({
                email: email.trim(),
                redirectTo: '/reset-password',
            })

            if (error) {
                throw new Error(error.message || 'Could not send password reset email.')
            }

            setMessage({
                text: 'If an account exists for that email, a password reset link has been sent. Please check your inbox (and your spam or promotions folder if you do not see it).',
                type: 'success',
            })
        } catch (err: unknown) {
            setMessage({
                text: err instanceof Error ? err.message : 'Something went wrong.',
                type: 'error',
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <main className="min-h-screen flex items-center justify-center bg-linear-to-br from-[#2D4A3E] to-[#EAE6DF] p-4 font-sans text-zinc-900">
            <div className="w-full max-w-md bg-white rounded-4xl shadow-xl p-8">
                <div className="text-center mb-8">
                    <Link href="/" className="font-serif text-2xl font-bold text-[#2D4A3E] tracking-tight">
                        AuthorShelf.
                    </Link>
                    <h1 className="mt-4 text-xl font-bold text-zinc-800">Forgot Password</h1>
                    <p className="mt-1 text-sm text-zinc-500">
                        Enter your email address and we&apos;ll send you a reset link.
                    </p>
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
                                    <a
                                        href={SUPPORT_MAILTO}
                                        className="inline-block text-xs font-semibold underline text-[#2D4A3E] hover:text-[#1d3028]"
                                    >
                                        Email AuthorShelf Support
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1 ml-1">Email</label>
                        <div className="flex items-center bg-zinc-50 border border-zinc-200 focus-within:border-[#2D4A3E] rounded-xl overflow-hidden transition-all">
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

                    <button
                        type="submit"
                        disabled={loading || !isEmailValid}
                        className="w-full rounded-full bg-gradient-to-r from-[#2D4A3E] to-[#436D5A] py-3.5 text-sm font-bold text-white shadow-lg hover:shadow-xl transition-all disabled:opacity-40 hover:cursor-pointer"
                    >
                        {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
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
                        Still locked out? Email us at{' '}
                        <a href={SUPPORT_MAILTO} className="text-[#2D4A3E] hover:underline font-semibold">
                            AuthorShelf Support
                        </a>
                    </p>
                </div>
            </div>
        </main>
    )
}