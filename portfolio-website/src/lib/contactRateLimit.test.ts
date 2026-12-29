import { isContactRateLimited, resetContactRateLimitForTests } from "./contactRateLimit";

describe("contactRateLimit", () => {
  beforeEach(() => {
    resetContactRateLimitForTests();
  });

  it("allows up to 5 requests per window and blocks the 6th", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 5; i++) {
      expect(isContactRateLimited("203.0.113.10", t0 + i * 1000)).toBe(false);
    }
    expect(isContactRateLimited("203.0.113.10", t0 + 5000)).toBe(true);
  });

  it("isolates rate limits across distinct IP addresses", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 5; i++) {
      expect(isContactRateLimited("198.51.100.1", t0)).toBe(false);
    }
    expect(isContactRateLimited("198.51.100.1", t0)).toBe(true);
    expect(isContactRateLimited("198.51.100.2", t0)).toBe(false);
  });

  it("resets once the 15-minute sliding window expires", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 5; i++) {
      expect(isContactRateLimited("192.0.2.5", t0)).toBe(false);
    }
    expect(isContactRateLimited("192.0.2.5", t0 + 14 * 60 * 1000)).toBe(true);
    // 15 minutes + 1ms later, prior hits age out
    expect(isContactRateLimited("192.0.2.5", t0 + 15 * 60 * 1000 + 1)).toBe(false);
  });

  it("clears tracked state when resetContactRateLimitForTests is called", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 5; i++) {
      isContactRateLimited("192.0.2.99", t0);
    }
    expect(isContactRateLimited("192.0.2.99", t0)).toBe(true);

    resetContactRateLimitForTests();
    expect(isContactRateLimited("192.0.2.99", t0)).toBe(false);
  });
});
