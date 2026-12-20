(() => {
  const C = window.CONFIG, $ = id => document.getElementById(id);
  const screens = ["setup","ride","countdown","receiver"];
  const show = n => screens.forEach(s => $(s).classList.toggle("hidden", s !== n));
  const store = {
    get: () => { try { return JSON.parse(localStorage.getItem("trusted")); } catch { return null; } },
    set: v => { try { localStorage.setItem("trusted", JSON.stringify(v)); } catch {} },
    clear: () => { try { localStorage.removeItem("trusted"); } catch {} }
  };
  let trusted = store.get(), riding = false, timer = null, memTrusted = trusted;

  function init() {
    trusted = store.get() || memTrusted;
    if (!trusted) return show("setup");
    $("rName").textContent = C.riderName;
    $("rBike").textContent = C.vehicleNumber;
    $("rTrusted").textContent = trusted.name;
    show("ride");
  }

  $("saveSetup").onclick = () => {
    const name = $("tName").value.trim(), phone = $("tPhone").value.replace(/\D/g, "");
    if (!name || phone.length < 10) return alert("Name and valid phone number kudunga (country code oda).");
    memTrusted = { name, phone }; store.set(memTrusted); init();
  };
  $("resetBtn").onclick = () => { store.clear(); memTrusted = null; show("setup"); };

  $("startBtn").onclick = () => { riding = true; $("status").textContent = "Riding 🏍️"; $("startBtn").disabled = true; $("endBtn").disabled = false; $("crashBtn").disabled = false; };
  $("endBtn").onclick = () => { riding = false; $("status").textContent = "Idle"; $("startBtn").disabled = false; $("endBtn").disabled = true; $("crashBtn").disabled = true; };

  $("crashBtn").onclick = () => {
    let n = C.countdownSeconds; $("count").textContent = n; show("countdown");
    timer = setInterval(() => { n--; $("count").textContent = n; if (n <= 0) { clearInterval(timer); sendAlert(); } }, 1000);
  };
  $("safeBtn").onclick = () => { clearInterval(timer); $("status").textContent = "Safe ✅"; show("ride"); };
  $("doneBtn").onclick = () => { $("status").textContent = "Alert sent"; init(); };

  function getLocation() {
    return new Promise(res => {
      const fb = () => res({ ...C.fallbackLocation, gps: false });
      if (!navigator.geolocation) return fb();
      navigator.geolocation.getCurrentPosition(
        p => res({ lat: p.coords.latitude, lon: p.coords.longitude, gps: true }),
        fb, { enableHighAccuracy: true, timeout: 8000 });
    });
  }

  async function nearestHospital(lat, lon) {
    const q = `[out:json][timeout:10];(node["amenity"="hospital"](around:5000,${lat},${lon});way["amenity"="hospital"](around:5000,${lat},${lon}););out center 20;`;
    try {
      const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q) });
      const d = await r.json();
      const list = d.elements.map(e => {
        const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
        return { name: e.tags?.name || "Hospital", phone: e.tags?.phone || e.tags?.["contact:phone"] || "", la, lo, dist: dist(lat, lon, la, lo) };
      }).filter(h => h.la).sort((a, b) => a.dist - b.dist);
      return list[0] || null;
    } catch { return null; }
  }
  const dist = (a, b, c, d) => { const R = 6371, t = x => x * Math.PI / 180, dl = t(c - a), dn = t(d - b);
    const h = Math.sin(dl / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

  async function sendAlert() {
    $("status").textContent = "Sending alert…";
    const loc = await getLocation();
    const h = await nearestHospital(loc.lat, loc.lon);
    const maps = `https://maps.google.com/?q=${loc.lat},${loc.lon}`;
    const msg =
`🚨 EMERGENCY: Possible crash detected!
Rider: ${C.riderName}
Vehicle: ${C.vehicleNumber}
Location: ${maps}
Nearest hospital: ${h ? `${h.name} (${h.dist.toFixed(1)} km)${h.phone ? " Ph: " + h.phone : ""}\nhttps://maps.google.com/?q=${h.la},${h.lo}` : "not found"}
Rider did not respond within ${C.countdownSeconds}s.`;
    const wa = `https://wa.me/${trusted.phone}?text=${encodeURIComponent(msg)}`;

    $("msg").textContent = msg;
    $("locNote").textContent = loc.gps ? "📍 Live GPS location" : "⚠️ GPS blocked here — showing fallback location (deployed Netlify HTTPS site-la real GPS work aagum).";
    $("map").src = `https://maps.google.com/maps?q=${loc.lat},${loc.lon}&z=15&output=embed`;
    $("waLink").href = wa; $("mapLink").href = maps;
    show("receiver");

    if (C.callMeBotApiKey) {
      fetch(`https://api.callmebot.com/whatsapp.php?phone=${trusted.phone}&text=${encodeURIComponent(msg)}&apikey=${C.callMeBotApiKey}`, { mode: "no-cors" }).catch(() => {});
    } else {
      window.open(wa, "_blank");
    }
  }
  init();
})();
