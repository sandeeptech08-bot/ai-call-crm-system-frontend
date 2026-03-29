import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

import { BACKEND_URL } from "@/lib/config";

/** GET /api/dashboard — Returns aggregated stats */
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  const token = session.accessToken ?? "";
  const headers = { Authorization: `Bearer ${token}` };

  try {
    const [
      leadsRes, callsRes, projectsRes, pendingRes, completedRes,
      busyRes, noAnswerRes, failedRes, agentsRes,
    ] = await Promise.allSettled([
      fetch(`${BACKEND_URL}/api/leads?limit=1`, { headers }),
      fetch(`${BACKEND_URL}/api/call-history?limit=1`, { headers }),
      fetch(`${BACKEND_URL}/api/projects?limit=1`, { headers }),
      fetch(`${BACKEND_URL}/api/leads?limit=1&call_status=pending`, { headers }),
      fetch(`${BACKEND_URL}/api/call-history?limit=1&status=completed`, { headers }),
      fetch(`${BACKEND_URL}/api/call-history?limit=1&status=busy`, { headers }),
      fetch(`${BACKEND_URL}/api/call-history?limit=1&status=no_answer`, { headers }),
      fetch(`${BACKEND_URL}/api/call-history?limit=1&status=failed`, { headers }),
      fetch(`${BACKEND_URL}/api/agents`, { headers }),
    ]);

    async function extractTotal(result: PromiseSettledResult<Response>): Promise<number> {
      if (result.status !== "fulfilled" || !result.value.ok) return 0;
      try {
        const data = await result.value.json();
        return data?.total ?? data?.count ?? 0;
      } catch {
        return 0;
      }
    }

    async function extractAgentCount(result: PromiseSettledResult<Response>): Promise<number> {
      if (result.status !== "fulfilled" || !result.value.ok) return 0;
      try {
        const data = await result.value.json();
        return Array.isArray(data?.agents) ? data.agents.length : (data?.total ?? 0);
      } catch { return 0; }
    }

    const [
      totalLeads, totalCalls, totalProjects, pendingLeads, completedCalls,
      busyCalls, noAnswerCalls, failedCalls, totalAssistants,
    ] = await Promise.all([
      extractTotal(leadsRes),
      extractTotal(callsRes),
      extractTotal(projectsRes),
      extractTotal(pendingRes),
      extractTotal(completedRes),
      extractTotal(busyRes),
      extractTotal(noAnswerRes),
      extractTotal(failedRes),
      extractAgentCount(agentsRes),
    ]);

    return NextResponse.json({
      totalLeads, totalCalls, totalProjects, pendingLeads, completedCalls,
      busyCalls, noAnswerCalls, failedCalls, totalAssistants,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load stats" }, { status: 500 });
  }
}
