(function () {
  document.documentElement.classList.add("js");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Decode the ring: the points and their wording are read from the list in the page.
  // Turning a point over adds its reading to a list, so the ring's message builds up.
  var root = document.getElementById("decode"), frame = root.querySelector(".frame"), shot = root.querySelector(".shot"),
    read = root.querySelector(".read"), whole = document.getElementById("whole"), turn = document.getElementById("turn"),
    gather = root.querySelector(".gather"), cur = -1, flipped = false, names = [], pins = [], done = [],
    points = [].slice.call(root.querySelectorAll(".points li"));
  root.querySelector(".panel").hidden = false;
  root.querySelector(".move").hidden = false;
  function draw() {
    var p = points[cur];
    if (p) { shot.src = "assets/images/" + p.dataset.f + ".jpg"; shot.alt = p.dataset.a; }
    shot.setAttribute("aria-hidden", p ? "false" : "true");
    frame.classList.toggle("zoomed", !!p);
    names.forEach(function (b, i) { b.setAttribute("aria-pressed", i === cur); b.classList.toggle("done", !!done[i]); pins[i].classList.toggle("done", !!done[i]); });
    read.classList.toggle("con", !!p && flipped);
    read.querySelector("h3").textContent = p ? p.dataset.n + (flipped ? " (connotation)" : " (denotation)") : "Choose a Point on the Ring";
    read.querySelector(".line").innerHTML = p ? p.querySelector(flipped ? ".c" : ".d").innerHTML : "";
    turn.hidden = !p;
    turn.textContent = flipped ? "Back to what it says" : "See what it suggests";
    var n = done.filter(Boolean).length;
    gather.hidden = !n;
    gather.querySelector("h3").textContent = n < points.length ? "Decoded: " + n + " of " + points.length : "What the Ring Suggests";
  }
  function go(i) { cur = (i + points.length) % points.length; flipped = false; draw(); }
  points.forEach(function (p, i) {
    var b = document.createElement("button"), n = document.createElement("button");
    b.type = n.type = "button";
    b.className = "pin";
    b.setAttribute("aria-label", p.dataset.n + " on the ring");
    b.style.left = p.dataset.x + "%";
    b.style.top = p.dataset.y + "%";
    b.addEventListener("click", function () { go(i); names[i].focus({ preventScroll: true }); });
    root.querySelector(".pins").appendChild(b);
    pins.push(b);
    n.textContent = p.dataset.n;
    n.addEventListener("click", function () { go(i); });
    names.push(n);
    root.querySelector(".names").appendChild(n);
  });
  turn.addEventListener("click", function () {
    flipped = !flipped;
    if (flipped && !done[cur]) {
      done[cur] = true;
      var li = document.createElement("li");
      li.innerHTML = points[cur].querySelector(".c").innerHTML;
      gather.querySelector("ul").appendChild(li);
    }
    draw();
  });
  root.querySelectorAll("[data-d]").forEach(function (b) { b.addEventListener("click", function () { go(cur + +b.dataset.d); }); });
  whole.addEventListener("click", function () { cur = -1; draw(); names[0].focus({ preventScroll: true }); });
  // Swipe between close-ups.
  var sx = null;
  frame.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  frame.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - sx; if (cur >= 0 && Math.abs(d) > 45) go(cur + (d < 0 ? 1 : -1)); });
  draw();

  // Two photos share one frame. The divider sits where the pointer or slider is.
  document.querySelectorAll(".scrub .view").forEach(function (v) {
    var el = v.parentNode, r = v.querySelector("input"), tk = el.querySelectorAll(".ticks button"), label = v.querySelector(".yr.l"), down = false, touched = false;
    function place(x) {
      x = Math.max(0, Math.min(100, x));
      r.value = x;
      v.style.setProperty("--x", x + "%");
      // The text follows the photos: uncovering one side dims the other side's account.
      el.style.setProperty("--a", Math.min(1, .4 + (100 - x) / 60));
      el.style.setProperty("--b", Math.min(1, .4 + x / 60));
      r.setAttribute("aria-valuetext", Math.round(x) + "% " + label.textContent + ", " + Math.round(100 - x) + "% " + v.querySelector(".yr.r").textContent);
    }
    function at(e) { var b = v.getBoundingClientRect(); place((e.clientX - b.left) / b.width * 100); }
    function year(n) {
      v.querySelectorAll(".old").forEach(function (m, i) { m.classList.toggle("on", i === n); m.setAttribute("aria-hidden", i !== n); });
      tk.forEach(function (b, i) { b.setAttribute("aria-pressed", i === n); });
      label.textContent = tk[n].textContent;
      place(+r.value);
    }
    r.addEventListener("input", function () { touched = true; if (!down) place(+r.value); });
    r.addEventListener("pointerdown", function (e) { e.preventDefault(); touched = down = true; v.classList.add("drag"); r.focus({ preventScroll: true }); r.setPointerCapture(e.pointerId); at(e); });
    r.addEventListener("pointermove", function (e) { if (down) at(e); });
    ["pointerup", "pointercancel"].forEach(function (t) { r.addEventListener(t, function () { down = false; v.classList.remove("drag"); }); });
    tk.forEach(function (b, i) { b.addEventListener("click", function () { year(i); }); });
    year(0);

    // Sweep the divider once when the photo comes into view, so it is clear that it moves.
    if (calm) return;
    place(4);
    var seen = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      seen.disconnect();
      var s = performance.now();
      requestAnimationFrame(function step(now) {
        if (touched) return;
        var q = Math.max(0, Math.min(1, (now - s) / 1800));
        place(4 + 46 * (q < .5 ? 2 * q * q : 1 - Math.pow(2 - 2 * q, 2) / 2));
        if (q < 1) requestAnimationFrame(step);
      });
    }, { threshold: .5 });
    seen.observe(v);
  });

  // Strike the age through when it comes into view.
  var age = document.querySelector(".age");
  new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { age.classList.add("seen"); o.disconnect(); } }, { threshold: .8 }).observe(age);

  // Pledge: each marked phrase opens its reading.
  var marks = document.querySelectorAll("[data-p]"), reads = document.querySelectorAll("#reads li");
  function pick(i) {
    marks.forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.p === i); });
    reads.forEach(function (l, j) { l.classList.toggle("on", j === i); });
  }
  marks.forEach(function (b) {
    b.addEventListener("click", function () { pick(+b.dataset.p); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(+b.dataset.p); } });
  });
  pick(0);
})();
