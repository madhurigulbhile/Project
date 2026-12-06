const UserData = (function () {
  const API_BASE = "";
  return {
    async get(key) {
      try {
        const r = await fetch((window.API_BASE || "") + "/api/data/" + key, { credentials: "include" });
        if (r.status === 401) return { loggedIn: false, value: null };
        const d = await r.json();
        return { loggedIn: true, value: d.value };
      } catch (e) {
        return { loggedIn: true, value: null, error: true };
      }
    },
    async set(key, value) {
      try {
        await fetch((window.API_BASE || "") + "/api/data/" + key, {
          method: "PUT", credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ value })
        });
      } catch (e) { console.error("Save failed", e); }
    },
    async remove(key) {
      try { await fetch((window.API_BASE || "") + "/api/data/" + key, { method: "DELETE", credentials: "include" }); } catch (e) {}
    }
  };
})();