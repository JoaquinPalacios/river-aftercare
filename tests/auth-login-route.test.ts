import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  LOGIN_EMAIL_MAX_LENGTH,
  LOGIN_PASSWORD_MAX_LENGTH,
} from "@/lib/auth/login-input";

const verifyPasswordMock = vi.hoisted(() => vi.fn());
const createDatabaseSessionMock = vi.hoisted(() => vi.fn());
const findUniqueMock = vi.hoisted(() => vi.fn());
const findManyMock = vi.hoisted(() => vi.fn());
const dummyPasswordHash = vi.hoisted(
  () => "scrypt:dummy-salt:dummy-hash-for-tests"
);

vi.mock("@/lib/auth/password", () => ({
  verifyPassword: verifyPasswordMock,
  DUMMY_PASSWORD_HASH: dummyPasswordHash,
}));

vi.mock("@/lib/auth/session", () => ({
  createDatabaseSession: createDatabaseSessionMock,
  postLoginPath: ({
    platformRole,
    hasClinicMembership,
  }: {
    platformRole: string;
    hasClinicMembership: boolean;
  }) =>
    !hasClinicMembership && platformRole === "OPERATOR"
      ? "/operator/clinics"
      : "/dashboard",
}));

vi.mock("@/lib/prisma", () => ({
  getPrisma: () => ({
    user: {
      findUnique: findUniqueMock,
    },
    clinicMembership: {
      findMany: findManyMock,
    },
  }),
}));

vi.mock("@/lib/auth/session-cookie", () => ({
  AUTH_SESSION_COOKIE_NAME: "authjs.session-token",
  authSessionCookieOptions: {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: false,
  },
}));

import { POST } from "@/app/api/auth/login/route";

const GENERIC_INVALID_CREDENTIALS = { error: "Invalid credentials." };

const STAFF_HOST = "app.localhost:3000";
const STAFF_ORIGIN = "http://app.localhost:3000";

