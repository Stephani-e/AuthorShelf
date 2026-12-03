'use server'

import crypto from 'node:crypto'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { sql } from '@/lib/db'
import { z } from 'zod'
import { sendMail } from '@/lib/mailer'

const AuthorSyncSchema = z.object({
    displayName: z
        .string()
        .trim()
        .min(1, 'Author name is required.')
        .max(50, 'Author name cannot exceed 50 characters.'),
    email: z.string().trim().pipe(z.email('Invalid email address format.')).optional(),
    provider: z.enum(['email', 'google']).optional(),
})

function escapeHtml(value: string) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;')
}

export async function syncAuthorAccountAction(input: {
    displayName: string
    email?: string
    provider?: 'email' | 'google'
}) {
    const validation = AuthorSyncSchema.safeParse(input)
    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const session = await auth.api.getSession({
        headers: await headers(),
    })
    const authUser = session?.user

    if (!authUser?.id) {
        return { error: 'Unauthorized: no active session found.' }
    }

    const safeDisplayName = validation.data.displayName || authUser.name || 'Author'
    const safeEmail = validation.data.email || authUser.email
    const method = validation.data.provider ?? 'email'

    if (!safeEmail) {
        return { error: 'Email is required to initialize author profile.' }
    }

    await sql`
        INSERT INTO public.authors (id, display_name, email, login_methods)
        VALUES (
                   ${authUser.id},
                   ${safeDisplayName},
                   ${safeEmail},
                   ARRAY[${method}]::text[]
               )
            ON CONFLICT (email) DO UPDATE
                                       SET display_name = COALESCE(NULLIF(public.authors.display_name, ''), EXCLUDED.display_name),
                                       login_methods = CASE
                                       WHEN public.authors.login_methods IS NULL THEN ARRAY[${method}]::text[]
                                       WHEN NOT (${method} = ANY(public.authors.login_methods))
                                       THEN array_append(public.authors.login_methods, ${method})
                                       ELSE public.authors.login_methods
        END
    `

    await sql`
        INSERT INTO public.profiles (id, role, display_name)
        VALUES (${authUser.id}, 'author', ${safeDisplayName})
            ON CONFLICT (id) DO NOTHING
    `

    return { success: true }
}

export async function markAuthorEmailVerifiedAction(email: string) {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) {
        return { error: 'Email is required.' }
    }

    await sql`
        UPDATE "user"
        SET "emailVerified" = true
        WHERE LOWER(email) = ${cleanEmail}
    `

    return { success: true }
}

export async function sendSignupVerificationCodeAction(email: string, displayName: string) {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) {
        return { error: 'Email is required.' }
    }

    const code = String(crypto.randomInt(100000, 999999))
    const id = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)

    await sql`DELETE FROM "verification" WHERE identifier = ${cleanEmail}`

    await sql`
        INSERT INTO "verification" (id, identifier, value, "expiresAt", "createdAt", "updatedAt")
        VALUES (${id}, ${cleanEmail}, ${code}, ${expiresAt.toISOString()}, NOW(), NOW())
    `

    const safeName = escapeHtml(displayName || 'Author')

    const mailResult = await sendMail({
        to: cleanEmail,
        subject: 'Your AuthorShelf Verification Code',
        html: `
            <div style="background-color: #EAE6DF; padding: 32px 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 12px 30px rgba(45, 74, 62, 0.12);">
                    <div style="background: linear-gradient(135deg, #2D4A3E 0%, #436D5A 100%); padding: 24px 28px; text-align: center;">
                        <div style="display: inline-block; background-color: #ffffff; color: #2D4A3E; font-weight: 800; font-size: 18px; padding: 6px 14px; border-radius: 999px; letter-spacing: -0.02em;">
                            AuthorShelf.
                        </div>
                    </div>
                    <div style="padding: 28px; color: #27272a; line-height: 1.6;">
                        <h1 style="margin: 0 0 12px; font-size: 22px; color: #2D4A3E;">Welcome to AuthorShelf, ${safeName}!</h1>
                        <p style="margin: 0 0 18px; font-size: 14px; color: #52525b;">
                            Enter this 6-digit code on the sign-up screen to verify your email address:
                        </p>
                        <div style="font-size: 30px; font-weight: 800; letter-spacing: 8px; padding: 18px; background-color: #EAE6DF; color: #2D4A3E; text-align: center; border-radius: 14px; margin: 20px 0;">
                            ${code}
                        </div>
                        <p style="margin: 16px 0 0; font-size: 12px; color: #71717a;">
                            This code expires in 15 minutes. If you did not create an AuthorShelf account, you can safely ignore this email.
                        </p>
                    </div>
                    <div style="background-color: #faf9f7; padding: 16px 28px; border-top: 1px solid #e4e4e7; text-align: center; font-size: 12px; color: #71717a;">
                        AuthorShelf Creator Studio &bull; Need help? Reply to this email to reach AuthorShelf Support.
                    </div>
                </div>
            </div>
        `,
    })

    console.log(`[AuthorShelf Verification Code] ${cleanEmail}: ${code}`)

    return {
        success: true,
        devCode: process.env.NODE_ENV !== 'production' && mailResult.devFallback ? code : undefined,
    }
}

export async function verifySignupCodeAction(email: string, code: string) {
    const cleanEmail = email.trim().toLowerCase()
    const cleanCode = code.trim()

    if (!cleanEmail || !cleanCode) {
        return { error: 'Email and verification code are required.' }
    }

    const rows = await sql`
        SELECT id, value, "expiresAt"
        FROM "verification"
        WHERE identifier = ${cleanEmail}
        ORDER BY "createdAt" DESC
            LIMIT 1
    `

    const record = rows[0]
    if (!record) {
        return { error: 'No verification code found. Please request a new one.' }
    }

    if (new Date(record.expiresAt) < new Date()) {
        return { error: 'Verification code has expired. Please sign up again or request a new code.' }
    }

    if (record.value !== cleanCode) {
        return { error: 'Invalid verification code. Please check your email and try again.' }
    }

    await sql`
        UPDATE "user"
        SET "emailVerified" = true
        WHERE LOWER(email) = ${cleanEmail}
    `

    await sql`DELETE FROM "verification" WHERE identifier = ${cleanEmail}`

    return { success: true }
}

export async function inspectLoginEmailAction(email: string) {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) {
        return { isGoogleOnlyAccount: false }
    }

    const rows = await sql`
        SELECT
            EXISTS (
                SELECT 1
                FROM "user" u
                         JOIN "account" a ON a."userId" = u.id
                WHERE LOWER(u.email) = ${cleanEmail}
                  AND a."providerId" = 'google'
            ) AS has_google,
            EXISTS (
                SELECT 1
                FROM "user" u
                         JOIN "account" a ON a."userId" = u.id
                WHERE LOWER(u.email) = ${cleanEmail}
                  AND a."providerId" = 'credential'
                  AND a.password IS NOT NULL
            ) AS has_password
    `

    const row = rows[0]
    return {
        isGoogleOnlyAccount: Boolean(row?.has_google && !row?.has_password),
    }
}