/* Motion for /kingdom-builders-2027. No libraries: a WebGL hero, a canvas globe, scroll reveals, goal count-up.
   The page is complete without this file. Visitors who prefer reduced motion get still versions,
   and the pause button in the hero stops everything that moves on its own. */
(function () {
  if (window.__kb27) return;
  window.__kb27 = true;

  var root = document.querySelector('.kb');
  if (!root) return;
  var $ = function (s, el) { return (el || root).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paused = still;
  var TAU = Math.PI * 2, RAD = Math.PI / 180;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* Runs draw(dt) each frame, only while the element is on screen and the tab is visible. */
  function loop(el, draw) {
    var on = false, id = 0, last = 0;
    function tick(t) {
      id = 0;
      if (!on || document.hidden) return;
      draw(Math.min(0.05, (t - last) / 1000 || 0.016));
      last = t;
      id = requestAnimationFrame(tick);
    }
    function wake() { if (on && !id && !document.hidden) { last = performance.now(); id = requestAnimationFrame(tick); } }
    new IntersectionObserver(function (es) { on = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(el);
    document.addEventListener('visibilitychange', wake);
  }

  /* Horizontal drag spins a globe; vertical swipes still scroll the page. */
  function drag(el, onMove) {
    var x = null, y = 0;
    el.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('a,button')) return;
      x = e.clientX; y = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      el.style.cursor = 'grabbing';
    });
    el.addEventListener('pointermove', function (e) {
      if (x === null) return;
      onMove(e.clientX - x, e.clientY - y);
      x = e.clientX; y = e.clientY;
    });
    var end = function () { x = null; el.style.cursor = ''; };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  function fit(cv, scale) {
    var w = cv.clientWidth, h = cv.clientHeight;
    var W = Math.round(w * scale), H = Math.round(h * scale);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    return { w: w, h: h };
  }

  /* ---------- Hero: sunrise, then a flight through the booklet's wire globe (WebGL) ----------
     Scrolling through .flight drives the camera: toward the globe, between its wires, then up into the night sky. */
  var SKY = [[0, '17405F'], [0.14, '1D4C6C'], [0.34, '2E6A84'], [0.45, '58929A'], [0.54, '88B0A4'], [0.59, 'B2BA9A'], [0.62, 'CD9E74'],
    [0.66, 'CE7C4C'], [0.73, 'C4683A'], [0.8, '9E4C2C'], [0.87, '5C342A'], [0.93, '262A36'], [1, '102A40']];
  function hex(c) { return 'vec3(' + [0, 2, 4].map(function (i) { return (parseInt(c.substr(i, 2), 16) / 255).toFixed(4); }).join(',') + ')'; }
  var HEAD = 'precision highp float;';
  var SHADERS = {
    sky: ['attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}',
      'varying vec2 v;uniform float lift,night,sun,aspect;uniform vec2 at;void main(){float t=1.-v.y-lift;vec3 c=' + hex('102A40') + ';' +
      'c=mix(c,' + hex(SKY[0][1]) + ',smoothstep(-.55,0.,t));' +
      SKY.slice(1).map(function (s, i) { return 'c=mix(c,' + hex(s[1]) + ',clamp((t-' + SKY[i][0].toFixed(3) + ')/' + (s[0] - SKY[i][0]).toFixed(3) + ',0.,1.));'; }).join('') +
      'vec2 d=(vec2(v.x,1.-v.y)-at-vec2(0.,lift))*vec2(aspect,1.);float r=dot(d,d);c=mix(c,vec3(.93,.52,.27),sun*.5*exp(-r*11.));c=mix(c,vec3(.98,.72,.47),sun*.42*exp(-r*46.));' +
      'gl_FragColor=vec4(mix(c,' + hex('102A40') + ',night),1.);}'],
    wire: ['attribute vec3 c,n;attribute vec2 k;uniform vec4 rot;uniform vec2 pitch,off,foc;uniform float dist,ring,rad;varying vec3 vn,ve;varying vec2 vk;varying float vz;' +
      'vec3 turn(vec3 q){float x=q.x*rot.x+q.z*rot.y,z=q.z*rot.x-q.x*rot.y;return vec3(x,q.y*rot.z-z*rot.w,q.y*rot.w+z*rot.z);}' +
      'void main(){vec3 o,m;if(ring>0.){o=vec3(c.xy*sqrt(1.-ring*ring),ring);m=n;}else{o=turn(c);m=turn(n);}vz=o.z;o+=m*rad;o.z-=dist;' +
      'vec3 e=vec3(o.x,o.y*pitch.x+o.z*pitch.y,o.z*pitch.x-o.y*pitch.y);vn=vec3(m.x,m.y*pitch.x+m.z*pitch.y,m.z*pitch.x-m.y*pitch.y);ve=e;vk=k;' +
      'float d=-e.z;gl_Position=vec4(e.xy*foc+off*d,d*1.002-.02,d);}',
      'uniform vec2 size,band;uniform float side,cut,fade,glow,time,near,amt;varying vec3 vn,ve;varying vec2 vk;varying float vz;' +
      'void main(){if(side*(vz-cut)<0.)discard;vec3 N=normalize(vn);float f=dot(N,normalize(-ve));if(f<=0.)discard;float y=1.-gl_FragCoord.y/size.y;float u=(y-band.x)/(band.y);' +
      'vec3 c=mix(' + hex('0A121A') + ',' + hex('1A303A') + ',smoothstep(-.3,0.,u));c=mix(c,' + hex('989C82') + ',smoothstep(0.,.2,u));c=mix(c,' + hex('ACA07A') + ',smoothstep(.2,.38,u));c=mix(c,' + hex('8E6846') + ',smoothstep(.38,.58,u));' +
      'float a=smoothstep(.06,.86,f)*(1.-smoothstep(.55,.92,u));' +
      'float up=clamp(N.y*.5+.5,0.,1.);c+=vec3(.5,.3,.16)*pow(1.-f,2.)*(1.-up)*(.5+glow)+vec3(.1,.17,.2)*pow(up,4.)*(1.-f)*.8;' +
      'float w=fract(vk.x*2.-time*.16+vk.y*.37);float s=exp(-(1.-w)*26.)+exp(-w*90.);c+=vec3(1.,.72,.42)*s*(.75+glow)*f;a=max(a,s*.8*f*amt);' +
      'gl_FragColor=vec4(c,a*fade*smoothstep(.04,near,-ve.z));}'],
    spark: ['attribute vec4 r;uniform vec2 foc,off;uniform float time,go,px,rise;varying float va;' +
      'void main(){float z=mod(r.z*5.-go,5.)+.12;vec3 q=vec3((r.x-.5)*6.5+sin(time*.25+r.w*40.)*.08,mod(r.y*5.+time*(.03+.05*r.w)-rise,5.)-2.5,-z);' +
      'gl_Position=vec4(q.xy*foc+off*z*.15,0.,z);gl_PointSize=clamp((.005+.014*r.w*r.w*r.w)*px/z,1.6,26.);va=smoothstep(.12,.6,z)*(1.-smoothstep(3.2,5.,z))*(.55+.45*sin(time*(.6+r.w)+r.x*50.));}',
      'uniform float amt;varying float va;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.86,.66,va*amt*pow(max(0.,1.-d),1.6));}']
  };

  function heroGlobe() {
    var flight = $('.flight'), hero = $('.hero'), cv = $('.hero canvas');
    var gl = cv && cv.getContext('webgl', { alpha: false, depth: false, antialias: true });
    if (!gl) return; // the still globe stays in place
    var mid = $('.mid', hero), foot = $('.foot', hero), year = $('.year', hero), tag = $('.tag', hero), acts = $('.acts', hero), labels = $('.top', hero);
    var one = $('h1 span', hero), two = $('h1 em', hero), hint = $('.hint', hero);

    var prog = {};
    for (var name in SHADERS) {
      var P = gl.createProgram();
      SHADERS[name].forEach(function (src, n) {
        var sh = gl.createShader(n ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        gl.shaderSource(sh, HEAD + src); gl.compileShader(sh); gl.attachShader(P, sh);
      });
      gl.linkProgram(P);
      if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return;
      var u = {}, count = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS), n;
      for (n = 0; n < count; n++) { var info = gl.getActiveUniform(P, n); u[info.name] = gl.getUniformLocation(P, info.name); }
      prog[name] = { p: P, u: u };
    }
    function set(g, values) {
      for (var key in values) { var v = values[key]; if (v.length) gl['uniform' + v.length + 'fv'](g.u[key], v); else gl.uniform1f(g.u[key], v); }
    }
    function buffer(data, kind) { var b = gl.createBuffer(); gl.bindBuffer(kind || gl.ARRAY_BUFFER, b); gl.bufferData(kind || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    function attribs(g, buf, list, stride) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      var offset = 0;
      list.forEach(function (it) { var l = gl.getAttribLocation(g.p, it[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, it[1], gl.FLOAT, false, stride * 4, offset * 4); offset += it[1]; });
    }

    // Tubes: the outer ring first, then 6 full meridians and 3 parallels
    var verts = [], idx = [], SEG = 128, SIDE = 10, i, j, k, id = 0;
    function tube(center, normal) {
      var base = verts.length / 8;
      for (i = 0; i <= SEG; i++) for (j = 0; j <= SIDE; j++) {
        var a = i / SEG * TAU, b = j / SIDE * TAU, c = center(a), o = normal(a), up = c.up, s = Math.sin(b), q = Math.cos(b);
        verts.push(c[0], c[1], c[2], o[0] * q + up[0] * s, o[1] * q + up[1] * s, o[2] * q + up[2] * s, i / SEG, id);
        if (i < SEG && j < SIDE) { k = base + i * (SIDE + 1) + j; idx.push(k, k + 1, k + SIDE + 1, k + 1, k + SIDE + 2, k + SIDE + 1); }
      }
      id++;
    }
    var flat = function (a) { var c = [Math.sin(a), Math.cos(a), 0]; c.up = [0, 0, 1]; return c; };
    tube(flat, flat);
    var RING = idx.length;
    for (var m = 0; m < 6; m++) (function (t) {
      var f = function (a) { var c = [Math.sin(a) * Math.sin(t), Math.cos(a), Math.sin(a) * Math.cos(t)]; c.up = [Math.cos(t), 0, -Math.sin(t)]; return c; };
      tube(f, f);
    })(m * Math.PI / 6);
    [24, -10, -44].forEach(function (lat) {
      var h = Math.sin(lat * RAD), r = Math.cos(lat * RAD);
      tube(function (a) { var c = [Math.sin(a) * r, h, Math.cos(a) * r]; c.up = [0, 1, 0]; return c; }, function (a) { return [Math.sin(a), 0, Math.cos(a)]; });
    });
    var vb = buffer(new Float32Array(verts)), ib = buffer(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER), quad = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    var SPARKS = 480, dust = [], seed = 7;
    for (i = 0; i < SPARKS * 4; i++) { seed = (seed * 16807) % 2147483647; dust.push(seed / 2147483647); }
    var sb = buffer(new Float32Array(dust));

    var CAM = 3.1, yaw = 0.26, spin = 0, tilt = 0.27, aim = 0.27, mx = 0, my = 0, px = 0, clock = 0, born = still ? 9 : 0, flown = 0, dead = false, pace = 0.016, frames = 0, detail = 1;
    var ramp = function (v, a, b) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
    var mix = function (a, b, t) { return a + (b - a) * t; };
    var tall = window.matchMedia('(min-height: 600px)');
    function mode() { root.classList.toggle('fly', !still && !dead && tall.matches); }
    hero.classList.add('live'); mode();
    if (tall.addEventListener) tall.addEventListener('change', mode);
    cv.addEventListener('webglcontextlost', function () { dead = true; hero.classList.remove('live'); mode(); place(0, 0, 0); });

    // Words and buttons travel with the camera. Transforms only, so nothing reflows.
    function place(p, w, h) {
      var split = ramp(p, 0.02, 0.36), out = 1 - ramp(p, 0.16, 0.34), stack = w <= 820;
      var shift = split * w * (stack ? 0.7 : 0.62), grow = 1 + split * 1.5;
      one.style.transform = p ? 'translate(' + -shift + 'px,' + -split * h * (stack ? 0.16 : 0.1) + 'px) scale(' + grow + ')' : '';
      two.style.transform = p ? 'translate(' + shift + 'px,' + split * h * (stack ? 0.02 : -0.1) + 'px) scale(' + grow + ')' : '';
      mid.style.opacity = p ? out : '';
      var gone = 1 - ramp(p, 0.015, 0.09);
      acts.style.opacity = labels.style.opacity = p ? gone : '';
      if (hint) hint.style.opacity = p ? gone : '';
      acts.style.visibility = gone < 0.02 ? 'hidden' : '';
      var y = ramp(p, 0.08, 0.42), leave = ramp(p, 0.56, 0.74), yh = year.offsetHeight, yw = yh * 1.55;
      var big = p ? Math.min(w * 0.86 / yw, h * 0.62 / yh) : 1, s = mix(1, big, y) * (1 + leave * 1.4);
      var yc = foot.offsetTop + year.offsetTop + yh / 2, to = h * 0.47;
      year.style.transform = p ? 'translateY(' + (to - yc) * y + 'px) scale(' + s + ')' : '';
      var tc = foot.offsetTop + tag.offsetTop + tag.offsetHeight / 2, ts = mix(1, stack ? 1.25 : 1.7, y);
      tag.style.transform = p ? 'translateY(' + (to + yh * big * 0.45 + 34 - tc) * y + 'px) scale(' + ts + ')' : '';
      year.style.opacity = tag.style.opacity = p ? 1 - ramp(p, 0.58, 0.7) : '';
    }

    function draw(dt) {
      var w = hero.clientWidth, h = hero.clientHeight;
      // Slower devices get a softer picture instead of a choppy one
      pace += (dt - pace) * 0.05;
      if (++frames > 60 && pace > 0.03 && detail > 0.5) { detail *= 0.75; frames = 0; }
      fit(cv, Math.min(w <= 820 ? 2 : 1.5, window.devicePixelRatio || 1) * detail);
      if (!paused) {
        clock += dt; born += dt;
        yaw += dt * 0.1 + spin * dt; spin *= Math.pow(0.12, dt);
        tilt += (aim - tilt) * Math.min(1, dt * 3); px += (mx - px) * Math.min(1, dt * 3);
      } else born = 9;
      var fly = root.classList.contains('fly'), run = fly ? flight.offsetHeight - h : 1;
      var want = fly ? clamp((window.scrollY - (flight.offsetTop - 0)) / run, 0, 1) : 0;
      flown += (want - flown) * (paused ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(want - flown) < 0.0004) flown = want;
      var p = flown;
      place(p, w, h);

      // Sunrise: the light and the globe come up together
      var up = 1 - Math.pow(1 - clamp(born / 3, 0, 1), 3), low = 1 - up;
      var small = w <= 820, q, R, top, line;
      if (small) { q = Math.max(w / 1080, h / 1920); R = 842 * q; top = h - 1090 * q; line = h - 770 * q; }
      else { q = Math.max(w / 2400, h / 1500); R = 1085 * q; top = h - 850 * q; line = h - 595 * q; }
      top = Math.max(top, mid.offsetTop + mid.offsetHeight + h * 0.03); // never behind the title
      line = Math.max(line, top + h * 0.12);
      var go = ramp(p, 0, 0.62), look = ramp(p, 0.5, 0.98), lift = low * 0.62 + look * 1.15;
      var dist = mix(CAM, 0.02, Math.pow(go, 0.8)), inside = 1 - ramp(dist, 0.9, 1.7);
      var focal = mix(R * Math.sqrt(1 - 1 / CAM / CAM) * CAM, Math.max(w * 0.62, h * 0.6), ramp(p, 0.05, 0.6));
      var Y = mix(top + R + low * h * 0.55, h * 0.5, ramp(p, 0, 0.42));
      var foc = [2 * focal / w, 2 * focal / h], off = [px * 0.03, 1 - 2 * Y / h], pitch = look * 1.25;
      var turn = yaw + px * 0.12 - low * 1.5 + go * 0.7;

      gl.viewport(0, 0, cv.width, cv.height);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      var g = prog.sky;
      gl.useProgram(g.p); attribs(g, quad, [['p', 2]], 2);
      set(g, { lift: lift, night: ramp(p, 0.8, 0.97), sun: up * (0.62 + go * 0.38), aspect: w / h, at: [0.5 + px * 0.05, 0.6] });
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      g = prog.wire;
      gl.useProgram(g.p); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      attribs(g, vb, [['c', 3], ['n', 3], ['k', 2]], 8);
      var gone = 1 - ramp(p, 0.8, 0.95), cut = 1 / Math.max(dist, 1.0001);
      set(g, { rot: [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)], pitch: [Math.cos(pitch), Math.sin(pitch)], off: off, foc: foc, dist: dist, rad: 0.028,
        size: [cv.width, cv.height], band: [line / h + lift, (h - line) / h * (1 + go * 0.8)], glow: go * 0.9, time: clock, near: mix(0.3, 0.55, go), amt: 1, ring: 0 });
      set(g, { side: -1, cut: cut, fade: gone * mix(0.27, 0.92, inside) });
      gl.drawElements(gl.TRIANGLES, idx.length - RING, gl.UNSIGNED_SHORT, RING * 2);
      if (dist > 1) {
        set(g, { side: 1, cut: cut, fade: gone * 0.97 });
        gl.drawElements(gl.TRIANGLES, idx.length - RING, gl.UNSIGNED_SHORT, RING * 2);
        // The outer ring sits on the horizon and dissolves as the camera arrives
        set(g, { side: 1, cut: -9, ring: cut, rad: 0.031, fade: 0.97 * ramp(dist, 1.25, 2.1), amt: 0 });
        gl.drawElements(gl.TRIANGLES, RING, gl.UNSIGNED_SHORT, 0);
      }

      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      g = prog.spark;
      gl.useProgram(g.p); attribs(g, sb, [['r', 4]], 4);
      set(g, { foc: [1.5 * h / w * (small ? 1.6 : 1), 1.5], off: off, time: clock, go: go * 5 + p * 2, rise: look * 2.2, px: cv.height, amt: up * mix(0.6, 1, go) });
      gl.drawArrays(gl.POINTS, 0, SPARKS);
    }

    if (!still) {
      // The title comes into focus as the sun rises
      var focus = function (el, delay, from) { if (el) el.animate([{ opacity: 0, filter: 'blur(22px)', scale: from, translate: '0 26px' }, { opacity: 1, filter: 'blur(0px)', scale: 1, translate: '0 0' }], { duration: 1700, delay: delay, easing: 'cubic-bezier(.16,.8,.2,1)', fill: 'backwards' }); };
      if (window.scrollY < 80) {
        focus(one, 150, 1.22); focus(two, 420, 1.22); focus(year, 1000, 1.5);
        [labels, tag, acts, hint].forEach(function (el, n) { if (el) el.animate([{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 900, delay: 1500 + n * 130, easing: 'ease-out', fill: 'backwards' }); });
      } else born = 9;
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || paused) return;
        mx = e.clientX / window.innerWidth * 2 - 1; aim = 0.27 + (e.clientY / window.innerHeight - 0.5) * 0.12;
      }, { passive: true });
    }
    loop(hero, draw);
    drag(hero, function (dx) { yaw += dx * 0.0024; if (!paused) spin = clamp(dx * 0.05, -1.6, 1.6); });
  }

  /* ---------- Earth: where Kingdom Builders is at work ---------- */
  var LAND = 'DCB48dsfyuS/H075kh+g7Gcf8t9OH3f0Nh/7CCYfyOfpHp/v4h5VJbAedfeNHsfqVx6d8jce7+UFHsXt5x0X4dUdm/XPHVIrtx3t6JsdP9yKHcPwhB16JkId6+soHT3fGB3C8xMdeCnVHOru0ByhJK4cwPapHHcskRzJH34cZN1vHOjxaxyfJ2YcttBTHPEaRRx1L0EcjNgzHBDtLhzHIiEcSzccHGLgDxzm9AocnSoGHLTT9BvvHecbczLiG4rb2htYutUbDvDRG8UlxBtKOsAbYOOvG5stqhuy1p4bN+uZG+0gjRtyNYkbiN58Gw3zeBvEKGwbSD1jGxUcXxssxVcbmjBTG7HZRxs17kMb7CM/GwLNNxtwOCsbVMAnGwv2IxvCKx8b2dQbG48KFxtGQA8bFB8LGyvIAxuYM/MaM/HvGuom7BoB0OQabjvgGoXk2BpTw9AawC7JGo4NxRpEQ8EaW+y9GhIiuhopy7IaljauGq3foxox9J8a6CmbGv/SmBq2CJQabT6JGlHGgRq+MX4a1dp2GkNGcxpa728aECVrGifOZBqVOV0aYhhZGnnBUhrnLE4a/dVKGrQLRxprQT8aOCA8Gk/JNRq9NDEa1N0uGooTJhpY8iMaDygfGiXRHBrcBhgakzwVGqrlERphGw4ad8QGGuUvAxr82P8Zsg78GWlE+BmA7fUZNyPxGU7M6hm7N+QZiRbgGZ+/2RkNK9YZJNTSGdsJzxmRP8gZXx7EGXbHvhnjMroZ+tu3GbERsxnIurAZfvCtGTUmqRlMz6YZAwWiGbk6nxnQ45wZhxmYGZ7ClRlU+JEZCy6OGSLXixnZDIcZkEKEGabrgRldIX0ZdMp3GeE1cxn43nAZrxRmGTMpYxlK0mAZAQhcGbg9VhmFHFIZnMVMGQoxSBkg2kUZ1w9CGY5FPxml7jsZWyQ4GXLNMhngOC4Z9+ErGa0XIRkyLB4ZSNUbGf8KGBm2QBEZhB8OGZrICBkINAEZ1RL4GFon9Rhx0PIYJwbuGN476xj15OgYrBrlGMLD3xgwL9sYR9jYGP4N1Ri0Q9IYy+zPGIIizBiZy8UYBje/GNQVthhYKrMYb9OwGCYJrRjcPqYYqh2jGMHGnRguMpoYRduXGPwQjhiAJYsYl86IGE4EhRgEOn8Y0hh7GOnBdRhWLXIYbdZvGCQMbBjbQWYYqCBjGL/JXRgtNVcY+hNOGH4oSxiV0UUYAz1CGBrmPxjQGzwY58Q2GFUwMxhr2TAYIg8qGPDtJxinIyQYvcwiGHQCHxgrOBkY+BYWGA/AEBh9Kw0YlNQKGEoKARjPHv4X5cf4F1Mz8xchEuoXpSbnF7zP5BdyBeEXKTveF0Dk2xf3GdgXDsPTF3su0BeS180XSQ3KF/9CxBfNIcEX5Mq8F1E2thcfFa0XoymrF7rSnxf1HJwXDMaXF3kxlBeQ2pEXRxCLFxTviRfLJIYX4s2DF5kDgBdQOX0XZuJ7Fx0YeBc0wXIXoSxvF7jVbRdvC2QX8x9hFwrJXBd4NFYXRRNOF8onSxfg0EkXlwZGF048QBcbGzgXoC81F7fYMxdtDioX8iIoFwjMIhd2Nx0XRBYUF8gqEhff0w8XlQkMF0w/BxcaHv8WnjL5FmwR8RbwJe8WB8/sFr4E5xaL4+QWQhncFsYt2Rbd1tYWlAzOFhghxhacNcEWahS5Fu4otxYF0q8WieasFkAcpBbEMKEW29mfFpIPlxYWJJQWLc2KFmgXghbtK38WA9V9FroKdRY+H3AWDP5tFsMzaBaQEmAWFSdeFivQWxbiBVYWsORTFmcaTBbrLkkWAthGFrgNPxY9IjIWjxUqFhMqKBYq0yUW4QgjFpc+IBau5x4WZR0WFukxExYA2xEWtxAJFjslBxZSzgQWCQT/Fdbi/RWNGPoVpMH1FREt8xUo1vAV3wvpFWMg4RXnNNwVtRPVFTko0hVQ0csV1OXIFYsbwRUQML4VJtm8Fd0OtBVhI7IVeMyoFbMWoRU4K54VTtScFQUKlBWKHo0VDjOLFSXciBXbEYEVYCZ+FXfPdxX743UVshltFTYuaxVN12gVBA1hFYghWBUj31UV2hROFV4pTBV10kkVLAhHFeI9RBX55kIVsBw7FTQxOBVL2jYVAhAvFYYkLBWdzSUVIeIjFdgXHBVcLBkVc9UXFSoLEBWuHwkVMzQGFUndBBUAE/0UhCf6FJvQ+BRSBvMUIOXxFNYa6hRbL+gUcdjlFCgO3hStItMU/hXMFIMqyRSa08cUUAnCFB7owBTVHbsUovy5FFkytxRw27QUJxGtFKslqxTCzqkUeASkFEbjohT9GJsUgS2YFJjWlhRPDI8U0yCLFKH/iBRXNYYUbt6EFCUUfRSpKHsUwNF4FHcHdhQtPXQUROZxFPsbaxR/MGgUltlmFE0PXxTRI1sUnwJWFGzhVBQjF00UpytLFL7USBR1CkQUQ+lCFPkeOxR+MzkUlNw2FEsSMBTQJi0U5s8rFJ0FJxRr5CQUIRoeFKYuGxS91xkUcw0SFPghDBR8NgkUk98HFEoVABTOKf4T5dL8E5sI+BNp5/UTIB3vE6Qx7BO72uoTchDkE/Yk3xPEA9sTkeLZE0gY0hPMLNAT49XNE5oLxxMeIMATojS+E7ndvBNwE7UT9CezEwvRsRPCBqwTj+WqE0YbpBPKL6IT4difE5gOmRMcI5QT6gGSE6E3kBO34I4TbhaHE/MqhRMJ1IMTwAl9E0QedhPJMnQT4NtyE5YRaxMbJmcT6ARjE7bjYBNtGVoT8S1YEwjXVhO+DE8TQyFLExAASRPHNUcT3t5EE5UUPhMZKTwTMNI6E+cHMxNrHC0T7zArEwbaKRO9DyITQSQeEw8DGhPc4RgTkxcRExcsDxMu1Q0T5QoJE7LpBxNpHwITN/4AE+0z/hIE3fwSuxL2Ej8n9BJW0PISDQbtEtrk6xKRGuUSFi/jEizY4RLjDdoSZyLWEjUB0hID4NASuRXKEj4qyBJU08USCwm/EpAduRIUMrcSK9u1EuEQrhJmJaoSMwSmEgHjpBK4GJ4SPC2cElPWmhIKDJQSjiCPElv/jRISNYsSKd6JEuATgxJkKIESe9F/EjIHexL/5XkSthtyEjowcBJR2W4SCA9oEowjZBJaAmASJ+FeEt4WWBJiK1YSedRUEjAKThK0HkcSOTNFEk/cQxIGEj0SiiY7EqHPORJYBTUSJuQzEtwZLRJhLisSd9cpEi4NIxKzIR8SgAAbEk7fGRIEFRMSiSkREqDSDxJWCAkS2xwCEl8xABJ22v4RLRD4EbEk9BF+A/ARTOLuEQMY6BGHLOYRntXkEVUL3hHZH9gRXTTWEXTdzhGvJ8wRxtDKEX0GxhFK5cQRARu+EYUvvBGc2LQR1yKwEaUBrBFy4KoRKRalEa0qoxHE06ERewmbEf8dlRGEMpMRmtuREVERixHWJYcRowSDEXHjgREnGXsRrC15EcPWcRH+IG0Ry/9pEZneZxFQFGIR1ChgEevRXhGhB1oRb+ZYESYcUhGqMFARwdlOEXgPSBH8I0QRygJAEZfhPhFOFzkR0is3EenUNRGgCi8RJB8pEagzJxG/3CURdhIfEfomHRER0BgRleQWEUwaEBHQLg4R59cGESIiAhHwAP4Qvd/9EHQV9xD5KfUQD9PzEMYI7RBKHecQzzHlEOba5BCcEN4QISXWELzi1BBzGM4Q9yzNEA7WxRBJIMEQFv+9EOTdthAfKLQQNtGsEHEbphD1L6UQDNmdEEcjlxDLN5UQ4uCUEJkWjhAdK4wQNNSKEOsJhBBvHoEQPf19EArcexDBEXUQRSZyEBMFbhDg42wQlxlmEBwuZBAy110QbSFZEDsAVRAJ304QRClMEFrSShARCEQQlhw/EBoxPRAx2jYQbCQuEAfiLBC+FycQQiwlEFnVIxAQCx0QlB8aEGH+FhAv3RQQ5hIOEGonDRCB0AsQOAYFELwaABBAL/4PV9j8Dw4O9g+SIvEPFjfvDy3g7Q/kFegPaCrmD3/T5A82Cd4Puh3ZDz8y1w9V29UPDBHQD5Alxw/iGMEPZy2/D33WvQ80DLgPuSC0D4b/sQ9U3qkPjyinD6bRoA/hG5sPZTCZD3zZlw8zD5IPtyOKD1LhiA8JF4MPjSuBD6TUfw9bCnoP3x52D639cw963HEPMRJrD7Umag/Mz2IPBxpbD6LXWQ9ZDVQP3SFND3jfSw8vFUYPsylED8rSQg+BCD0PBR03D4oxNQ+g2jQPVxAuD9wkJw934iUPLRggD7IsHg/J1RwPfwsXDwQgEw/R/hAPn90JD9onBw/x0AAPLBv5DsfY9w5+DvEOAiPqDp3g6A5UFuMO2CrhDu/T2g4qHtcO+PzTDsXb0Q58EcwOACbDDlIZvg7WLbwO7da6DqQMtQ4oIa4Ow96nDv8opQ4V0p4OUByXDuzZlQ6iD5AOJySJDsLhhw55F4IO/SuADhTVfw7KCnkOTx92Dhz+cg7q3HEOoRJrDiUnYw53Gl0O+y5cDhLYWg7JDVUOTSJRDhsBTw7RNk4O6N9MDp8VRw4jKkUOOtNDDvEIPg51HTkO+TE3DhDbNQ7HEDAOSyUtDhkEJw6dGCIOIi0hDjjWGg5zIBMOD94RDsUTDA5KKAoOYNEDDpwb/A032fsN7Q71DXIj8g0/Au8NDeHtDcQW6A1IK+YNX9TfDZoe2A013NYN7BHRDXAmyQ3CGcQNRi7CDV3XwA0UDbsNmCG4DWYAtg0cNrQNM9+zDeoUrQ1uKawNhdKlDcAcng1b2pwNEhCXDZYklA1kA48N6BeKDW0siA2D1YENvx9+DYz+fA1DNHoNWt15DRATdA2VJ2sN5xpkDYLYYw05Dl4NvSJaDYoBVw1Y4FUNDxZQDZMqTg2q00gN5R1BDYDbPw03EToNuyUyDQ0ZLQ2RLSsNqNYkDeMgIQ2x/x4Nft4cDTUUFw25KA8NCxwIDabZBg1dDwEN4iP+DK8C+QwzF/QMuCvyDM/U6wwKH+gM1/3lDKXc4wxcEt4M4CbWDDIa0Qy2Ls8MzdfJDAgixQzWAMIMo9/ADFoVuwzeKboM9dK4DKwIswwwHawMy9qrDIIQpgwGJaIM1AOdDFgYmAzcLJcM89WQDC4gjQz8/ooMyd2IDIATgwwFKHsMVht0DPLYcwyoDm4MLSNqDPoBZQx/FmAMAytfDBrUWAxVHlUMIv1SDPDbUAynEUsMKyZIDPkEQwx9GT4MAS48DBjXNgxTITMMIQAvDO7eLgylFCkMKSkmDPcHIQx7HBoMFtoYDM0PFAxRJBAMHwMLDKMXBwwoLAUMPtUDDPUK/gt5H/sLR/74CxXd9gvLEvELUCfuCx0G6QuiGuQLJi/jCz3Y4QvzDdwLeCLZC0UB1gsT4NQLyhXPC04qzAscCccLoB3EC238wQs7278L8hC6C3YltwtEBLILyBiuC0wtrAtj1qoLGgylC54gogts/50L8BOZC3QolQtCB5ELxhuKC2HZiQsYD4QLnCOAC2oCfAvuFncLcyt1C4nUdAtACm8LxR5sC5L9ZwsWEmILmyZfC2gFWgvtGVULcS5UC4jXUgs/DU0LwyFKC5AARQsVFUALmSk9C2cIOQvrHDULufsyC4baMQs9ECwLwSQpC48DJAsTGB8LlywdC67VHAtlCxcL6R8UC7f+Cgu/JwcLjQYCCxEb/Aqs2PsKYw72Cugi8wq1Ae8Kg+DuCjkW6Qq+KugK1dPmCosJ4QoQHt4K3fzZCmIR1QrmJdEKswTNCjgZyAq8LcYK09bFCooMwAoOIb0K3P+zCuQosAqyB6wKNhyoCgT7pQrR2aQKiA+fCgwknAraApcKXheSCuIrkQr51I8KsAqLCjQfiAoC/oMKhhJ+CgsnewrYBXYKXBpyCuEucAr412oKMyJnCgABXQoJKloK1ghVClsdUgoo/E4KrRBJCjElRgr/A0EKgxg9CgctOwoe1jkK1Qs1ClkgMgon/ygKLyglCv0GIQqBGx0KT/oaChzZGQrTDhQKVyMRCiUCDAqpFggKLisGCkTUBQr7CQAKfx79CU39+AnREfQJVibwCSMF7AmoGecJLC7mCUPX5An5DN8JfiHcCUsA0wlUKdAJIgjLCaYcyAlz+8QJ+A+/CXwkvAlKA7MJUiywCSALqwmkH6gJcv6jCfYSnwl6J5wJSAaXCcwakglRL5EJZ9iLCaIiiAlwAYMJ9BV+CXkqewlGCXcJyx10CZj8bwkcEWsJoSVnCW4EXgl3LV0JjtZbCUUMVwnJIFQJlv9PCRsUSgmfKEcJbQdDCfEbQAm/+j0JjNk7CUMPNwnHIzQJlQIqCZ0rJwlrCiMJ7x4gCb39GwlBEhcJxSYUCZMFCQmy1wcJaQ0DCe4hAAm7APsIPxX3CMQp9AiRCO8IFh3sCOP76AhoEOMI7CTgCLkD1wjCLNQIkAvPCBQgzAji/sgIZhPDCOonwAi4BrwIPBu5CAr6tgjX2LAIEiOtCOABqgit4KgIZBajCOgqoAi2CZwIOh6ZCAj9lAiMEZAIESaNCN4Eggj+1oEItAx8CDkheQgGAHUIixRwCA8pbQjcB2kIYRxmCC77YQizD10INyRaCAUDVwjS4U4I2wpJCF8fRggt/kMI+txCCLESPQg1JzoIAwYwCCLYLgjZDScIKwEiCK8VGwgBCRYIhR0TCFP8DwjXEAoIXCUHCCkE/Af/C/cHhCD0B1H/8AfWE+sHWijoBygH4Qd5+t4HR9nVB1ACyQcmCsQHqh7BB3j9vQf8EbkHgCa2B04Fswcb5KsHbdeqByQNogd2AJ4H+hSWB0wIkgfRHI8HnvuLByIQhgenJIMHdAN3B0sLcwfPH3AHnP5tB2rdbAchE2cHpSdkB3MGXQfF+VoHkthYB0kOUQebAU0HHxZIB6MqRQdxCUEH9R0+B8P8OQdHETUHyyUyB5kELwdn4yYHbwwfB8H/GgdFFBYHyigTB5cHDAfp+gkHt9kAB78C9AaWCvAGGh/tBuj96ga13OgGbBLkBvAm4Qa+BdUGlA3OBuYAygZqFcIGvAi+BkAduwYO/LgG29q3BpIQsgYXJa8G5AOkBroLnAYM/5gGkROUBhUokQbiBokGNPqFBrkOfgYLAnIG4QluBmUeawYz/WgGANxmBrcRYgY7Jl8GCQVTBt8MTAYxAEMGOilBBgcIOQZZ+zYGJ9ouBi8DIgYFCxsGV/4YBiXdFgbcEhIGYCcPBi4GCAZ/+QYGNi8EBgQO/AVWAfQFXirxBSwJ7AWwHeoFfvzlBQIR3gVUBNIFKgzLBXz/yAVK3sIFhSjABVIHuAWk+rQFKA+tBXoCoQVRCp0F1R6aBaL9lwVw3JYFJxKRBasmjwV5BYMFTw18BaEAcwWpKXAFdwhpBcn7ZQVNEF4FnwNSBXULSwXH/kgFld1CBdAnPwWdBjgF7/k0BXQOLQXFASEFnAkdBSAeGgXu/BYFchEPBcQEAwWaDPwE7P/5BLne8wT0KPAEwgfpBBT75QSYD94E6gLSBMAKywQS/sAE6AW0BL8NrQQRAaUEGSqiBOcImwQ5/I8EDwSEBOULfQQ3/3gEuxN0BEAocQQNB2oEX/ppBBYwZgTjDl8ENQJTBAsKTwSQHkwEXf1BBDQFPgQB5DUECg0uBFwALAQp3yYEZCkjBDIIIAT/5hwEhPsYBAgQEQRaAwUEMAv+A4L++gMGE/MDWAbwAybl5wMuDuADgAHVA1cJ0QPbHc4DqPzKAy0RwgN/BMADTOO3A1UMsAOn/6UDfQeiA0vmngPP+pkDUw+SA6UCjwNz4YcDewqAA839fANREncD1iZ1A6MFcgNx5GkDeg1iA8sAXwOZ31cDoghUA2/nUAP0+0wDeBBFA8oDQgOX4jkDoAsyA/L+LgN2EycDyAYkA5blHgPRLxwDng4VA/ABCQPGCQYDlOgCAxj9/gKdEfcC7gT0Arzj7ALFDOUCFwDZAu0H1wK65tICP/vRAvUwzgLDD8cCFQPEAuLhvALrCrgCbx+1Aj3+sQLBEqwCRiepAhMGpwLh5J4C6Q2XAjsBjAIRCYkC3+eFAmP8gQLoEHoCOgR3AgfjbgIQDGcCYv9cAjgHWQIF5lECDg9KAmACPwI2CjwCBOk4Aoj9MwIMEiwCXgUqAizkJAJnLiECNA0PAl0IDAIq5wQCMxD9AYUD+gFS4vEBWwvvASjq4gG1J98BgwbcAVHl1AFZDsIBgQm/AU/ouwHT/LcBVxGyAdwlsAGpBK0Bd+OnAbItpAGADKIBTeuSAagHjwF15ocBfg91AaYKcgF06WIBzgVgAZzkVwGkDUUBzAhCAZrnOgGjEDMB9AMwAcLiKgH9LCgBywslAZjqGAElKBYB8wYTAcDlCgHJDvgA8Qn1AL/o7QDHEekATCbmABkF4wDn49sA7wzYAL3ryQAXCMYA5ea9AO4PtAAN4q4ASCyrABYLqADj6ZwAcCeZAD4GlgAL5Y4AFA58ADwJeQAK6HEAEhFqAGQEZwAy42EAbS1eADoMXAAI60wAYwdJADDmRABrMEEAOQ83AFjhMgCTKy8AYQosAC7pHQCJBRoAV+QRAF8NDwAt7P//hwj9/1Xn9P9dEO3/rwPq/33i5f+4LOL/hgvf/1Pq0//gJ9D/rgbN/3vlxf+EDsL/Ue27/6Pgtf/eKrL/rAmw/3rooP/UBJ3/ouOV/6oMkv9464P/0geA/6DmeP+pD27/yOFo/wMsZv/RCmP/nuld/9kzU//5BVH/xuRL/wEvSP/PDUX/new2//cIM//F5yT/HwQh/+3iG/8oLRn/9QsW/8PqCf9QKAb/HQcE/+vl+/70Dvj+we3x/hPh7P5OK+n+HArm/uno1/5EBdT+EeTM/hoNyf7o68P+Iza6/kIIt/4Q57H+SzGs/ubupf444pz+QAuZ/g7qlP5JNIr+aQaH/jblgv5xL3/+Pw58/gztdv5HN3X+XuBs/mcJav406F7+C/Ba/o8EV/5d40/+ZQxM/jPrR/5uNUD+wCg9/o0HOv5b5i/+Me4p/mw4KP6D4R/+jAod/lnpEf4v8Q3+tAUM/mo7Cv6B5AX+vC4C/ooN//1X7Pr9kzbw/bII7f2A5+L9Vu/b/aji0v2wC8/9furA/dgGv/2PPL39puW1/a8Osv187az9tzer/c7gov3XCaD9pOiU/XrwkP3/BI/9tjqN/czjhf3VDIL9o+tz/f0HcP3L5mX9oe5f/dw4Xv3z4VX9+wpS/cnpR/2f8UP9IwZA/fHkOP36DTX9x+wv/QI3KP1UKiX9Igki/e/nF/3G7xD9F+MI/SAMBf3u6vX8SAfy/Bbm6vweD+f87O3i/Cc44Pw+4dv8eSvY/EYK1fwU6cr86vDF/G8Fw/w85Lr8RQ23/BLsqPxtCKX8Ouef/HYxmvwR75T8TDmS/GPiivxrC4f8Oep8/A/yePyTBnX8YeVs/GkOafw37Vr8kglX/F/oTPw18EX8h+M8/JAMOfxd6yr8uAcn/IbmHvyODxv8XO4U/K7hDPy2Cgn8hOn++1rx+fveBff7rOTu+7UN6/uC7Nz73QjZ+6rnzfuA78b70uK++9sLu/up6qv7Aweo+9HloPvZDp37p+2N+wEKivvP6H/7pfB4+/fjb/sADWz7zetd+ygIWvv15k77zO5H+x3iP/smCzz79Ok2+y80LPtOBin7HOUh+yQOHvvy7A77TAkL+xroAPvw7/n6QuPw+ksM7foY6+f6UzXd+nMH2vpA5tL6SQ/P+hfuv/pxCrz6P+m3+nozrfqZBar6Z+Sh+m8Nnvo97I76mAiL+mXnhvqgMYD6O+95+o3icPqWC236Y+pn+p80ZfpsE136vgZa+ozlUvqUDk/6Yu1J+p03P/q8CTz6iug2+sUyMfpg8Cz65AQp+rLjIfq7DB76iOsO+uMHC/qw5gX66zAC+rkP//mG7u/54Qrs+a/p5/nqM+T5txLc+QkG2vnX5NH53w3O+a3svvkHCbv51ee1+RAyr/mr75/5Bgyd+dPql/kONYz5LgeK+fvlgfkED3750u14+Q04bvksCmv5+uhl+TUzYvkCElv5VAVY+SLkT/kqDUz5+OtG+TM2PPlSCDn5IOcz+VsxLvn27h35UQsa+R7qFflZNBL5JxMK+XkGB/lG5f/4Tw78+B3t9vhYN+v4dwnp+EXo4/iAMuD4TRHd+Bvwzfh1DMr4Q+vE+H41ufieB7b4a+ax+KYwq/hB7qX4fDia+JwKl/hp6ZL4pTOP+HISh/jEBYT4kuR7+JoNePho7HL4ozZo+MIIZfiQ51/4yzFZ+GbvU/ihOUn4wQtG+I7qQPjJNDb46QYz+LblLfjxLyf4jO0h+Mg3FvjnCRP4tegN+PAyCvi9Efr3GC739+UM9Pez6+737jXk9w0I4ffb5tv3FjHV97Huz/fsOMT3DAvD98JAwffZ6bv3FDSx9zQGrvcB5aj3PC+i99jsnPcTN5H3MgmO9wDoiPc7MoX3CBGC99bvfPcROnX3Yy1y9zAMb/f+6mn3OTVe91gHW/cm5lX3YTBP9/ztSfc3OD73Vwo79yTpNfdfMzL3LRIi94guH/dVDRz3I+wV9142C/d9CAj3S+cC94Yx9vZcOe72rizr9nsL6PZJ6uL2hDTX9qQG1PZx5c72rC/I9kftwvaCN7f2ogm09m/orvarMqv2eBGi9oE6mvbTLZf2oAyU9m7rjvapNYP2yAeA9pbmevbRMG72pzhj9scKYPaU6Vr2zzNP9u8FTPa85Eb29y4/9pLsOfbONi727Qgr9rvnJfb2MRn2zDkR9h4tDvbrCwv2ueoF9vQ0+vUTB/f14eXx9Rww5PXyN9n1EgrW9d/o0PUaM8P18Tq89UIutfXe66/1GTak9TgIofUG55v1QTGO9Rc5h/VpLIP1NguA9QTqevU/NG/1XgZs9SzlZvVnL1/1Au1Z9T03TvVdCUv1KuhF9WUyOPU8OjD1ji0t9VsMKvUp6yT1ZDUY9YMHFfVR5g/1jDAC9WI49/SBCvT0T+nu9Ioz4fRgO9/0d+TZ9LIu0/RN7Mz0iDbB9KgIvvR157j0sTGr9Ic5oPSmC5z0dOqW9K80i/TOBoj0nOWB9NcvdPStN2n0zQlm9JroX/TVMlL0qzpK9P0tRPSY6z701DUy9PMHL/TB5ij0/DAc9NI4EPTxCg30v+kG9Poz+PPn5PHzIi/k8/g22fMYCdbz5efP8yAywvP3ObrzSC2z8+TqrfMfNaHzPgee8wzml/NHMIrzHTh/8zwKe/MK6WjzGztm8zLkX/NtLlLzQzZG82MIQ/Mw5y/zQjkg8y/qC/NX5QTzki/28mg36/KHCefyVejT8mY6y/K4LbLyrgeu8nvmmvKNOIvyeul18qLkYPKzNlHyoOc88rE5F/LH5QLy2Dfy8cXo3PHt47jx6+aj8f04fPES5WfxIzdX8RDoQvEhOhvxNuYP8fZEBvFION7wXeS58Fvne/CB5T3wqOMX8KbmAPC3ONfvzeTK74xDmu/cOXDv8eUw7xjkIu/XQsXuPOWD7mPjde4iQhbuh+TR7a7ipu2s5WDt0+Pt7PfkpOwe4yzsQuRj643j4uqy5A==';
  function earth() {
    var box = $('.earth'), cv = $('.earth canvas');
    var cx = cv && cv.getContext('2d');
    if (!cx) return;
    var raw = atob(LAND), buf = new Uint8Array(raw.length), i;
    for (i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
    var ll = new Int16Array(buf.buffer);
    var vec = function (lat, lon) { lat *= RAD; lon *= RAD; return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]; };
    var dots = [];
    for (i = 0; i < ll.length; i += 2) dots.push(vec(ll[i] / 100, ll[i + 1] / 100));

    var tabs = $$('.spot', box).map(function (el) {
      var b = $('button', el);
      return { el: el, btn: b, lat: +el.dataset.lat, lon: +el.dataset.lon, v: vec(+el.dataset.lat, +el.dataset.lon), glow: 0 };
    });
    var home = tabs[0];
    // Raised great-circle arcs from home to every other place
    tabs.slice(1).forEach(function (t) {
      var dot = clamp(home.v[0] * t.v[0] + home.v[1] * t.v[1] + home.v[2] * t.v[2], -1, 1), om = Math.acos(dot), j, s = Math.sin(om);
      for (t.arc = [], j = 0; j <= 60; j++) {
        var u = j / 60, A = Math.sin((1 - u) * om) / s, B = Math.sin(u * om) / s, up = 1 + Math.sin(u * Math.PI) * 0.075 * om;
        t.arc.push([(home.v[0] * A + t.v[0] * B) * up, (home.v[1] * A + t.v[1] * B) * up, (home.v[2] * A + t.v[2] * B) * up]);
      }
    });

    var on = 0, yaw = -home.lon * RAD + 0.9, tilt = 0.35, goY = 0, goT = 0, free = 0, clock = 0, wait = 0, touched = false;
    function pick(n, byHand) {
      on = n; wait = 0; free = 0; if (byHand) touched = true;
      tabs.forEach(function (t, m) { t.el.classList.toggle('on', m === n); t.btn.setAttribute('aria-expanded', m === n); $('.more', t.el).hidden = m !== n; });
      var y = -tabs[n].lon * RAD; // nearest way round
      goY = y + Math.round((yaw - y) / TAU) * TAU; goT = clamp(tabs[n].lat * RAD, -0.6, 0.6);
      if (still) { yaw = goY; tilt = goT; }
    }
    tabs.forEach(function (t, m) { t.btn.addEventListener('click', function () { pick(m, true); }); });
    box.classList.add('live');
    pick(0);

    function draw(dt) {
      var s = fit(cv, Math.min(2, window.devicePixelRatio || 1)), w = s.w, h = s.h, D = cv.width / w;
      var R = Math.min(w, h) * 0.42, X = w / 2, Y = h / 2;
      if (!paused) { clock += dt; wait += dt; if (!touched && wait > 6.5) pick((on + 1) % tabs.length); }
      if (free > 0) free -= dt;
      else { var e = still ? 1 : 1 - Math.pow(0.12, dt); yaw += (goY - yaw) * e; tilt += (goT - tilt) * e; }
      var cY = Math.cos(yaw), sY = Math.sin(yaw), cT = Math.cos(tilt), sT = Math.sin(tilt);
      var P = function (q) { var x = q[0] * cY + q[2] * sY, z = q[2] * cY - q[0] * sY; return [X + x * R, Y - (q[1] * cT - z * sT) * R, q[1] * sT + z * cT]; };

      cx.setTransform(D, 0, 0, D, 0, 0);
      cx.clearRect(0, 0, w, h);
      var g = cx.createLinearGradient(0, Y - R, 0, Y + R);
      g.addColorStop(0, 'rgba(70,134,152,.34)'); g.addColorStop(0.55, 'rgba(24,64,92,.5)'); g.addColorStop(1, 'rgba(201,112,58,.5)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(X, Y, R, 0, TAU); cx.fill();
      cx.strokeStyle = 'rgba(241,235,217,.4)'; cx.lineWidth = 1; cx.stroke();

      var size = Math.max(1.05, R / 190), k, p, near = new Path2D(), far = new Path2D();
      for (k = 0; k < dots.length; k++) {
        p = P(dots[k]);
        var rad = size * (p[2] > 0 ? 0.62 + 0.5 * p[2] : 0.6), path = p[2] > 0 ? near : far;
        path.moveTo(p[0] + rad, p[1]); path.arc(p[0], p[1], rad, 0, TAU);
      }
      cx.fillStyle = 'rgba(241,235,217,.13)'; cx.fill(far);
      cx.fillStyle = 'rgba(241,235,217,.86)'; cx.fill(near);

      tabs.forEach(function (t, m) {
        var hot = m === on, q;
        t.glow += ((hot ? 1 : 0) - t.glow) * (still ? 1 : Math.min(1, dt * 5));
        if (t.arc) {
          // Behind the globe an arc is hidden; just past the edge it fades away
          var shown = function (a) { return a[2] >= 0 ? 1 : Math.hypot(a[0] - X, a[1] - Y) < R ? 0 : clamp(1 + a[2] * 10, 0, 1); };
          cx.lineWidth = 1.2 + 1.2 * t.glow;
          var line = t.arc.map(P), alpha = 0.38 + 0.6 * t.glow, n = 0, v;
          while (n < line.length - 1) { // one stroke per run of equal opacity
            v = shown(line[n]); cx.beginPath(); cx.moveTo(line[n][0], line[n][1]);
            do { n++; cx.lineTo(line[n][0], line[n][1]); } while (n < line.length - 1 && shown(line[n]) === v);
            if (v) { cx.strokeStyle = 'rgba(245,196,156,' + alpha * v + ')'; cx.stroke(); }
          }
          if (!still) {
            q = P(t.arc[Math.floor(((clock * 0.24 + m * 0.3) % 1) * 60)]);
            if (shown(q)) { cx.fillStyle = 'rgba(255,255,255,' + shown(q) + ')'; cx.beginPath(); cx.arc(q[0], q[1], 2.4, 0, TAU); cx.fill(); }
          }
        }
      });
      tabs.forEach(function (t) {
        var q = P(t.v);
        if (q[2] < 0.02) return;
        var beat = still ? 0.4 : (clock * 0.55) % 1;
        cx.strokeStyle = 'rgba(245,196,156,' + (1 - beat) * t.glow + ')'; cx.lineWidth = 1.5;
        cx.beginPath(); cx.arc(q[0], q[1], 7 + beat * 20, 0, TAU); cx.stroke();
        cx.fillStyle = '#102A40'; cx.beginPath(); cx.arc(q[0], q[1], 6.5 + 2 * t.glow, 0, TAU); cx.fill();
        cx.fillStyle = '#F39A5B'; cx.beginPath(); cx.arc(q[0], q[1], 4.5 + 2 * t.glow, 0, TAU); cx.fill();
      });
    }
    loop(cv, draw);
    drag(cv, function (dx, dy) { yaw += dx * 0.0062; tilt = clamp(tilt + dy * 0.004, -0.9, 0.9); free = 5; touched = true; });
  }

  /* ---------- Scroll: reveals, the verse, the goal ---------- */
  function reveals() {
    if (still || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    var ease = 'cubic-bezier(.2,.7,.2,1)', fold = window.innerHeight * 0.92;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e, n) {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) return; // still below; anything already passed is shown
        io.unobserve(e.target);
        var pic = e.target.matches('img, .pic');
        e.target.style.opacity = '';
        if (paused) return;
        e.target.animate(pic
          ? [{ clipPath: 'inset(14% 10% 14% 10%)', transform: 'scale(1.07)', opacity: 0 }, { clipPath: 'inset(0)', transform: 'none', opacity: 1 }]
          : [{ transform: 'translateY(34px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: pic ? 1150 : 850, delay: Math.min(n, 4) * 80, easing: ease, fill: 'backwards' });
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.wrap h2, .wrap img, .wrap .pic, .feature > h3, .feature > .label, .three > div, .steps > li, .area, .index > div, .soon h3, .side > div, .pull, .dates > div, .block, .mission .lead, .shots .lead, .cols > p').forEach(function (el) {
      if (el.closest('.area') && el.tagName === 'IMG') return;
      if (el.getBoundingClientRect().top < fold) return;
      el.style.opacity = 0; io.observe(el);
    });

    // The verse lights up word by word as it is scrolled through
    var verse = $('.verse blockquote'), words = $$('span', verse), ask = false;
    function read() {
      ask = false;
      var r = verse.getBoundingClientRect(), vh = window.innerHeight;
      var t = clamp((vh * 0.88 - r.top) / (vh * 0.28 + r.height), 0, 1) * (words.length + 3);
      words.forEach(function (w, n) { w.style.opacity = 0.24 + 0.76 * clamp((t - n) / 3, 0, 1); });
    }
    window.addEventListener('scroll', function () { if (!ask) { ask = true; requestAnimationFrame(read); } }, { passive: true });
    read();

    // $325,000 counts up once
    var sum = $('.sum'), node = sum.firstChild, full = node.nodeValue, to = +full.replace(/\D/g, '');
    if (sum.getBoundingClientRect().top > fold) new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return;
      o.disconnect(); if (paused) return;
      var t0 = performance.now();
      (function step(t) {
        var u = clamp((t - t0) / 1700, 0, 1), v = Math.round(to * (1 - Math.pow(1 - u, 4)) / 100) * 100;
        node.nodeValue = u < 1 ? '$' + v.toLocaleString('en-US') : full;
        if (u < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 0.6 }).observe(sum);
  }

  var btn = $('.motion');
  function setPaused(p) {
    paused = p;
    root.classList.toggle('paused', p);
    btn.setAttribute('aria-pressed', p);
    btn.setAttribute('aria-label', p ? 'Play motion' : 'Pause motion');
  }
  if (!still) { btn.classList.add('ready'); btn.addEventListener('click', function () { setPaused(!paused); }); }

  heroGlobe(); earth(); reveals();
})();
