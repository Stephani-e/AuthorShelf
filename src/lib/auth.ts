import { betterAuth } from 'better-auth'
import { nextCookies } from 'better-auth/next-js'
import { Pool } from 'pg'
import { sendMail } from '@/lib/mailer'

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
})

function escapeHtml(value: string) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;')
}

export const auth = betterAuth({
    database: pool,

    baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
    secret: process.env.BETTER_AUTH_SECRET,
    emailAndPassword: {
        enabled: true,
        async sendResetPassword({ user, url }) {
            const safeName = escapeHtml(user.name || 'Author')
            const safeUrl = escapeHtml(url)
            console.log(`[AuthorShelf Password Reset Link] ${user.email}: ${url}`)

            await sendMail({
                to: user.email,
                subject: 'Reset Your AuthorShelf Password',
                html: `
                    <div style="background-color: #EAE6DF; padding: 32px 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                        <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 12px 30px rgba(45, 74, 62, 0.12);">
                            <div style="background: linear-gradient(135deg, #2D4A3E 0%, #436D5A 100%); padding: 24px 28px; text-align: center;">
                                <div style="display: inline-block; background-color: #ffffff; color: #2D4A3E; font-weight: 800; font-size: 18px; padding: 6px 14px; border-radius: 999px; letter-spacing: -0.02em;">
                                    AuthorShelf.
                                </div>
                            </div>
                            <div style="padding: 28px; color: #27272a; line-height: 1.6;">
                                <h1 style="margin: 0 0 12px; font-size: 22px; color: #2D4A3E;">Reset Your Password</h1>
                                <p style="margin: 0 0 14px; font-size: 15px; color: #3f3f46;">
                                    Hello <strong>${safeName}</strong>, we received a request to reset the password for your AuthorShelf account.
                                </p>
                                <p style="margin: 0 0 24px; font-size: 14px; color: #52525b;">
                                    Click the button below to choose a new password. This link is time-sensitive and expires shortly.
                                </p>
                                <div style="text-align: center; margin: 24px 0;">
                                    <a href="${safeUrl}" style="display: inline-block; background: linear-gradient(90deg, #2D4A3E 0%, #436D5A 100%); color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 14px 28px; border-radius: 999px;">
                                        Reset Password
                                    </a>
                                </div>
                                <div style="background-color: #f4f2ee; border-radius: 12px; padding: 14px; font-size: 12px; color: #52525b; word-break: break-all;">
                                    <p style="margin: 0 0 6px; font-weight: 600; color: #2D4A3E;">Button not working? Copy and paste this link:</p>
                                    <a href="${safeUrl}" style="color: #2D4A3E;">${safeUrl}</a>
                                </div>
                                <p style="margin: 20px 0 0; font-size: 12px; color: #71717a;">
                                    If you didn&apos;t request a password reset, you can safely ignore this email—your password will remain unchanged.
                                </p>
                            </div>
                            <div style="background-color: #faf9f7; padding: 16px 28px; border-top: 1px solid #e4e4e7; text-align: center; font-size: 12px; color: #71717a;">
                                AuthorShelf Creator Studio &bull; Need help? Reply to this email to reach AuthorShelf Support.
                            </div>
                        </div>
                    </div>
                `,
            })
        },
    },
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
    },
    account: {
        accountLinking: {
            enabled: true,
            trustedProviders: ['google'],
            allowUnverifiedEmail: true,
        },
    },
    databaseHooks: {
        user: {
            create: {
                after: async (user) => {
                    await pool.query(
                        `INSERT INTO public.authors (id, display_name, email, login_methods)
                         VALUES ($1, $2, $3, ARRAY[]::text[])
                             ON CONFLICT (email) DO NOTHING`,
                        [user.id, user.name || 'Author', user.email]
                    )
                    await pool.query(
                        `INSERT INTO public.profiles (id, role, display_name)
                         VALUES ($1, 'author', $2)
                             ON CONFLICT (id) DO NOTHING`,
                        [user.id, user.name || 'Author']
                    )
                },
            },
        },
        account: {
            create: {
                after: async (account) => {
                    const method = account.providerId === 'credential' ? 'email' : account.providerId
                    await pool.query(
                        `UPDATE public.authors
                         SET login_methods = CASE
                                                 WHEN login_methods IS NULL THEN ARRAY[$1]::text[]
                                                 WHEN NOT ($1 = ANY(login_methods)) THEN array_append(login_methods, $1)
                                                 ELSE login_methods
                             END
                         WHERE id = $2`,
                        [method, account.userId]
                    )
                },
            },
        },
    },
    plugins: [nextCookies()],
})