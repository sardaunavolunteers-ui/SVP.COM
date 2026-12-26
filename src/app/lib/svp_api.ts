const API_URL = process.env.SVP_APPS_SCRIPT_URL!;
const API_SECRET = process.env.SVP_API_SECRET!;

export async function callSVP(action: string, payload: Record<string, unknown> = {}) {
  if (!API_URL || !API_SECRET) {
    throw new Error("SVP API connection settings are missing.");
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      secret: API_SECRET,
      action,
      payload,
    }),
    cache: "no-store",
    redirect: "follow",
  });

  if (!response.ok) {
    throw new Error(`SVP backend request failed (${response.status}).`);
  }

  const result = await response.json();

  if (!result.ok) {
    throw new Error(result.error || "SVP backend request failed.");
  }

  return result.data;
}