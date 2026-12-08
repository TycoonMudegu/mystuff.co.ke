function parseRack(entries) {
  if (!Array.isArray(entries)) throw new Error("rack.json must contain an array of bays.");

  return entries.map((entry, index) => {
    const slot = "U" + String(entries.length - index).padStart(2, "0");
    const port = String(index + 1).padStart(2, "0");
    if (entry === null) return { slot, port, state: "empty", patched: false };

    const { name, subdomain, description, state, patched, launchUrl } = entry;
    if (
      typeof name !== "string" || !name.trim() ||
      typeof subdomain !== "string" || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain) ||
      typeof description !== "string" || !["online", "offline"].includes(state) ||
      (patched !== undefined && typeof patched !== "boolean") ||
      (launchUrl !== undefined && typeof launchUrl !== "string")
    ) {
      throw new Error("Invalid project in rack bay " + slot + ".");
    }

    const url = launchUrl === undefined ? null : new URL(launchUrl);
    if (url && (url.protocol !== "https:" || url.username || url.password)) {
      throw new Error("Rack bay " + slot + " needs an HTTPS URL without credentials.");
    }

    return {
      slot, port, name, subdomain, description, state,
      host: url?.hostname ?? subdomain + ".mystuff.co.ke",
      launchUrl: url?.href,
      patched: patched ?? (state === "online"),
    };
  });
}

// GitHub Actions validates the catalog with the same parser as the homepage.
if (typeof module !== "undefined") module.exports = parseRack;
