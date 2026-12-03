import nodemailer from 'nodemailer'

const DEFAULT_SUPPORT_ALIAS = 'byteandsecurity.support+authorshelf-author@gmail.com'

export async function sendMail({
                                   to,
                                   subject,
                                   html,
                               }: {
    to: string
    subject: string
    html: string
}) {
    const user = process.env.SMTP_USER
    const pass = process.env.SMTP_PASS
    const from =
        process.env.SMTP_FROM || `AuthorShelf Support <${DEFAULT_SUPPORT_ALIAS}>`

    if (!user || !pass) {
        console.log(`[AuthorShelf Dev Mailer -> ${to}] Subject: ${subject}`)
        return { sent: false, devFallback: true }
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass },
    })

    await transporter.sendMail({
        from,
        replyTo: DEFAULT_SUPPORT_ALIAS,
        to,
        subject,
        html,
    })

    return { sent: true, devFallback: false }
}