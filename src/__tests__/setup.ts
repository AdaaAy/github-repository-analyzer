import "@testing-library/jest-dom";
import { server } from "./mocks/server";
import { beforeAll, afterAll, afterEach } from "vitest";

// Start MSW server before all tests
beforeAll(() => server.listen({ onUnhandledRequest: "warn" }));

// Reset handlers after each test so overrides don't bleed between tests
afterEach(() => server.resetHandlers());

// Close server after all tests
afterAll(() => server.close());
