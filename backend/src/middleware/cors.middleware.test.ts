
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import type {
  Request,
  Response,
  NextFunction,
} from "express";

const originalOrigins = process.env.LUMI_CORS_ORIGINS;

process.env.LUMI_CORS_ORIGINS =
  "https://lumi.example.com,https://admin.lumi.example.com";

const { corsMiddleware } = await import(
  "./cors.middleware.js"
);

if (originalOrigins === undefined) {
  delete process.env.LUMI_CORS_ORIGINS;
} else {
  process.env.LUMI_CORS_ORIGINS = originalOrigins;
}

function createResponse() {
  const headers: Record<string, string> = {};

  const response = {
    statusCode: 200,
    locals: {} as Record<string, unknown>,

    setHeader(name: string, value: string) {
      headers[name] = value;
      return this;
    },

    status(code: number) {
      this.statusCode = code;
      return this;
    },

    json(body: unknown) {
      return body;
    },

    end() {
      return this;
    },
  };

  return { response, headers };
}

describe("CORS middleware", () => {
  it("allows requests without an origin", () => {
    let nextCalled = false;

    const req = {
      method: "GET",
      headers: {},
    };

    const { response, headers } = createResponse();

    corsMiddleware(
      req as Request,
      response as unknown as Response,
      (() => {
        nextCalled = true;
      }) as NextFunction,
    );

    assert.equal(nextCalled, true);
    assert.deepEqual(headers, {});
  });

  it("rejects origins that are not allowed", () => {
    let nextCalled = false;
    let errorBody: any;

    const req = {
      method: "GET",
      headers: {
        origin: "https://untrusted.example.com",
      },
    };

    const { response } = createResponse();

    response.json = (body: unknown) => {
      errorBody = body;
      return body;
    };

    corsMiddleware(
      req as Request,
      response as unknown as Response,
      (() => {
        nextCalled = true;
      }) as NextFunction,
    );

    assert.equal(nextCalled, false);
    assert.equal(response.statusCode, 403);
    assert.equal(errorBody.success, false);
    assert.equal(
      errorBody.error.code,
      "CORS_ORIGIN_DENIED",
    );
  });

  it("sets CORS headers for an allowed origin", () => {
    let nextCalled = false;

    const req = {
      method: "GET",
      headers: {
        origin: "https://lumi.example.com",
      },
    };

    const { response, headers } = createResponse();

    corsMiddleware(
      req as Request,
      response as unknown as Response,
      (() => {
        nextCalled = true;
      }) as NextFunction,
    );

    assert.equal(nextCalled, true);

    assert.equal(
      headers["Access-Control-Allow-Origin"],
      "https://lumi.example.com",
    );

    assert.equal(headers["Vary"], "Origin");

    assert.equal(
      headers["Access-Control-Allow-Methods"],
      "GET, POST, DELETE, OPTIONS",
    );

    assert.ok(
      headers["Access-Control-Allow-Headers"].includes(
        "x-request-id",
      ),
    );

    assert.equal(
      headers["Access-Control-Expose-Headers"],
      "X-Request-ID",
    );
  });

  it("handles OPTIONS preflight requests", () => {
    let nextCalled = false;

    const req = {
      method: "OPTIONS",
      headers: {
        origin: "https://lumi.example.com",
      },
    };

    const { response, headers } = createResponse();

    corsMiddleware(
      req as Request,
      response as unknown as Response,
      (() => {
        nextCalled = true;
      }) as NextFunction,
    );

    assert.equal(response.statusCode, 204);
    assert.equal(nextCalled, false);

    assert.equal(
      headers["Access-Control-Allow-Origin"],
      "https://lumi.example.com",
    );
  });

  it("allows another configured origin", () => {
    let nextCalled = false;

    const req = {
      method: "GET",
      headers: {
        origin: "https://admin.lumi.example.com",
      },
    };

    const { response, headers } = createResponse();

    corsMiddleware(
      req as Request,
      response as unknown as Response,
      (() => {
        nextCalled = true;
      }) as NextFunction,
    );

    assert.equal(nextCalled, true);

    assert.equal(
      headers["Access-Control-Allow-Origin"],
      "https://admin.lumi.example.com",
    );
  });
});
      
