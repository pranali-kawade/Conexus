type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
};

// Every frontend API call goes through here: sends/receives JSON and turns API errors into thrown Errors.
// A FormData body (file upload) is sent as-is: the browser sets the multipart Content-Type itself.
export async function makeHttpRequest<T>(url: string, { method = "GET", body }: RequestOptions = {}): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(url, {
    method,
    headers: isForm ? { Accept: "application/json" } : { "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  // An empty or non-JSON body becomes {} so we can still report the status code.
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string }).error;
    throw new Error(message ?? `Request failed with status ${res.status}`);
  }
  return data as T;
}
