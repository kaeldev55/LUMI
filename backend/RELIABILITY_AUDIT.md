
# LUMI Backend Reliability Audit

Version: 0.1.0
Stage: 14C.6.19
Status: Initial source review

## 1. Scope

This review examines provider failure handling, lifecycle behavior, session concurrency, memory bounds, and restart behavior.

This is a source review, not a load test or production certification.

## 2. AI Provider Reliability

- [x] Provider requests use a configurable timeout.
- [x] Network failures are classified separately from timeouts.
- [x] Non-success HTTP status codes are classified.
- [x] Invalid JSON and malformed responses are rejected.
- [x] Empty and oversized extracted response content is rejected.
- [!] Response body is parsed using response.json() before a transport-level body-size limit is enforced.
- [!] Provider HTTP error bodies are not consumed for diagnostics.
- [ ] Add bounded provider response-body reading.
- [ ] Add timeout, network, HTTP, invalid JSON, and oversized response tests.
- [ ] Confirm provider timeout is lower than the hosting request execution limit.

## 3. Session Concurrency and Capacity

- [x] Sessions have a two-hour TTL.
- [x] Session storage has a maximum of 1,000 entries.
- [x] Expired sessions are cleaned up during operations.
- [x] Oldest eligible sessions can be evicted.
- [x] Sessions with queued work are protected from eviction.
- [x] Per-session work is serialized through runExclusive.
- [x] Message history is capped at 20 messages.
- [!] Per-session queues have no explicit maximum waiter count.
- [!] Long-running queued work can delay session cleanup.
- [ ] Add a bounded queue or concurrent-request rejection policy.
- [ ] Test simultaneous chat requests.
- [ ] Test deletion during queued work.
- [ ] Test queue cleanup after errors.
- [ ] Test session capacity exhaustion.
- [ ] Confirm all chat mutations use runExclusive consistently.

## 4. World Context Memory

- [x] Context payloads are limited to 8 KB.
- [x] Context entries have a 60-second TTL.
- [x] Context values are cloned on storage and retrieval.
- [x] Session deletion removes associated context.
- [!] Expired context cleanup runs during operations, not through a periodic timer.
- [ ] Add a maximum context-entry count.
- [ ] Test expiry, size rejection, cloning, and deletion.
- [ ] Bound nearby entity array length and individual string lengths.

## 5. Startup and Shutdown

- [x] Startup configuration validation runs before server startup.
- [x] Startup failure prevents server startup.
- [x] SIGTERM and SIGINT trigger graceful shutdown.
- [x] New API requests are rejected during shutdown.
- [x] Shutdown has a 35-second hard timeout.
- [x] HTTP request, header, keep-alive, and socket request limits are configured.
- [!] Health routes are mounted before the shutdown guard. Confirm this is intentional.
- [!] Shutdown timeout can force-close active connections.
- [ ] Test startup failure.
- [ ] Test repeated shutdown signals.
- [ ] Test shutdown timeout behavior.
- [ ] Test requests during shutdown.
- [ ] Confirm hosting termination grace period exceeds 35 seconds.

## 6. Restart and Persistence

- [x] Sessions use in-memory storage.
- [x] World context uses in-memory storage.
- [x] Quota counters use in-memory storage.
- [x] Rate-limit counters use in-memory storage.
- [!] Restart loses active sessions and context.
- [!] Restart resets quota and rate-limit counters.
- [!] Multiple backend instances do not share these records.
- [ ] Document restart behavior.
- [ ] Introduce shared persistent storage before multi-instance deployment.
- [ ] Define expiry and deletion semantics before persistence.

## 7. HTTP Server Boundaries

- [x] Request timeout: 30 seconds.
- [x] Headers timeout: 15 seconds.
- [x] Keep-alive timeout: 5 seconds.
- [x] Maximum requests per socket: 100.
- [ ] Verify hosting proxy timeouts.
- [ ] Verify production HTTPS.
- [ ] Define dependency shutdown behavior if databases or queues are added.

## 8. Reliability Release Decision

Current decision: **Suitable for continued controlled development; not approved as a production reliability guarantee.**

Main follow-up items:

1. Bound provider response body size.
2. Bound per-session queued work.
3. Add context-entry capacity limits.
4. Complete lifecycle and concurrency tests.
5. Document in-memory data loss on restart.
6. Verify hosting timeout and shutdown configuration.

## 9. Next Stage

Proceed to 14C.6.20 final backend verification.

Do not claim load-tested, restart-safe, durable, or production-ready behavior without runtime evidence.
