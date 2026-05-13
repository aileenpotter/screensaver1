(function () {
  const canvas = document.getElementById("spiral");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const stops = [
    [200, 240, 214],
    [155, 232, 200],
    [111, 211, 209],
    [127, 184, 230],
    [70, 120, 195],
    [34, 74, 140],
    [14, 36, 84],
    [10, 24, 58],
    [14, 36, 84],
    [34, 74, 140],
    [70, 120, 195],
    [127, 184, 230],
    [111, 211, 209],
    [155, 232, 200],
  ];

  const LUT_SIZE = 1024;
  const lut = new Uint8ClampedArray(LUT_SIZE * 3);
  for (let i = 0; i < LUT_SIZE; i++) {
    const f = (i / LUT_SIZE) * stops.length;
    const i0 = Math.floor(f) % stops.length;
    const i1 = (i0 + 1) % stops.length;
    const tt = f - Math.floor(f);
    const a = stops[i0];
    const b = stops[i1];
    lut[i * 3] = a[0] + (b[0] - a[0]) * tt;
    lut[i * 3 + 1] = a[1] + (b[1] - a[1]) * tt;
    lut[i * 3 + 2] = a[2] + (b[2] - a[2]) * tt;
  }

  function sampleLUT(phase, out, idx) {
    let p = phase - Math.floor(phase);
    const f = p * LUT_SIZE;
    const i0 = Math.floor(f);
    const i1 = (i0 + 1) % LUT_SIZE;
    const tt = f - i0;
    const a0 = i0 * 3;
    const a1 = i1 * 3;
    out[idx] = lut[a0] + (lut[a1] - lut[a0]) * tt;
    out[idx + 1] = lut[a0 + 1] + (lut[a1 + 1] - lut[a0 + 1]) * tt;
    out[idx + 2] = lut[a0 + 2] + (lut[a1 + 2] - lut[a0 + 2]) * tt;
    out[idx + 3] = 255;
  }

  let W = 0;
  let H = 0;
  let bw = 0;
  let bh = 0;
  let imageData = null;
  let buf = null;

  const star = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    speed: 200,
    outerR: 45,
    innerR: 18,
    angle: 0,
    spin: 0.9,
    cornerChance: 0.12,
  };

  function initStar() {
    star.x = W * 0.5;
    star.y = H * 0.5;
    const heading = Math.random() * Math.PI * 2;
    star.vx = Math.cos(heading) * star.speed;
    star.vy = Math.sin(heading) * star.speed;
    star.angle = Math.random() * Math.PI * 2;
  }

  function cornerTargets(r) {
    return [
      { x: r, y: r },
      { x: W - r, y: r },
      { x: r, y: H - r },
      { x: W - r, y: H - r },
    ];
  }

  function aimAtCorner(target) {
    const dx = target.x - star.x;
    const dy = target.y - star.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const t = dist / star.speed;
    star.vx = dx / t;
    star.vy = dy / t;
  }

  function maybeAimAtCorner() {
    if (Math.random() > star.cornerChance) return;
    const targets = cornerTargets(star.outerR);
    aimAtCorner(targets[Math.floor(Math.random() * targets.length)]);
  }

  function drawStar(cx, cy, outerR, innerR, rotation) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rotation + (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function updateStar(dt) {
    const r = star.outerR;
    const maxStep = 1 / 120;
    let remaining = dt;

    while (remaining > 0) {
      const step = Math.min(remaining, maxStep);
      remaining -= step;

      star.x += star.vx * step;
      star.y += star.vy * step;

      let bounced = false;
      if (star.x <= r) {
        star.x = r;
        star.vx = Math.abs(star.vx);
        bounced = true;
      } else if (star.x >= W - r) {
        star.x = W - r;
        star.vx = -Math.abs(star.vx);
        bounced = true;
      }
      if (star.y <= r) {
        star.y = r;
        star.vy = Math.abs(star.vy);
        bounced = true;
      } else if (star.y >= H - r) {
        star.y = H - r;
        star.vy = -Math.abs(star.vy);
        bounced = true;
      }

      if (bounced) maybeAimAtCorner();
    }

    star.angle += star.spin * dt;
  }

  function renderStar() {
    drawStar(star.x, star.y, star.outerR, star.innerR, star.angle);
    ctx.fillStyle = "#c8f0d6";
    ctx.shadowColor = "rgba(155, 232, 200, 0.75)";
    ctx.shadowBlur = 36;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#1a3d6b";
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;

    const maxDim = 720;
    const scale = Math.min(1, maxDim / Math.max(W, H));
    bw = Math.max(2, Math.floor(W * scale));
    bh = Math.max(2, Math.floor(H * scale));
    imageData = ctx.createImageData(bw, bh);
    buf = imageData.data;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (star.vx === 0 && star.vy === 0) initStar();
    else {
      star.x = Math.min(Math.max(star.x, star.outerR), W - star.outerR);
      star.y = Math.min(Math.max(star.y, star.outerR), H - star.outerR);
    }
  }
  resize();
  window.addEventListener("resize", resize);

  const off = document.createElement("canvas");
  const offCtx = off.getContext("2d");

  const start = performance.now();
  let last = start;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;

    const cx = bw * 0.5;
    const cy = bh * 0.5;
    const invR = 1 / Math.hypot(bw, bh);

    // Main spiral only (mini spirals removed).
    const armWraps = 6;
    const radialFreq = 1.8;
    const rotate = t * 0.18;
    const flow = t * 0.1;

    // Center depth — smooth sine. `warpExp` bends radius near the origin;
    // `radialMod` scales the radial term globally so the whole spiral reads
    // as much larger / much smaller, not just the eye.
    const centerPeriod = 7.0;
    const depth = Math.sin((t / centerPeriod) * Math.PI * 2);
    const warpExp = 1 + depth * 0.92; // ~0.08 (huge / close) .. ~1.92 (tiny / far)
    const radialMod = 1 + depth * 0.52; // ~0.48 .. ~1.52 — whole-field scale

    let p = 0;
    for (let y = 0; y < bh; y++) {
      const dy = y - cy;
      for (let x = 0; x < bw; x++) {
        const dx = x - cx;
        const r = Math.sqrt(dx * dx + dy * dy) * invR;
        const ang = Math.atan2(dy, dx);

        // `rWarp` + `radialMod` together: inner eye + whole spiral both
        // swell and shrink dramatically as `depth` oscillates.
        const rWarp = Math.pow(r, warpExp);

        let phase =
          rWarp * radialFreq * radialMod -
          ((ang + rotate) * armWraps) / (Math.PI * 2) -
          flow;

        const vign = Math.min(1, r * 1.25);
        phase += vign * 0.12;

        sampleLUT(phase, buf, p);
        p += 4;
      }
    }

    off.width = bw;
    off.height = bh;
    offCtx.putImageData(imageData, 0, 0);
    ctx.drawImage(off, 0, 0, bw, bh, 0, 0, W, H);

    updateStar(dt);
    renderStar();

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
