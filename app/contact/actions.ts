'use server'

import { Resend } from 'resend';

const emailUnavailable = 'Email service is not configured. Please contact us directly at ototoWI@outlook.com';

/** Escape user input before interpolating into the email HTML. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function submitContactForm(formData: FormData) {
  const { CONTACT_EMAIL, RESEND_API_KEY, RESEND_FROM_EMAIL } = process.env;

  const name = (formData.get('name') as string)?.trim().slice(0, 200);
  const email = (formData.get('email') as string)?.trim().slice(0, 320);
  const phone = (formData.get('phone') as string)?.trim().slice(0, 50);
  const message = (formData.get('message') as string)?.trim().slice(0, 5000);

  if (!name || !email || !message) {
    return { success: false, error: 'Please fill in all required fields.' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  if (!CONTACT_EMAIL || !RESEND_API_KEY || !RESEND_FROM_EMAIL) {
    const missing = Object.entries({ CONTACT_EMAIL, RESEND_API_KEY, RESEND_FROM_EMAIL })
      .filter(([, value]) => !value)
      .map(([name]) => name);
    console.error('Contact form is missing server environment variables:', missing.join(', '));
    return { success: false, error: emailUnavailable };
  }

  try {
    const resend = new Resend(RESEND_API_KEY);

    const { error } = await resend.emails.send({
      from: RESEND_FROM_EMAIL,
      to: CONTACT_EMAIL,
      replyTo: email,
      subject: `New Contact Form Submission from ${name.replace(/[\r\n]/g, ' ')} - Ototo Website`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; border-bottom: 2px solid #000; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>
          <div style="margin-top: 20px;">
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
            <p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p>
          </div>
          <div style="margin-top: 20px;">
            <p><strong>Message:</strong></p>
            <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; white-space: pre-wrap;">
              ${escapeHtml(message).replace(/\n/g, '<br>')}
            </div>
          </div>
        </div>
      `,
      text: `
New Contact Form Submission

Name: ${name}
Email: ${email}
Phone: ${phone || 'Not provided'}

Message:
${message}
      `.trim(),
    });

    if (error) {
      console.error('Resend rejected the contact email:', error.name);
      return { success: false, error: 'Something went wrong. Please try again later.' };
    }

    return { success: true, message: 'Thank you for your message! We\'ll get back to you soon.' };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: 'Something went wrong. Please try again later.' };
  }
}

