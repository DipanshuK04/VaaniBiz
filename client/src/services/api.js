async function request(path, body) {
  const res = await fetch(`/api${path}`, body && {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) throw new Error(json?.message || "Server is not reachable");
  return json.data;
}

export const getDashboard = () => request("/dashboard");
export const getCustomers = () => request("/customers");
export const addEntry = (entry) => request("/entries", entry);
export const reverseEntry = (id, body) => request(`/entries/${id}/reverse`, body);
export const addCustomer = (customer) => request("/customers", customer);
export const setLimit = (id, body) => request(`/customers/${id}/limit`, body);
