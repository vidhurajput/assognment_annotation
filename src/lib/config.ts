// Single source of truth for where the mock lives. Overridable for tests/deploys,
// but defaults to the appendix's localhost:4000 so `npm run dev` just works.
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";

export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4000/ws";

// Server page size we request. The mock caps at 100.
export const SERVER_PAGE_SIZE = 20;
