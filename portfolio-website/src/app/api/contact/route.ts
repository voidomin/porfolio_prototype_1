import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { getSiteHost } from "@/lib/site";
import { isContactRateLimited } from "@/lib/contactRateLimit";

const TO_EMAIL = "akashkbhat2001@gmail.com";
const FROM_EMAIL = "onboarding@resend.dev";

const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MAX_SUBJECT_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 2000;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return NextResponse.json({ error: "Unsupported Content-Type." }, { status: 415 });
    }

    const origin = req.headers.get("origin");
    if (origin && process.env.NODE_ENV === "production") {
      try {
        const originHost = new URL(origin).host;
        const allowedHost = getSiteHost();
        if (originHost !== allowedHost && !originHost.startsWith("localhost")) {
          return NextResponse.json({ error: "Forbidden origin." }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
      }
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    // Honeypot field: real users never fill this, bots often do.
    // Return 200 silently so automated submitters don't retry or adapt.
    if (typeof body?.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({ success: true });
    }

    const ip = getClientIp(req);
    if (isContactRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many messages sent. Please try again later." },
        { status: 429 }
      );
    }

    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Name, email, and message are required." },
        { status: 400 }
      );
    }

    if (
      name.length > MAX_NAME_LENGTH ||
      email.length > MAX_EMAIL_LENGTH ||
      subject.length > MAX_SUBJECT_LENGTH ||
      message.length > MAX_MESSAGE_LENGTH
    ) {
      return NextResponse.json(
        { error: "One or more fields exceed the maximum allowed length." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(email) || email.includes("..")) {
      return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message);
    const safeHost = escapeHtml(getSiteHost());

    // Instantiated inside the handler (and after validation) so a missing/invalid
    // key surfaces as the same graceful JSON error as any other send failure.
    const resend = new Resend(process.env.RESEND_API_KEY);

    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: TO_EMAIL,
      replyTo: email,
      subject: subject ? `Portfolio enquiry: ${subject}` : `Portfolio enquiry from ${name}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #fafaf9; border-radius: 12px;">
          <h2 style="color: #1c1917; margin-bottom: 4px;">New message from your portfolio</h2>
          <p style="color: #78716c; font-size: 14px; margin-top: 0;">Sent via ${safeHost}</p>
          <hr style="border: none; border-top: 1px solid #e7e5e4; margin: 20px 0;" />
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 8px 0; color: #78716c; width: 80px;">Name</td><td style="padding: 8px 0; color: #1c1917; font-weight: 600;">${safeName}</td></tr>
            <tr><td style="padding: 8px 0; color: #78716c;">Email</td><td style="padding: 8px 0; color: #1c1917;"><a href="mailto:${safeEmail}" style="color: #15803d;">${safeEmail}</a></td></tr>
            ${safeSubject ? `<tr><td style="padding: 8px 0; color: #78716c;">Subject</td><td style="padding: 8px 0; color: #1c1917;">${safeSubject}</td></tr>` : ""}
          </table>
          <hr style="border: none; border-top: 1px solid #e7e5e4; margin: 20px 0;" />
          <div style="background: #ffffff; border: 1px solid #e7e5e4; border-radius: 8px; padding: 16px; font-size: 15px; color: #1c1917; line-height: 1.6; white-space: pre-wrap;">${safeMessage}</div>
          <p style="color: #a8a29e; font-size: 12px; margin-top: 24px;">Reply directly to this email to respond to ${safeName}.</p>
        </div>
      `,
    });

    if (result?.error) {
      console.error("[/api/contact] Resend error:", result.error);
      return NextResponse.json(
        { error: "Failed to send message. Please try again later." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[/api/contact]", error);
    return NextResponse.json(
      { error: "Failed to send message. Please try again later." },
      { status: 500 }
    );
  }
}
