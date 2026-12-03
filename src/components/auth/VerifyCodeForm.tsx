'use client'

import React, { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { verifySignupCodeAction, sendSignupVerificationCodeAction } from '@/app/actions/authAction'

interface VerifyCodeFormProps {
    email: string
    displayName: string
    initialDevCode?: string
    onSuccess: () => void
    onError: (msg: string) => void
}

export function VerifyCodeForm({
                                   email,
                                   displayName,
                                   initialDevCode,
                                   onSuccess,
                                   onError,
                               }: VerifyCodeFormProps) {
    const [code, setCode] = useState('')
    const [devCode, setDevCode] = useState(initialDevCode)
    const [loading, setLoading] = useState(false)
    const [resending, setResending] = useState(false)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setLoading(true)

        try {
            const res = await verifySignupCodeAction(email, code)
            if (res?.error) {
                throw new Error(res.error)
            }
            onSuccess()
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : 'Verification failed.')
        } finally {
            setLoading(false)
        }
    }

    const handleResend = async () => {
        setResending(true)
        try {
            const res = await sendSignupVerificationCodeAction(email, displayName)
            if (res?.error) {
                throw new Error(res.error)
            }
            setDevCode(res.devCode)
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : 'Could not resend code.')
        } finally {
            setResending(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <p className="text-sm text-zinc-600 text-center">
                Enter the 6-digit verification code sent to <span className="font-semibold text-zinc-800">{email}</span>. Check your spam or promotions folder if you don&apos;t see it in your primary inbox.
            </p>
            {devCode && (
                <p className="text-xs text-center text-zinc-500 bg-zinc-50 border border-zinc-200 rounded-lg py-2 px-3">
                    Dev test code: <span className="font-mono font-bold text-[#2D4A3E]">{devCode}</span>
                </p>
            )}
            <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1 ml-1">Verification Code</label>
                <div className="flex items-center bg-zinc-50 border border-zinc-200 focus-within:border-[#2D4A3E] rounded-xl overflow-hidden transition-all">
                    <div className="p-3 text-[#2D4A3E] border-r border-zinc-200 bg-white">
                        <KeyRound size={18} />
                    </div>
                    <input
                        type="text"
                        required
                        maxLength={6}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="123456"
                        className="flex-1 p-3 bg-transparent text-sm tracking-widest outline-none w-full"
                    />
                </div>
            </div>

            <button
                type="submit"
                disabled={loading || code.trim().length < 6}
                className="w-full rounded-full bg-gradient-to-r from-[#2D4A3E] to-[#436D5A] py-3.5 text-sm font-bold text-white shadow-lg hover:shadow-xl transition-all disabled:opacity-40 hover:cursor-pointer"
            >
                {loading ? 'Verifying...' : 'Verify & Continue to Login'}
            </button>

            <div className="text-center">
                <button
                    type="button"
                    onClick={handleResend}
                    disabled={resending}
                    className="text-xs font-semibold text-[#2D4A3E] hover:underline disabled:opacity-50"
                >
                    {resending ? 'Sending new code...' : 'Resend verification code'}
                </button>
            </div>
        </form>
    )
}