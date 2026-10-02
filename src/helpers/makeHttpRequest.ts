type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
};

// Messages users see when a request fails for a technical reason (details go to the browser console).
export const NETWORK_ERROR = "Can't reach Conexus right now. Check your connection and try again.";
export const GENERIC_ERROR = "Something went wrong. Please try again.";

// Every frontend API call goes through here: sends/receives JSON and turns API errors into thrown Errors
// whose message is safe to show (the API only sends friendly messages).
// A FormData body (file upload) is sent as-is: the browser sets the multipart Content-Type itself.
export async function makeHttpRequest<T>(url: string, { method = "GET", body }: RequestOptions = {}): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: isForm ? { Accept: "application/json" } : { "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch (error) {
    console.error(`[http] ${method} ${url} failed:`, error);
    throw new Error(NETWORK_ERROR);
  }

  // An empty or non-JSON body becomes {}.
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`[http] ${method} ${url} → ${res.status}`, data);
    throw new Error((data as { error?: string }).error ?? GENERIC_ERROR);
  }
  return data as T;
}
