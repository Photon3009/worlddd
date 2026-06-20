import { NextResponse } from "next/server";
import os from "node:os";

// Returns the host machine's first non-internal IPv4 address so the /duo
// page can build a QR code that phones on the same Wi-Fi can actually reach
// (localhost in the QR would be unreachable from a phone). Falls back to
// "localhost" when no LAN interface is found.
export function GET() {
  const ifaces = os.networkInterfaces();
  let ip = "localhost";
  for (const list of Object.values(ifaces)) {
    for (const i of list ?? []) {
      if (i.family === "IPv4" && !i.internal) {
        ip = i.address;
        break;
      }
    }
    if (ip !== "localhost") break;
  }
  return NextResponse.json({ ip });
}
