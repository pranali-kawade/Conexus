type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
};

// Every frontend API call goes through here: sends/receives JSON and turns API errors into thrown Errors.
export async function makeHttpRequest<T>(url: string, { method = "GET", body }: RequestOptions = {}): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // An empty or non-JSON body becomes {} so we can still report the status code.
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string }).error;
    throw new Error(message ?? `Request failed with status ${res.status}`);
  }
  return data as T;
}