function loginRequest(
  body: unknown,
  options: {
    host?: string;
    origin?: string | null;
    headers?: Record<string, string>;
  } = {}
) {
  const headers = new Headers({
    "Content-Type": "application/json",
    host: options.host ?? STAFF_HOST,
  });
  if (options.origin === undefined) {
    headers.set("origin", STAFF_ORIGIN);
  } else if (options.origin !== null) {
    headers.set("origin", options.origin);
  }
  for (const [key, value] of Object.entries(options.headers ?? {})) {
    headers.set(key, value);
  }

  return new Request(`${STAFF_ORIGIN}/api/auth/login`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function staffUser(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    id: "user_1",
    name: "Demo Admin",
    email: "admin@care-guide.test",
    passwordHash: "stored-hash",
    platformRole: "NONE",
    ...overrides,
  };
}

async function expectGeneric401(response: Response) {
  expect(response.status).toBe(401);
  await expect(response.json()).resolves.toEqual(GENERIC_INVALID_CREDENTIALS);
  expect(createDatabaseSessionMock).not.toHaveBeenCalled();
  expect(findManyMock).not.toHaveBeenCalled();
}

describe("POST /api/auth/login", () => {
  const previousRoot = process.env.CARE_GUIDE_ROOT_DOMAIN;
  const previousVercelEnv = process.env.VERCEL_ENV;

  beforeEach(() => {
    verifyPasswordMock.mockReset();
    createDatabaseSessionMock.mockReset();
    findUniqueMock.mockReset();
    findManyMock.mockReset();
    process.env.CARE_GUIDE_ROOT_DOMAIN = "localhost";
    delete process.env.VERCEL_ENV;
  });

  afterEach(() => {
    if (previousRoot === undefined) {
      delete process.env.CARE_GUIDE_ROOT_DOMAIN;
    } else {
      process.env.CARE_GUIDE_ROOT_DOMAIN = previousRoot;
    }
    if (previousVercelEnv === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = previousVercelEnv;
    }
  });

  it("returns 401 for invalid credentials", async () => {
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "wrong-password",
      })
    );

    await expectGeneric401(response);
    expect(verifyPasswordMock).toHaveBeenCalledTimes(1);
    expect(verifyPasswordMock).toHaveBeenCalledWith(
      "wrong-password",
      "stored-hash"
    );
  });

  it("creates a session cookie for a valid single-clinic staff user", async () => {
    const expires = new Date("2026-05-01T12:00:00.000Z");

    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(true);
    findManyMock.mockResolvedValue([{ clinicId: "clinic_1" }]);
    createDatabaseSessionMock.mockResolvedValue({
      sessionToken: "session-token-123",
      expires,
    });

    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "CareGuideDemo123!",
      })
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      redirectTo: "/dashboard",
      user: {
        id: "user_1",
        name: "Demo Admin",
        email: "admin@care-guide.test",
      },
    });
    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("authjs.session-token=session-token-123");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Path=/");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");
    expect(setCookie.toLowerCase()).not.toContain("secure");
    expect(createDatabaseSessionMock).toHaveBeenCalledWith("user_1");
  });

  it("rejects a cross-origin login before checking the password", async () => {
    const response = await POST(
      loginRequest(
        {
          email: "admin@care-guide.test",
          password: "CareGuideDemo123!",
        },
        { origin: "https://evil.example" }
      )
    );

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
    expect(findUniqueMock).not.toHaveBeenCalled();
    expect(verifyPasswordMock).not.toHaveBeenCalled();
    expect(createDatabaseSessionMock).not.toHaveBeenCalled();
  });

  it("rejects an opaque null origin", async () => {
    const response = await POST(
      loginRequest(
        { email: "admin@care-guide.test", password: "secret" },
        { origin: "null" }
      )
    );

    expect(response.status).toBe(404);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it("does not treat a forwarded host as the staff application", async () => {
    const response = await POST(
      loginRequest(
        { email: "admin@care-guide.test", password: "secret" },
        {
          host: "evil.example",
          origin: STAFF_ORIGIN,
          headers: { "x-forwarded-host": STAFF_HOST },
        }
      )
    );

    expect(response.status).toBe(404);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it("keeps a same-origin login when a forwarded host disagrees", async () => {
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest(
        {
          email: "admin@care-guide.test",
          password: "wrong-password",
        },
        { headers: { "x-forwarded-host": "evil.example" } }
      )
    );

    await expectGeneric401(response);
  });

  it("allows a staff-host login that omits Origin", async () => {
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest(
        {
          email: "admin@care-guide.test",
          password: "wrong-password",
        },
        { origin: null }
      )
    );

    await expectGeneric401(response);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects users with multiple clinic memberships", async () => {
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(true);
    findManyMock.mockResolvedValue([
      { clinicId: "clinic_1" },
      { clinicId: "clinic_2" },
    ]);

    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "CareGuideDemo123!",
      })
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error:
        "Your account has multiple clinic memberships and cannot sign in to this MVP yet.",
    });
    expect(createDatabaseSessionMock).not.toHaveBeenCalled();
  });

  it("allows a platform operator with no clinic membership to sign in", async () => {
    const expires = new Date("2026-05-01T12:00:00.000Z");

    findUniqueMock.mockResolvedValue(
      staffUser({
        id: "user_operator",
        name: "Demo Operator",
        email: "operator@local.aftercare.test",
        platformRole: "OPERATOR",
      })
    );
    verifyPasswordMock.mockReturnValue(true);
    findManyMock.mockResolvedValue([]);
    createDatabaseSessionMock.mockResolvedValue({
      sessionToken: "operator-session",
      expires,
    });

    const response = await POST(
      loginRequest({
        email: "operator@local.aftercare.test",
        password: "LocalOnly123!",
      })
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      redirectTo: "/operator/clinics",
      user: {
        id: "user_operator",
        name: "Demo Operator",
        email: "operator@local.aftercare.test",
      },
    });
    expect(createDatabaseSessionMock).toHaveBeenCalledWith("user_operator");
  });

  it("rejects a clinic user with no membership", async () => {
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(true);
    findManyMock.mockResolvedValue([]);

    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "CareGuideDemo123!",
      })
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "Your account does not have staff access yet.",
    });
    expect(createDatabaseSessionMock).not.toHaveBeenCalled();
  });

  it("queries only active memberships for login authorization", async () => {
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(true);
    findManyMock.mockResolvedValue([]);

    await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "CareGuideDemo123!",
      })
    );

    expect(findManyMock).toHaveBeenCalledWith({
      where: { userId: "user_1", active: true },
      select: { clinicId: true },
      orderBy: { createdAt: "asc" },
    });
  });

  it("allows a user with one active membership after another clinic is inactive", async () => {
    const expires = new Date("2026-05-01T12:00:00.000Z");
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(true);
    findManyMock.mockResolvedValue([{ clinicId: "clinic_2" }]);
    createDatabaseSessionMock.mockResolvedValue({
      sessionToken: "session-token-active",
      expires,
    });

    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "CareGuideDemo123!",
      })
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      redirectTo: "/dashboard",
    });
  });

  it("normalizes email with trim and lowercase before lookup", async () => {
    findUniqueMock.mockResolvedValue(null);
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest({
        email: "  Admin@Care-Guide.TEST  ",
        password: "x",
      })
    );

    await expectGeneric401(response);
    expect(findUniqueMock).toHaveBeenCalledWith({
      where: { email: "admin@care-guide.test" },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        platformRole: true,
      },
    });
  });

  it("accepts a one-character password for a verification attempt", async () => {
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "a",
      })
    );

    await expectGeneric401(response);
    expect(verifyPasswordMock).toHaveBeenCalledTimes(1);
    expect(verifyPasswordMock).toHaveBeenCalledWith("a", "stored-hash");
  });

  it("verifies a 256-character password against the stored hash", async () => {
    const password = "p".repeat(LOGIN_PASSWORD_MAX_LENGTH);
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password,
      })
    );

    await expectGeneric401(response);
    expect(verifyPasswordMock).toHaveBeenCalledTimes(1);
    expect(verifyPasswordMock).toHaveBeenCalledWith(password, "stored-hash");
  });

  it("rejects a 257-character password before lookup or verification", async () => {
    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "p".repeat(LOGIN_PASSWORD_MAX_LENGTH + 1),
      })
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Password is too long.",
    });
    expect(findUniqueMock).not.toHaveBeenCalled();
    expect(verifyPasswordMock).not.toHaveBeenCalled();
  });

  it("rejects a very large password before lookup or verification", async () => {
    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "p".repeat(100_000),
      })
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Password is too long.",
    });
    expect(findUniqueMock).not.toHaveBeenCalled();
    expect(verifyPasswordMock).not.toHaveBeenCalled();
  });

  it("looks up a 254-character email", async () => {
    const local = "a".repeat(LOGIN_EMAIL_MAX_LENGTH - "@example.com".length);
    const email = `${local}@example.com`;
    findUniqueMock.mockResolvedValue(null);
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest({
        email,
        password: "password",
      })
    );

    await expectGeneric401(response);
    expect(email).toHaveLength(LOGIN_EMAIL_MAX_LENGTH);
    expect(findUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email },
      })
    );
    expect(verifyPasswordMock).toHaveBeenCalledTimes(1);
  });

  it("rejects an email longer than 254 characters before lookup", async () => {
    const local = "a".repeat(
      LOGIN_EMAIL_MAX_LENGTH + 1 - "@example.com".length
    );
    const email = `${local}@example.com`;

    const response = await POST(
      loginRequest({
        email,
        password: "password",
      })
    );

    expect(email.length).toBeGreaterThan(LOGIN_EMAIL_MAX_LENGTH);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Email address is too long.",
    });
    expect(findUniqueMock).not.toHaveBeenCalled();
    expect(verifyPasswordMock).not.toHaveBeenCalled();
  });

  it("uses one dummy verification for an unknown user", async () => {
    findUniqueMock.mockResolvedValue(null);
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest({
        email: "missing@care-guide.test",
        password: "any-password",
      })
    );

    await expectGeneric401(response);
    expect(verifyPasswordMock).toHaveBeenCalledTimes(1);
    expect(verifyPasswordMock).toHaveBeenCalledWith(
      "any-password",
      dummyPasswordHash
    );
  });

  it("uses one dummy verification when passwordHash is null", async () => {
    findUniqueMock.mockResolvedValue(staffUser({ passwordHash: null }));
    verifyPasswordMock.mockReturnValue(false);

    const response = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "any-password",
      })
    );

    await expectGeneric401(response);
    expect(verifyPasswordMock).toHaveBeenCalledTimes(1);
    expect(verifyPasswordMock).toHaveBeenCalledWith(
      "any-password",
      dummyPasswordHash
    );
  });

  it("does not grant access when dummy verification happens to match", async () => {
    findUniqueMock.mockResolvedValue(null);
    verifyPasswordMock.mockReturnValue(true);

    const response = await POST(
      loginRequest({
        email: "missing@care-guide.test",
        password: "any-password",
      })
    );

    await expectGeneric401(response);
  });

  it("returns the same generic 401 for unknown, null-hash, and wrong-password attempts", async () => {
    findUniqueMock.mockResolvedValueOnce(null);
    verifyPasswordMock.mockReturnValueOnce(false);
    const unknownUser = await POST(
      loginRequest({
        email: "missing@care-guide.test",
        password: "password",
      })
    );

    findUniqueMock.mockResolvedValueOnce(staffUser({ passwordHash: null }));
    verifyPasswordMock.mockReturnValueOnce(false);
    const nullHash = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "password",
      })
    );

    findUniqueMock.mockResolvedValueOnce(staffUser());
    verifyPasswordMock.mockReturnValueOnce(false);
    const wrongPassword = await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "password",
      })
    );

    const bodies = await Promise.all([
      unknownUser.json(),
      nullHash.json(),
      wrongPassword.json(),
    ]);

    expect(unknownUser.status).toBe(401);
    expect(nullHash.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(bodies[0]).toEqual(GENERIC_INVALID_CREDENTIALS);
    expect(bodies[1]).toEqual(bodies[0]);
    expect(bodies[2]).toEqual(bodies[0]);
    expect(JSON.stringify(bodies[0])).not.toMatch(
      /does not exist|password not set|dummy|hash/i
    );
  });

  it("does not create a session when credentials are invalid", async () => {
    findUniqueMock.mockResolvedValue(staffUser());
    verifyPasswordMock.mockReturnValue(false);

    await POST(
      loginRequest({
        email: "admin@care-guide.test",
        password: "wrong-password",
      })
    );

    expect(createDatabaseSessionMock).not.toHaveBeenCalled();
  });
});
