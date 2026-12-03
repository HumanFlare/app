(function () {
  var el = document.getElementById("humanflare"); if (!el) return;
  var base = new URL(document.currentScript.src).origin, f = document.createElement("iframe");
  f.src = base + "/widget?sitekey=" + encodeURIComponent(el.dataset.sitekey || "");
  f.style.cssText = "border:0;width:100%;max-width:360px;height:90px;color-scheme:normal"; f.title = "Humanflare"; el.appendChild(f);
  addEventListener("message", function (e) {
    if (e.origin !== base || e.source !== f.contentWindow || !e.data) return;
    if (typeof e.data.humanflareHeight === "number") f.style.height = Math.min(600, e.data.humanflareHeight + 8) + "px";
    if (typeof e.data.humanflare === "string") {
      var i = el.querySelector("input[name=humanflare-token]");
      if (!i) { i = document.createElement("input"); i.type = "hidden"; i.name = "humanflare-token"; el.appendChild(i); }
      i.value = e.data.humanflare;
    }
  });
})();
