/* Muse glyph system. Colors and shapes sampled from the model boards. */
(function () {
  var BLUE = "#007EF6";
  var MIST = "#C6D2D8";
  var CREAM = "#F0EADE";
  var PAPER = "#DED8CC";
  var INK = "#121212";
  var WHITE = "#FCFCFC";

  var PALETTE = {
    blue: BLUE,
    mist: MIST,
    cream: CREAM,
    paper: PAPER,
    ink: INK,
    white: WHITE,
  };

  var CATEGORIES = [
    { id: "ember", name: "Ember", desc: "Blocks, dust and dots" },
    { id: "spark", name: "Spark", desc: "Asterisks" },
    { id: "glimmer", name: "Glimmer", desc: "Slashes and asterisks" },
    { id: "wonder", name: "Wonder", desc: "Circles and halftones" },
  ];

  function dots(pen, x, y, m, color, n, rFrac) {
    var rad = Math.max(0.6, m * rFrac);
    if (n <= 1) {
      pen.fillCircle(x + m / 2, y + m / 2, rad, color);
      return;
    }
    var inset = m * 0.18;
    var gap = (m - inset * 2) / (n - 1);
    var j, i;
    for (j = 0; j < n; j++) {
      for (i = 0; i < n; i++) {
        pen.fillCircle(x + inset + i * gap, y + inset + j * gap, rad, color);
      }
    }
  }

  function asterisk(pen, x, y, m, color, len, weight) {
    var cx = x + m / 2;
    var cy = y + m / 2;
    var L = m * len;
    var lines = [];
    var i, a;
    for (i = 0; i < 3; i++) {
      a = -Math.PI / 2 + i * (Math.PI / 3);
      lines.push([
        cx + Math.cos(a) * L, cy + Math.sin(a) * L,
        cx - Math.cos(a) * L, cy - Math.sin(a) * L
      ]);
    }
    pen.strokeLines(lines, color, Math.max(1, m * weight));
  }

  function slash(pen, x, y, m, color, len, weight) {
    var cx = x + m / 2;
    var cy = y + m / 2;
    var dx = m * len * 0.3;
    var dy = m * len * 0.46;
    pen.strokeLines([[cx - dx, cy + dy, cx + dx, cy - dy]], color, Math.max(1, m * weight));
  }

  function circle(pen, x, y, m, color, rad) {
    pen.fillCircle(x + m / 2, y + m / 2, Math.max(0.6, m * rad), color);
  }

  function ring(pen, x, y, m, color, rad, weight) {
    pen.strokeCircle(x + m / 2, y + m / 2, m * rad, color, Math.max(1, m * weight));
  }

  function tile(pen, x, y, m, color) {
    pen.fillRect(x, y, m, m, color);
  }

  function emberDust(pen, x, y, m) {
    dots(pen, x, y, m, WHITE, 5, 0.042);
    pen.fillCircle(x + m * 0.32, y + m * 0.7, Math.max(0.6, m * 0.055), BLUE);
    pen.fillCircle(x + m * 0.7, y + m * 0.36, Math.max(0.6, m * 0.04), BLUE);
  }

  function canvasPen(ctx) {
    return {
      opacity: 1,
      fillRect: function (x, y, w, h, color) {
        if (w <= 0 || h <= 0) return;
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      },
      fillCircle: function (cx, cy, r, color) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      strokeLines: function (lines, color, width) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        var i;
        for (i = 0; i < lines.length; i++) {
          ctx.moveTo(lines[i][0], lines[i][1]);
          ctx.lineTo(lines[i][2], lines[i][3]);
        }
        ctx.stroke();
        ctx.restore();
      },
      strokeCircle: function (cx, cy, r, color, width) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    };
  }

  function fmt(n) {
    return (Math.round(n * 100) / 100).toString();
  }

  function svgPen(parts) {
    return {
      opacity: 1,
      fillRect: function (x, y, w, h, color) {
        if (w <= 0 || h <= 0) return;
        parts.push("<rect x=\"" + fmt(x) + "\" y=\"" + fmt(y) + "\" width=\"" + fmt(w) + "\" height=\"" + fmt(h) + "\" fill=\"" + color + "\"" + fade(this.opacity, "fill") + "/>");
      },
      fillCircle: function (cx, cy, r, color) {
        parts.push("<circle cx=\"" + fmt(cx) + "\" cy=\"" + fmt(cy) + "\" r=\"" + fmt(r) + "\" fill=\"" + color + "\"" + fade(this.opacity, "fill") + "/>");
      },
      strokeLines: function (lines, color, width) {
        var d = "";
        var i;
        for (i = 0; i < lines.length; i++) {
          d += "M" + fmt(lines[i][0]) + " " + fmt(lines[i][1]) + "L" + fmt(lines[i][2]) + " " + fmt(lines[i][3]);
        }
        parts.push("<path d=\"" + d + "\" fill=\"none\" stroke=\"" + color + "\" stroke-width=\"" + fmt(width) + "\" stroke-linecap=\"round\"" + fade(this.opacity, "stroke") + "/>");
      },
      strokeCircle: function (cx, cy, r, color, width) {
        parts.push("<circle cx=\"" + fmt(cx) + "\" cy=\"" + fmt(cy) + "\" r=\"" + fmt(r) + "\" fill=\"none\" stroke=\"" + color + "\" stroke-width=\"" + fmt(width) + "\"" + fade(this.opacity, "stroke") + "/>");
      }
    };
  }

  function fade(opacity, kind) {
    if (opacity >= 0.999) return "";
    var name = kind === "stroke" ? "stroke-opacity" : "fill-opacity";
    return " " + name + "=\"" + fmt(opacity) + "\"";
  }

  /* level 0 is the heaviest mark, level 7 the lightest. */
  var DRAW = {
    ember: [
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); },
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); circle(pen, x, y, m, WHITE, 0.13); },
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); dots(pen, x, y, m, WHITE, 4, 0.06); },
      function (pen, x, y, m) { tile(pen, x, y, m, MIST); },
      function (pen, x, y, m) { tile(pen, x, y, m, CREAM); dots(pen, x, y, m, BLUE, 4, 0.055); },
      function (pen, x, y, m) { emberDust(pen, x, y, m); },
      function (pen, x, y, m) { dots(pen, x, y, m, BLUE, 5, 0.045); },
      function (pen, x, y, m) { circle(pen, x, y, m, BLUE, 0.07); },
    ],
    spark: [
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); asterisk(pen, x, y, m, WHITE, 0.34, 0.105); },
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); asterisk(pen, x, y, m, WHITE, 0.24, 0.085); },
      function (pen, x, y, m) { tile(pen, x, y, m, MIST); asterisk(pen, x, y, m, WHITE, 0.32, 0.095); },
      function (pen, x, y, m) { tile(pen, x, y, m, CREAM); asterisk(pen, x, y, m, BLUE, 0.3, 0.09); },
      function (pen, x, y, m) { asterisk(pen, x, y, m, BLUE, 0.38, 0.09); },
      function (pen, x, y, m) { asterisk(pen, x, y, m, BLUE, 0.28, 0.075); },
      function (pen, x, y, m) { asterisk(pen, x, y, m, BLUE, 0.18, 0.06); },
      function (pen, x, y, m) { asterisk(pen, x, y, m, BLUE, 0.1, 0.045); },
    ],
    glimmer: [
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); slash(pen, x, y, m, WHITE, 0.78, 0.12); },
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); asterisk(pen, x, y, m, WHITE, 0.3, 0.1); },
      function (pen, x, y, m) { tile(pen, x, y, m, MIST); slash(pen, x, y, m, WHITE, 0.72, 0.1); },
      function (pen, x, y, m) { tile(pen, x, y, m, CREAM); slash(pen, x, y, m, BLUE, 0.72, 0.09); },
      function (pen, x, y, m) { slash(pen, x, y, m, BLUE, 0.86, 0.1); },
      function (pen, x, y, m) { asterisk(pen, x, y, m, BLUE, 0.28, 0.08); },
      function (pen, x, y, m) { slash(pen, x, y, m, BLUE, 0.62, 0.055); },
      function (pen, x, y, m) { slash(pen, x, y, m, BLUE, 0.4, 0.035); },
    ],
    wonder: [
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); },
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); dots(pen, x, y, m, WHITE, 6, 0.032); },
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); circle(pen, x, y, m, WHITE, 0.22); },
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); ring(pen, x, y, m, WHITE, 0.26, 0.11); },
      function (pen, x, y, m) { tile(pen, x, y, m, BLUE); dots(pen, x, y, m, WHITE, 3, 0.09); },
      function (pen, x, y, m) { tile(pen, x, y, m, MIST); },
      function (pen, x, y, m) { tile(pen, x, y, m, CREAM); dots(pen, x, y, m, BLUE, 6, 0.03); },
      function (pen, x, y, m) { tile(pen, x, y, m, CREAM); circle(pen, x, y, m, BLUE, 0.2); },
    ],
  };

  function paintShapes(pen, w, h, category, level, field, scale, fusion, bare) {
    if (fusion == null) fusion = 0;
    var ground = field === "dark" ? INK : PAPER;
    var draw = DRAW[category][level];
    var m = Math.min(w, h) * scale;
    var ox = (w - m) / 2;
    var oy = (h - m) / 2;
    var veil = Math.pow(1 - fusion, 1.55);
    var mark = 1 - fusion * 0.7;

    if (!bare && veil > 0.02) {
      pen.opacity = veil;
      pen.fillRect(0, 0, w, Math.max(0, oy), ground);
      pen.fillRect(0, oy + m, w, Math.max(0, h - (oy + m)), ground);
      pen.fillRect(0, oy, Math.max(0, ox), m, ground);
      pen.fillRect(ox + m, oy, Math.max(0, w - (ox + m)), m, ground);
    }
    if (!draw) return;
    pen.opacity = mark;
    draw(pen, ox, oy, m);
    pen.opacity = 1;
  }

  function paintCell(ctx, w, h, category, level, field, scale, fusion, bare) {
    paintShapes(canvasPen(ctx), w, h, category, level, field, scale, fusion, bare);
  }

  function cellShapes(w, h, category, level, field, scale, fusion, bare) {
    var parts = [];
    paintShapes(svgPen(parts), w, h, category, level, field, scale, fusion, bare);
    return parts.join("");
  }

  function paintTextureShapes(pen, w, h, texture, category, tone, color, scale, fusion) {
    var darkness = 1 - tone;
    if (darkness < 0.08) return;
    var m = Math.min(w, h);
    var s = m * Math.max(0.45, scale);
    var ox = (w - s) / 2;
    var oy = (h - s) / 2;
    pen.opacity = 1;
    if (texture === "dots") {
      var mark = darkness * m * 0.96;
      if (mark < 1.4) return;
      var mx = (w - mark) / 2;
      var my = (h - mark) / 2;
      if (category === "spark") asterisk(pen, mx, my, mark, color, 0.46, 0.15);
      else if (category === "glimmer") {
        if (darkness > 0.45) slash(pen, mx, my, mark, color, 0.9, 0.16);
        else asterisk(pen, mx, my, mark, color, 0.42, 0.14);
      } else if (category === "wonder") circle(pen, mx, my, mark, color, 0.48);
      else if (darkness > 0.55) tile(pen, mx, my, mark * 0.9, color);
      else circle(pen, mx, my, mark, color, 0.42);
      return;
    }
    if (category === "spark") asterisk(pen, ox, oy, s, color, 0.16 + darkness * 0.24, 0.07 + darkness * 0.05);
    else if (category === "glimmer") slash(pen, ox, oy, s, color, 0.42 + darkness * 0.42, 0.045 + darkness * 0.08);
    else if (category === "wonder") {
      if (darkness > 0.62) dots(pen, ox, oy, s, color, 4, 0.045 + darkness * 0.02);
      else circle(pen, ox, oy, s, color, 0.08 + darkness * 0.2);
    } else if (darkness > 0.78) tile(pen, ox, oy, s * 0.92, color);
    else dots(pen, ox, oy, s, color, darkness > 0.4 ? 4 : 3, 0.035 + darkness * 0.03);
    pen.opacity = 1;
  }

  function paintTexture(ctx, w, h, texture, category, tone, color, scale, fusion) {
    paintTextureShapes(canvasPen(ctx), w, h, texture, category, tone, color, scale, fusion);
  }

  function textureShapes(w, h, texture, category, tone, color, scale, fusion) {
    var parts = [];
    paintTextureShapes(svgPen(parts), w, h, texture, category, tone, color, scale, fusion);
    return parts.join("");
  }

  window.MuseGlyphs = {
    PALETTE: PALETTE,
    CATEGORIES: CATEGORIES,
    paintCell: paintCell,
    cellShapes: cellShapes,
    paintTexture: paintTexture,
    textureShapes: textureShapes,
    LEVELS: 8,
  };
})();
