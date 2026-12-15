/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { POST } from "./route";
import { resetContactRateLimitForTests } from "@/lib/contactRateLimit";

const mockSend = jest.fn();

jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: {
      send: mockSend,
    },
  })),
}));

function makeRequest(body: Record<string, unknown>, ip = "203.0.113.1") {
  return new NextRequest("http://localhost:3000/api/contact", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mockSend.mockReset();
  mockSend.mockResolvedValue({ data: { id: "email-123" }, error: null });
  resetContactRateLimitForTests();
});

describe("POST /api/contact", () => {
  test("returns 400 when required fields are missing", async () => {
    const res = await POST(makeRequest({ name: "Akash", email: "a@example.com" }));
    expect(res.status).toBe(400);
    expect(mockSend).not.toHaveBeenCalled();
  });

  test("returns 400 on invalid email", async () => {
    const res = await POST(makeRequest({ name: "Akash", email: "not-an-email", message: "Hello" }));
    expect(res.status).toBe(400);
    expect(mockSend).not.toHaveBeenCalled();
  });

  test("returns 400 when fields exceed maximum length", async () => {
    const res = await POST(
      makeRequest({
        name: "Akash",
        email: "a@example.com",
        message: "x".repeat(2001),
      })
    );
    expect(res.status).toBe(400);
    expect(mockSend).not.toHaveBeenCalled();
  });

  test("silently accepts honeypot submissions without calling Resend", async () => {
    const res = await POST(
      makeRequest({
        name: "Bot",
        email: "bot@example.com",
        message: "Buy now",
        website: "https://spam.example",
      })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(mockSend).not.toHaveBeenCalled();
  });

  test("escapes HTML in name, subject, and message before sending", async () => {
    const res = await POST(
      makeRequest({
        name: '<script>alert("xss")</script>',
        email: "user@example.com",
        subject: "<b>Hi</b>",
        message: 'Line 1 & <img src=x onerror="alert(1)">',
      })
    );
    expect(res.status).toBe(200);
    expect(mockSend).toHaveBeenCalledTimes(1);
    const { html } = mockSend.mock.calls[0][0];
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img ");
    expect(html).toContain("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
    expect(html).toContain("&lt;b&gt;Hi&lt;/b&gt;");
    expect(html).toContain("&amp; &lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  test("returns 500 when Resend returns an error object", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockSend.mockResolvedValue({ data: null, error: { message: "Invalid API key" } });

    const res = await POST(
      makeRequest({ name: "Akash", email: "a@example.com", message: "Hello!" })
    );
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: "Failed to send message. Please try again later.",
    });
    errorSpy.mockRestore();
  });

  test("rate-limits repeated requests from the same IP", async () => {
    const payload = { name: "Akash", email: "a@example.com", message: "Hello!" };
    for (let i = 0; i < 5; i++) {
      const res = await POST(makeRequest(payload, "198.51.100.42"));
      expect(res.status).toBe(200);
    }

    const blocked = await POST(makeRequest(payload, "198.51.100.42"));
    expect(blocked.status).toBe(429);
    expect(mockSend).toHaveBeenCalledTimes(5);
  });
});
