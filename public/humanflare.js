(function () {
  var el = document.getElementById("humanflare"); if (!el) return;
  var base = new URL(document.currentScript.src).origin, f = document.createElement("iframe");
  f.src = base + "/widget?sitekey=" + encodeURIComponent(el.dataset.sitekey || "") + (el.dataset.label ? "&label=" + encodeURIComponent(el.dataset.label) : "");
  f.style.cssText = "border:0;width:320px;height:90px"; f.title = "Humanflare"; el.appendChild(f);
  addEventListener("message", function (e) {
    if (e.origin !== base || !e.data || !e.data.humanflare) return;
    var i = el.querySelector("input[name=humanflare-token]") || Object.assign(document.createElement("input"), { type: "hidden", name: "humanflare-token" });
    i.value = e.data.humanflare; el.appendChild(i);
    f.style.height = "90px";
  });
})();
