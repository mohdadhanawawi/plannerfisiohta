/* localStorage dengan try/catch (mod privasi / storan penuh tak akan rosakkan app) */
const store = {
  prefix: "hta-planner-",
  get(k) { try { return JSON.parse(localStorage.getItem(this.prefix + k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(this.prefix + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(this.prefix + k); } catch (e) {} },
  clearAll() {
    try { Object.keys(localStorage).filter(k => k.startsWith(this.prefix)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  }
};
