(function () {
  var G = window.MuseGlyphs;
  var P = G.PALETTE;

  var VOICE = {
    ember: { weight: 780, soft: 8, rond: 0 },
    spark: { weight: 820, soft: 0, rond: 0 },
    glimmer: { weight: 760, soft: 14, rond: 18 },
    wonder: { weight: 800, soft: 4, rond: 0 },
  };

  /* Poster scatter for the empty stage. x, y, size, level. Size is a fraction of the short side. */
  var DECOR = {
    ember: [
      [0.08, 0.12, 0.15, 0],
      [0.08, 0.3, 0.15, 3],
      [0.2, 0.22, 0.16, 5],
      [0.18, 0.42, 0.12, 0],
      [0.08, 0.58, 0.14, 1],
      [0.08, 0.76, 0.14, 3],
      [0.3, 0.12, 0.12, 3],
      [0.48, 0.14, 0.13, 1],
      [0.74, 0.16, 0.14, 2],
      [0.88, 0.14, 0.12, 4],
      [0.78, 0.32, 0.07, 7],
      [0.26, 0.84, 0.13, 1],
      [0.4, 0.9, 0.05, 7],
      [0.55, 0.86, 0.045, 7],
      [0.74, 0.84, 0.13, 0],
      [0.88, 0.84, 0.13, 3],
      [0.8, 0.68, 0.14, 6],
    ],
    spark: [
      [0.08, 0.12, 0.15, 0],
      [0.08, 0.3, 0.15, 2],
      [0.2, 0.4, 0.15, 0],
      [0.08, 0.58, 0.14, 0],
      [0.08, 0.76, 0.14, 2],
      [0.28, 0.14, 0.13, 2],
      [0.48, 0.15, 0.14, 0],
      [0.74, 0.16, 0.14, 0],
      [0.88, 0.15, 0.12, 3],
      [0.26, 0.84, 0.14, 1],
      [0.42, 0.9, 0.08, 6],
      [0.7, 0.8, 0.1, 5],
      [0.84, 0.84, 0.13, 2],
      [0.9, 0.68, 0.1, 4],
      [0.62, 0.14, 0.06, 7],
    ],
    glimmer: [
      [0.08, 0.12, 0.15, 1],
      [0.08, 0.3, 0.15, 2],
      [0.22, 0.16, 0.12, 3],
      [0.19, 0.4, 0.14, 1],
      [0.08, 0.56, 0.14, 0],
      [0.08, 0.74, 0.14, 2],
      [0.48, 0.15, 0.13, 0],
      [0.74, 0.15, 0.13, 1],
      [0.88, 0.15, 0.12, 3],
      [0.26, 0.84, 0.13, 0],
      [0.74, 0.84, 0.12, 1],
      [0.88, 0.84, 0.12, 4],
      [0.8, 0.68, 0.11, 6],
      [0.34, 0.14, 0.06, 7],
    ],
    wonder: [
      [0.08, 0.12, 0.14, 2],
      [0.08, 0.29, 0.14, 5],
      [0.24, 0.18, 0.13, 7],
      [0.2, 0.38, 0.14, 1],
      [0.08, 0.56, 0.14, 3],
      [0.08, 0.74, 0.14, 5],
      [0.26, 0.86, 0.15, 0],
      [0.48, 0.15, 0.13, 1],
      [0.7, 0.15, 0.13, 4],
      [0.86, 0.15, 0.12, 6],
      [0.88, 0.4, 0.12, 7],
      [0.46, 0.84, 0.12, 4],
      [0.6, 0.84, 0.12, 6],
      [0.74, 0.84, 0.12, 1],
      [0.88, 0.78, 0.12, 6],
    ],
  };

  var BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  var state = {
    category: "ember",
    density: 58,
    presence: 58,
    scale: 86,
    fusion: 42,
    contrast: 115,
    brightness: 0,
    invert: false,
    dither: true,
    field: "light",
    ground: "photo",
    ink: "white",
    texture: "dots",
    photo: true,
    tool: "paint",
    brush: 72,
    image: null,
    imageURL: "",
  };

  var stage = document.getElementById("stage");
  var view = document.getElementById("view");
  var overlay = document.getElementById("overlay");
  var legend = document.getElementById("legend");
  var fileInput = document.getElementById("file");

  var maskCanvas = document.createElement("canvas");
  var maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
  var sampleCanvas = document.createElement("canvas");
  var sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  var maskSample = document.createElement("canvas");
  var maskSampleCtx = maskSample.getContext("2d", { willReadFrequently: true });

  var imageToken = 0;
  var maskVersion = 0;
  var lumKey = "";
  var maskKey = "";
  var lum = null;
  var maskOn = null;
  var grid = null;
  var undoStack = [];
  var pointer = null;
  var dragging = false;
  var rectStart = null;
  var cursor = null;
  var raf = 0;

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function dpr() {
    return Math.min(2, window.devicePixelRatio || 1);
  }

  function fitCanvas(canvas) {
    var ratio = dpr();
    var w = Math.max(1, canvas.clientWidth);
    var h = Math.max(1, canvas.clientHeight);
    var bw = Math.round(w * ratio);
    var bh = Math.round(h * ratio);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return ctx;
  }

  function cellSize() {
    return 82 - (state.density / 100) * 70;
  }

  function imageRect() {
    var w = view.clientWidth;
    var h = view.clientHeight;
    var img = state.image;
    if (!img) return { x: 0, y: 0, w: w, h: h };
    var s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    var iw = img.naturalWidth * s;
    var ih = img.naturalHeight * s;
    return { x: (w - iw) / 2, y: (h - ih) / 2, w: iw, h: ih };
  }

  function gridFor(rect) {
    var cell = cellSize();
    var cols = clamp(Math.round(rect.w / cell), 6, 180);
    var cw = rect.w / cols;
    var rows = clamp(Math.round(rect.h / cw), 6, 180);
    return { cols: cols, rows: rows };
  }

  function ensureGrid(rect) {
    var g = gridFor(rect);
    var key = g.cols + "x" + g.rows + "x" + imageToken;
    if (key !== lumKey) {
      lum = computeLum(g.cols, g.rows);
      lumKey = key;
    }
    var mk = maskVersion + ":" + key;
    if (mk !== maskKey) {
      maskOn = computeMask(g.cols, g.rows);
      maskKey = mk;
    }
    grid = { cols: g.cols, rows: g.rows, lum: lum, maskOn: maskOn, rect: rect };
    return grid;
  }

  function computeLum(cols, rows) {
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    sampleCtx.imageSmoothingEnabled = true;
    sampleCtx.imageSmoothingQuality = "high";
    sampleCtx.drawImage(state.image, 0, 0, cols, rows);
    var data = sampleCtx.getImageData(0, 0, cols, rows).data;
    var out = new Float32Array(cols * rows);
    var i, r, gch, b;
    for (i = 0; i < out.length; i++) {
      r = data[i * 4];
      gch = data[i * 4 + 1];
      b = data[i * 4 + 2];
      out[i] = (0.2126 * r + 0.7152 * gch + 0.0722 * b) / 255;
    }
    return out;
  }

  function computeMask(cols, rows) {
    maskSample.width = cols;
    maskSample.height = rows;
    maskSampleCtx.imageSmoothingEnabled = true;
    maskSampleCtx.clearRect(0, 0, cols, rows);
    maskSampleCtx.drawImage(maskCanvas, 0, 0, cols, rows);
    var data = maskSampleCtx.getImageData(0, 0, cols, rows).data;
    var out = new Uint8Array(cols * rows);
    var i;
    for (i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] > 70 ? 1 : 0;
    return out;
  }

  function mapTone(lumValue, col, row) {
    var contrast = state.contrast / 100;
    var t = (lumValue - 0.5) * contrast + 0.5 + state.brightness / 100;
    if (state.invert) t = 1 - t;
    t = clamp(t, 0, 1);
    var p = state.presence / 100;
    var exp = 0.48 + p * 1.15;
    t = Math.pow(t, exp);
    if (state.photo) t *= (1 - p * 0.28);
    t = clamp(t, 0, 1);
    if (state.dither && col != null) t += (BAYER[row & 3][col & 3] / 16 - 0.5) * 0.12;
    return clamp(t, 0, 1);
  }

  function mapLevel(lumValue, col, row) {
    var x = mapTone(lumValue) * G.LEVELS;
    if (state.dither) x += (BAYER[row & 3][col & 3] / 16 - 0.5) * 1.15;
    var level = Math.floor(x);
    if (level < 0) level = 0;
    if (level > G.LEVELS - 1) level = G.LEVELS - 1;
    return level;
  }

  function renderGrid(ctx, destX, destY, destW, destH, g) {
    if (state.photo) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(state.image, destX, destY, destW, destH);
    }
    var scale = state.scale / 100;
    var fusion = state.fusion / 100;
    var cols = g.cols;
    var rows = g.rows;
    var row, col, i, x0, x1, y0, y1;
    for (row = 0; row < rows; row++) {
      y0 = Math.round(destY + (row * destH) / rows);
      y1 = Math.round(destY + ((row + 1) * destH) / rows);
      for (col = 0; col < cols; col++) {
        i = row * cols + col;
        if (!g.maskOn[i]) continue;
        x0 = Math.round(destX + (col * destW) / cols);
        x1 = Math.round(destX + ((col + 1) * destW) / cols);
        ctx.save();
        ctx.translate(x0, y0);
        if (state.photo) {
          G.paintCell(
            ctx,
            Math.max(1, x1 - x0),
            Math.max(1, y1 - y0),
            state.category,
            mapLevel(g.lum[i], col, row),
            state.field,
            scale,
            fusion
          );
        } else {
          G.paintTexture(
            ctx,
            Math.max(1, x1 - x0),
            Math.max(1, y1 - y0),
            state.texture,
            state.category,
            mapTone(g.lum[i], col, row),
            P[state.ink],
            scale,
            fusion
          );
        }
        ctx.restore();
      }
    }
  }

  function drawDecor(ctx, w, h) {
    var marks = DECOR[state.category];
    var shortSide = Math.min(w, h);
    var scale = state.scale / 100;
    var i, mark, s, x, y;
    for (i = 0; i < marks.length; i++) {
      mark = marks[i];
      s = shortSide * mark[2];
      x = w * mark[0] - s / 2;
      y = h * mark[1] - s / 2;
      ctx.save();
      ctx.translate(x, y);
      G.paintCell(ctx, s, s, state.category, mark[3], state.field, scale, 0, true);
      ctx.restore();
    }
  }

  function draw() {
    var ctx = fitCanvas(view);
    var w = view.clientWidth;
    var h = view.clientHeight;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    if (!state.image) {
      drawDecor(ctx, w, h);
      grid = null;
      drawLegend();
      syncReadouts(null);
      return;
    }
    var rect = imageRect();
    if (!state.photo) {
      ctx.fillStyle = P[state.ground] || (state.field === "dark" ? P.ink : P.paper);
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
    var g = ensureGrid(rect);
    renderGrid(ctx, rect.x, rect.y, rect.w, rect.h, g);
    drawLegend();
    syncReadouts(g);
    drawCursor();
  }

  function requestDraw() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      draw();
    });
  }

  function drawLegend() {
    var ratio = dpr();
    var w = Math.max(1, legend.clientWidth);
    var h = Math.max(1, legend.clientHeight);
    var bw = Math.round(w * ratio);
    var bh = Math.round(h * ratio);
    if (legend.width !== bw || legend.height !== bh) {
      legend.width = bw;
      legend.height = bh;
    }
    var ctx = legend.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    var n = G.LEVELS;
    var cw = w / n;
    var scale = state.scale / 100;
    var textureOn = state.ground !== "photo";
    var i, level, tone;
    for (i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(i * cw, 0);
      if (textureOn) {
        ctx.fillStyle = P[state.ground];
        ctx.fillRect(0, 0, cw + 0.5, h);
        tone = i / (n - 1);
        if (!state.invert) tone = 1 - tone;
        G.paintTexture(ctx, cw + 0.5, h, state.texture, state.category, tone, P[state.ink], scale, 0);
      } else {
        level = state.invert ? n - 1 - i : i;
        G.paintCell(ctx, cw + 0.5, h, state.category, level, state.field, scale, 0, true);
      }
      ctx.restore();
    }
  }

  function drawIcons() {
    var canvases = document.querySelectorAll(".cats button canvas");
    canvases.forEach(function (canvas) {
      var button = canvas.parentNode;
      var ctx = canvas.getContext("2d");
      var cat = button.getAttribute("data-cat");
      var level = cat === "wonder" ? 2 : 0;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      G.paintCell(ctx, 18, 18, cat, level, "light", 1, 0);
    });
  }

  function syncReadouts(g) {
    var cols = g ? g.cols : 0;
    var rows = g ? g.rows : 0;
    document.getElementById("densityVal").textContent = g ? cols + " × " + rows : "—";
    document.getElementById("presenceVal").textContent = String(state.presence);
    document.getElementById("scaleVal").textContent = state.scale + "%";
    document.getElementById("fusionVal").textContent = state.fusion + "%";
    document.getElementById("contrastVal").textContent = (state.contrast / 100).toFixed(2);
    var b = state.brightness;
    document.getElementById("brightnessVal").textContent = (b > 0 ? "+" : "") + b;
    document.getElementById("brushVal").textContent = String(state.brush);
    var covered = 0;
    if (g) {
      var i;
      for (i = 0; i < g.maskOn.length; i++) covered += g.maskOn[i];
      covered = Math.round((covered / g.maskOn.length) * 100);
    }
    document.getElementById("coverage").textContent = covered + "%";
    stage.classList.toggle("is-painted", covered > 0);
  }

  function applyVoice() {
    var voice = VOICE[state.category];
    document.querySelectorAll(".voice").forEach(function (el) {
      el.style.fontWeight = String(voice.weight);
      el.style.fontVariationSettings = '"wght" ' + voice.weight + ', "SOFT" ' + voice.soft + ', "ROND" ' + voice.rond;
    });
  }

  function syncChrome() {
    var cat = G.CATEGORIES.filter(function (c) { return c.id === state.category; })[0];
    document.getElementById("catName").textContent = cat.name;
    document.getElementById("emptyName").textContent = cat.name;
    document.getElementById("catDesc").textContent = cat.desc;
    document.body.dataset.field = state.field;
    document.body.dataset.cat = state.category;
    document.querySelectorAll(".cats button").forEach(function (button) {
      button.classList.toggle("is-on", button.getAttribute("data-cat") === state.category);
    });
    document.querySelectorAll("[data-field]").forEach(function (button) {
      button.classList.toggle("is-on", button.getAttribute("data-field") === state.field);
    });
    document.querySelectorAll("[data-tool]").forEach(function (button) {
      button.classList.toggle("is-on", button.getAttribute("data-tool") === state.tool);
    });
    document.getElementById("invert").classList.toggle("is-on", state.invert);
    document.getElementById("invert").setAttribute("aria-pressed", state.invert ? "true" : "false");
    document.getElementById("dither").classList.toggle("is-on", state.dither);
    document.getElementById("dither").setAttribute("aria-pressed", state.dither ? "true" : "false");
    document.querySelectorAll("[data-ground]").forEach(function (button) {
      var on = button.getAttribute("data-ground") === state.ground;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-ink]").forEach(function (button) {
      var on = button.getAttribute("data-ink") === state.ink;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-texture]").forEach(function (button) {
      var on = button.getAttribute("data-texture") === state.texture;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var textureOn = state.ground !== "photo";
    document.getElementById("textureControls").hidden = !textureOn;
    document.getElementById("fieldSeg").hidden = textureOn;
    document.getElementById("exportBtn").disabled = !state.image;
    stage.classList.toggle("has-image", !!state.image);
    stage.classList.toggle("is-rect", state.tool === "rect");
    applyVoice();
  }

  function allocMask(img) {
    var long = 900;
    var s = long / Math.max(img.naturalWidth, img.naturalHeight);
    maskCanvas.width = Math.max(2, Math.round(img.naturalWidth * s));
    maskCanvas.height = Math.max(2, Math.round(img.naturalHeight * s));
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    maskVersion++;
    undoStack = [];
  }

  function loadFile(file) {
    if (!file || !file.type || file.type.indexOf("image/") !== 0) return;
    var img = new Image();
    var url = URL.createObjectURL(file);
    img.onload = function () {
      if (state.imageURL) URL.revokeObjectURL(state.imageURL);
      state.image = img;
      state.imageURL = url;
      imageToken++;
      lumKey = "";
      allocMask(img);
      syncChrome();
      requestDraw();
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function pushUndo() {
    try {
      undoStack.push(maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height));
      if (undoStack.length > 20) undoStack.shift();
    } catch (err) {
      undoStack.length = 0;
    }
  }

  function undo() {
    var snap = undoStack.pop();
    if (!snap) return;
    maskCtx.putImageData(snap, 0, 0);
    maskVersion++;
    requestDraw();
  }

  function localPoint(event) {
    var bounds = view.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function toMask(pt, rect) {
    var u = clamp((pt.x - rect.x) / rect.w, 0, 1);
    var v = clamp((pt.y - rect.y) / rect.h, 0, 1);
    return { x: u * maskCanvas.width, y: v * maskCanvas.height };
  }

  function stampCircle(pt, erase) {
    var rect = imageRect();
    var pad = state.brush * 0.5;
    if (pt.x < rect.x - pad || pt.y < rect.y - pad || pt.x > rect.x + rect.w + pad || pt.y > rect.y + rect.h + pad) return;
    var m = toMask(pt, rect);
    var radius = (state.brush / 2) * (maskCanvas.width / rect.w);
    maskCtx.globalCompositeOperation = erase ? "destination-out" : "source-over";
    maskCtx.fillStyle = "#ffffff";
    maskCtx.beginPath();
    maskCtx.arc(m.x, m.y, Math.max(1, radius), 0, Math.PI * 2);
    maskCtx.fill();
    maskCtx.globalCompositeOperation = "source-over";
  }

  function stampSegment(a, b, erase) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var dist = Math.hypot(dx, dy);
    var step = Math.max(1, state.brush * 0.22);
    var n = Math.max(1, Math.ceil(dist / step));
    var i, t;
    for (i = 0; i <= n; i++) {
      t = i / n;
      stampCircle({ x: a.x + dx * t, y: a.y + dy * t }, erase);
    }
  }

  function fillRectMask(a, b) {
    var rect = imageRect();
    var m0 = toMask(a, rect);
    var m1 = toMask(b, rect);
    var x = Math.min(m0.x, m1.x);
    var y = Math.min(m0.y, m1.y);
    maskCtx.globalCompositeOperation = "source-over";
    maskCtx.fillStyle = "#ffffff";
    maskCtx.fillRect(x, y, Math.abs(m1.x - m0.x), Math.abs(m1.y - m0.y));
  }

  function paintAll() {
    pushUndo();
    maskCtx.globalCompositeOperation = "source-over";
    maskCtx.fillStyle = "#ffffff";
    maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
    maskVersion++;
    requestDraw();
  }

  function clearMask() {
    pushUndo();
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    maskVersion++;
    requestDraw();
  }

  function invertMask() {
    pushUndo();
    var data = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
    var d = data.data;
    var i, on;
    for (i = 0; i < d.length; i += 4) {
      on = d[i + 3] > 128;
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
      d[i + 3] = on ? 0 : 255;
    }
    maskCtx.putImageData(data, 0, 0);
    maskVersion++;
    requestDraw();
  }

  function drawCursor() {
    var ctx = fitCanvas(overlay);
    var w = overlay.clientWidth;
    var h = overlay.clientHeight;
    ctx.clearRect(0, 0, w, h);
    if (!state.image || !cursor) return;
    ctx.strokeStyle = P.blue;
    ctx.fillStyle = "rgba(0, 126, 246, 0.16)";
    ctx.lineWidth = 1;
    if (state.tool === "rect" && rectStart && dragging) {
      var x = Math.min(rectStart.x, cursor.x);
      var y = Math.min(rectStart.y, cursor.y);
      var rw = Math.abs(cursor.x - rectStart.x);
      var rh = Math.abs(cursor.y - rectStart.y);
      ctx.fillRect(x, y, rw, rh);
      ctx.strokeRect(x + 0.5, y + 0.5, rw, rh);
      return;
    }
    if (state.tool === "rect") return;
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, state.brush / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function bindPointer() {
    stage.addEventListener("pointerdown", function (event) {
      if (!state.image) return;
      if (event.button !== 0 && event.button !== 2) return;
      event.preventDefault();
      stage.setPointerCapture(event.pointerId);
      pointer = localPoint(event);
      cursor = pointer;
      dragging = true;
      var erase = state.tool === "erase" || event.button === 2 || event.altKey;
      pushUndo();
      if (state.tool === "rect" && !erase) {
        rectStart = pointer;
        drawCursor();
        return;
      }
      rectStart = null;
      stampCircle(pointer, erase);
      pointer.erase = erase;
      maskVersion++;
      requestDraw();
    });

    stage.addEventListener("pointermove", function (event) {
      cursor = localPoint(event);
      if (!dragging || !state.image) {
        drawCursor();
        return;
      }
      var next = cursor;
      if (state.tool === "rect" && rectStart && !pointer.erase) {
        drawCursor();
        return;
      }
      stampSegment(pointer, next, !!pointer.erase);
      pointer = { x: next.x, y: next.y, erase: pointer.erase };
      maskVersion++;
      requestDraw();
    });

    function endPointer(event) {
      if (!dragging) return;
      dragging = false;
      if (rectStart && state.image) {
        var end = localPoint(event);
        if (Math.hypot(end.x - rectStart.x, end.y - rectStart.y) > 3) {
          fillRectMask(rectStart, end);
          maskVersion++;
          requestDraw();
        }
      }
      rectStart = null;
      cursor = localPoint(event);
      drawCursor();
    }

    stage.addEventListener("pointerup", endPointer);
    stage.addEventListener("pointercancel", endPointer);
    stage.addEventListener("pointerleave", function () {
      if (dragging) return;
      cursor = null;
      drawCursor();
    });
    stage.addEventListener("contextmenu", function (event) { event.preventDefault(); });
  }

  function bindFiles() {
    document.getElementById("open").addEventListener("click", function () {
      fileInput.click();
    });
    stage.addEventListener("click", function (event) {
      if (state.image) return;
      if (event.target.closest("button")) return;
      fileInput.click();
    });
    fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      if (file) loadFile(file);
      fileInput.value = "";
    });
    stage.addEventListener("dragenter", function (event) {
      event.preventDefault();
      stage.classList.add("is-drag");
    });
    stage.addEventListener("dragover", function (event) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    });
    stage.addEventListener("dragleave", function (event) {
      if (!stage.contains(event.relatedTarget)) stage.classList.remove("is-drag");
    });
    stage.addEventListener("drop", function (event) {
      event.preventDefault();
      stage.classList.remove("is-drag");
      var file = event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) loadFile(file);
    });
    window.addEventListener("paste", function (event) {
      var items = event.clipboardData && event.clipboardData.items;
      if (!items) return;
      var i, item;
      for (i = 0; i < items.length; i++) {
        item = items[i];
        if (item.type.indexOf("image/") === 0) {
          event.preventDefault();
          loadFile(item.getAsFile());
          return;
        }
      }
    });
  }

  function bindControls() {
    document.querySelectorAll(".cats button").forEach(function (button) {
      button.addEventListener("click", function () {
        state.category = button.getAttribute("data-cat");
        syncChrome();
        requestDraw();
      });
    });
    document.querySelectorAll("[data-field]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.field = button.getAttribute("data-field");
        syncChrome();
        requestDraw();
      });
    });
    document.querySelectorAll("[data-tool]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.tool = button.getAttribute("data-tool");
        syncChrome();
        drawCursor();
      });
    });

    function slider(id, key, parse) {
      var input = document.getElementById(id);
      input.addEventListener("input", function () {
        state[key] = parse(input.value);
        requestDraw();
      });
    }
    slider("density", "density", Number);
    slider("presence", "presence", Number);
    slider("scale", "scale", Number);
    slider("fusion", "fusion", Number);
    slider("contrast", "contrast", Number);
    slider("brightness", "brightness", Number);
    slider("brush", "brush", Number);

    document.getElementById("invert").addEventListener("click", function () {
      state.invert = !state.invert;
      syncChrome();
      requestDraw();
    });
    document.getElementById("dither").addEventListener("click", function () {
      state.dither = !state.dither;
      syncChrome();
      requestDraw();
    });
    document.querySelectorAll("[data-ground]").forEach(function (button) {
      button.addEventListener("click", function () {
        setGround(button.getAttribute("data-ground"));
      });
    });
    document.querySelectorAll("[data-ink]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.ink = button.getAttribute("data-ink");
        syncChrome();
        requestDraw();
      });
    });
    document.querySelectorAll("[data-texture]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.texture = button.getAttribute("data-texture");
        syncChrome();
        requestDraw();
      });
    });
    document.getElementById("fill").addEventListener("click", function () {
      if (state.image) paintAll();
    });
    document.getElementById("clear").addEventListener("click", function () {
      if (state.image) clearMask();
    });
    document.getElementById("invertMask").addEventListener("click", function () {
      if (state.image) invertMask();
    });
    document.getElementById("exportBtn").addEventListener("click", exportSVG);

    window.addEventListener("keydown", function (event) {
      var tag = (event.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      var key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === "z") {
        event.preventDefault();
        undo();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (key === "1") setCategory("ember");
      else if (key === "2") setCategory("spark");
      else if (key === "3") setCategory("glimmer");
      else if (key === "4") setCategory("wonder");
      else if (key === "+" || key === "=") bump("density", 4);
      else if (key === "-" || key === "_") bump("density", -4);
      else if (key === "[") bump("brush", -8);
      else if (key === "]") bump("brush", 8);
      else if (key === "i") {
        state.invert = !state.invert;
        syncChrome();
        requestDraw();
      } else if (key === "p") setTool("paint");
      else if (key === "b") setTool("erase");
      else if (key === "m") setTool("rect");
      else if (key === "f") {
        setGround(state.ground === "photo" ? "blue" : "photo");
      } else if (key === "d") {
        state.field = state.field === "dark" ? "light" : "dark";
        syncChrome();
        requestDraw();
      }
    });
  }

  function maskHasPaint() {
    if (!maskCanvas.width || !maskCanvas.height) return false;
    var data = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
    var step = Math.max(16, Math.floor(data.length / 12000) * 4);
    var i;
    for (i = 3; i < data.length; i += step) {
      if (data[i] > 70) return true;
    }
    return false;
  }

  function setGround(id) {
    state.ground = id;
    state.photo = id === "photo";
    syncChrome();
    if (state.image && id !== "photo" && !maskHasPaint()) paintAll();
    else requestDraw();
  }

  function setCategory(id) {
    state.category = id;
    syncChrome();
    requestDraw();
  }

  function setTool(tool) {
    state.tool = tool;
    syncChrome();
    drawCursor();
  }

  function bump(key, delta) {
    var input = document.getElementById(key === "density" ? "density" : "brush");
    var min = Number(input.min);
    var max = Number(input.max);
    state[key] = clamp(state[key] + delta, min, max);
    input.value = String(state[key]);
    requestDraw();
  }

  function exportSize() {
    var img = state.image;
    var long = Math.max(img.naturalWidth, img.naturalHeight, 1600);
    var target = Math.min(2600, long);
    var scale = target / Math.max(img.naturalWidth, img.naturalHeight);
    return {
      w: Math.max(2, Math.round(img.naturalWidth * scale)),
      h: Math.max(2, Math.round(img.naturalHeight * scale))
    };
  }

  function download(filename, blob) {
    var a = document.createElement("a");
    var url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function exportSVG() {
    if (!state.image || !grid) return;
    var size = exportSize();
    var w = size.w;
    var h = size.h;
    var markup = [];
    markup.push("<svg xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" width=\"" + w + "\" height=\"" + h + "\" viewBox=\"0 0 " + w + " " + h + "\">");
    var textureOn = state.ground !== "photo";
    if (state.photo) {
      var plate = document.createElement("canvas");
      plate.width = w;
      plate.height = h;
      plate.getContext("2d").drawImage(state.image, 0, 0, w, h);
      var href = plate.toDataURL("image/jpeg", 0.92);
      markup.push("<image id=\"photo\" x=\"0\" y=\"0\" width=\"" + w + "\" height=\"" + h + "\" href=\"" + href + "\" xlink:href=\"" + href + "\"/>");
    } else {
      markup.push("<rect id=\"ground\" width=\"" + w + "\" height=\"" + h + "\" fill=\"" + (P[state.ground] || (state.field === "dark" ? P.ink : P.paper)) + "\"/>");
    }
    var scale = state.scale / 100;
    var fusion = state.fusion / 100;
    var cols = grid.cols;
    var rows = grid.rows;
    var row, col, i, x0, x1, y0, y1, shapes, cw, ch;
    markup.push("<g id=\"" + (textureOn ? state.texture : state.category) + "\">");
    for (row = 0; row < rows; row++) {
      y0 = Math.round((row * h) / rows);
      y1 = Math.round(((row + 1) * h) / rows);
      for (col = 0; col < cols; col++) {
        i = row * cols + col;
        if (!grid.maskOn[i]) continue;
        x0 = Math.round((col * w) / cols);
        x1 = Math.round(((col + 1) * w) / cols);
        cw = Math.max(1, x1 - x0);
        ch = Math.max(1, y1 - y0);
        if (textureOn) {
          shapes = G.textureShapes(cw, ch, state.texture, state.category, mapTone(grid.lum[i], col, row), P[state.ink], scale, fusion);
        } else {
          shapes = G.cellShapes(cw, ch, state.category, mapLevel(grid.lum[i], col, row), state.field, scale, fusion, false);
        }
        if (!shapes) continue;
        markup.push("<g id=\"cell-" + row + "-" + col + "\" transform=\"translate(" + x0 + " " + y0 + ")\">" + shapes + "</g>");
      }
    }
    markup.push("</g></svg>");
    download("muse-" + (textureOn ? state.ground + "-" + state.texture : state.category) + ".svg", new Blob([markup.join("")], { type: "image/svg+xml" }));
  }

  function boot() {
    bindPointer();
    bindFiles();
    bindControls();
    syncChrome();
    drawIcons();
    var observer = new ResizeObserver(function () { requestDraw(); });
    observer.observe(stage);
    observer.observe(legend);
    requestDraw();
    var shown = false;
    function show() {
      if (shown) return;
      shown = true;
      document.body.classList.add("ready");
      requestDraw();
      drawIcons();
    }
    document.fonts.ready.then(show);
    setTimeout(show, 1800);
  }

  boot();
})();
