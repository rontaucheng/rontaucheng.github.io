/* Orthographic projection of the 24 permutations of (1, 2, 3, 4).
   The rows of the map below are orthonormal on the sum-zero subspace. */
(() => {
  'use strict';

  function permutations(values) {
    if (!values.length) return [[]];
    return values.flatMap(a => permutations(values.filter(b => a !== b)).map(t => [a, ...t]));
  }
  const tuples = permutations([1, 2, 3, 4]);
  const points = tuples.map(([a,b,c,d]) =>
    [(a+b-c-d)/2, (a-b+c-d)/2, (a-b-c+d)/2]);
  const dot = (p,q) => p[0]*q[0] + p[1]*q[1] + p[2]*q[2];
  const norm = p => p.map(x => x / Math.hypot(...p));
  const cross = ([a,b,c],[d,e,f]) => [b*f-c*e,c*d-a*f,a*e-b*d];

  // Six square faces and eight hexagons.
  const normals = [[1,0,0], [0,1,0], [0,0,1], [1,1,1], [1,1,-1], [1,-1,1], [-1,1,1]];
  const faces = normals.flatMap(n => [n, n.map(x => -x)]).map(v => {
    const normal = norm(v);
    const r = Math.max(...points.map(p => dot(normal,p)));
    const ids = points.map((_,i) => i).filter(i => Math.abs(dot(points[i],normal)-r) < .001);
    const u = norm(cross(normal, points[ids[0]])), w = cross(normal,u);
    const angle = i => Math.atan2(dot(points[i],w), dot(points[i],u));
    return {normal, ids:ids.sort((i,j) => angle(i)-angle(j))};
  });
  const edges = [];
  for (let a=0; a<24; a++) for (let b=a+1; b<24; b++) {
    if (dot(points[a],points[b]) === 4)
      edges.push({a,b, sides:faces.filter(f => f.ids.includes(a) && f.ids.includes(b))});
  }

  const initial = [-1.296, .485];
  const round = n => +n.toFixed(2);
  const xy = p => round(p[0])+','+round(p[1]);
  function render(yaw, pitch, highlight = false) {
    const sx = Math.sin(yaw), cx = Math.cos(yaw), sy = Math.sin(pitch), cy = Math.cos(pitch);
    const right = [-sx,cx,0], up = [-cx*sy,-sx*sy,cy], front = [cx*cy,sx*cy,sy];
    const project = p => [dot(p,right)*75, -dot(p,up)*75, dot(p,front)*75];
    const coords = points.map(project);
    const line = (a,b) => 'M'+xy(a)+'L'+xy(b);
    const visible = f => dot(f.normal, front) > 1e-7;
    const isFront = e => e.sides.some(visible);
    const verts = new Set(edges.filter(isFront).flatMap(e => [e.a,e.b]));

    let out = '';
    // Extend the three coordinate axes past the circumscribed sphere.
    out += '<g class="rulers">';
    for (const axis of normals.slice(0,3)) {
      const [x,y] = norm(project(axis).slice(0,2));
      if (!Number.isFinite(x)) continue;
      const length = 1 / Math.hypot(x/269, y/195);
      const end = s => [s*x*length,s*y*length];
      out += '<path d="'+line(end(-1), end(1))+'"/>';
      for (const s of [-1,1]) {
        const [a,b] = end(s);
        out += '<path class="tick" d="'+line([a-3,b],[a+3,b])+line([a,b-3],[a,b+3])+'"/>';
      }
    }
    out += '</g>';
    for (const f of faces.filter(visible)) {
      const [nx,ny,nz] = project(f.normal).map(t=>t/75);
      const tone = Math.max(.01, Math.min(.99,.405 + .42*nx + .55*ny - .10*nz));
      const poly = f.ids.map(i => xy(coords[i])).join(' ');
      const hatch = tone < .18 ? 0 : tone < .51 ? 1 : tone < .78 ? 2 : 3;
      out += '<polygon points="'+poly+'" fill="var(--face)" opacity="'+round(.055+tone*.56)+'"/>';
      out += '<polygon points="'+poly+'" fill="url(#h'+hatch+')" opacity="'+round(.31+tone*.60)+'"/>';
      if (tone > .70)
        out += '<polygon points="'+poly+'" fill="url(#h4)" opacity="'+round((tone-.70)*2.4)+'"/>';
    }

    // y = -2 in these coordinates means x₁ + x₃ = 3 in the original R⁴.
    const square = faces.find(f => f.normal[1] === -1);
    if (highlight) {
      const poly = square.ids.map(i => xy(coords[i])).join(' ');
      out += '<polygon points="'+poly+'" fill="var(--gold)" opacity="'+(visible(square) ? .83 : .34)+'"/>';
    }
    for (const side of [false,true]) {
      out += '<g class="'+(side ? 'near' : 'far')+'"><path d="';
      for (const e of edges.filter(e => isFront(e)===side)) out += line(coords[e.a],coords[e.b]);
      out += '"/>';
      for (const [i,p] of coords.entries()) {
        if (verts.has(i) !== side) continue;
        out += '<circle cx="'+round(p[0])+'" cy="'+round(p[1])+'" r="'+(side?3.9:2.7)+'"/>';
      }
      out += '</g>';
    }
    if (highlight) {
      const poly = square.ids.map(i => xy(coords[i])).join(' ');
      out += '<g class="selected"><polygon points="'+poly+'" fill="none" stroke-width="2.6"'+
        (visible(square) ? '' : ' stroke-dasharray="5 4"')+'/>';
      for (const i of square.ids) {
        const [x,y] = coords[i];
        out += '<circle cx="'+round(x)+'" cy="'+round(y)+'" r="4.8"/>';
      }
      out += '</g>';
    }
    // Choose supporting vertices on the silhouette, and label their true coordinates.
    out += '<g class="labels">';
    for (const dx of [-1,1]) for (const dy of [-1,1]) {
      const score = ([x,y,z]) => dx*x+.89*dy*y+.04*z;
      const i = coords.reduce((a,p,j) => score(p)>score(coords[a]) ? j : a,0);
      const [x,y] = coords[i];
      const left = Math.min(181,Math.max(117,Math.abs(x)+26))*dx;
      const base = Math.min(178,Math.abs(y)+24)*dy;
      out += '<path d="'+line([x+dx*5,y+dy*5],[left-dx*6,base])+'"/>';
      out += '<text x="'+round(left)+'" y="'+round(base+4.5)+'" text-anchor="'+(dx>0?'start':'end')+'">('+tuples[i].join(', ')+')</text>';
    }
    return out+'</g>';
  }

  // The static illustration is also usable when scripting is turned off.
  if (typeof document === 'undefined') {
    module.exports = {faces,edges,tuples,points,render,initial};
    return;
  }
  const figure = document.getElementById('polytope');
  const solid = figure.querySelector('#solid');
  const rotate = document.getElementById('rotate');
  const reset = document.getElementById('reset');
  const explain = document.getElementById('explain');
  const note = document.getElementById('facet');
  const controls = document.querySelector('.rotation');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let [yaw,pitch] = initial, drag, playing = false, frame, previous;
  function draw() {
    pitch = Math.min(1.56, Math.max(-1.56,pitch));
    solid.innerHTML = render(yaw,pitch,!note.hidden);
    reset.disabled = yaw === initial[0] && pitch === initial[1];
  }
  function animate(now) {
    if (previous) yaw += Math.min(50,now-previous)*.00033;
    previous = now;
    draw();
    frame = requestAnimationFrame(animate);
  }
  function play(next) {
    playing = next;
    cancelAnimationFrame(frame);
    previous = 0;
    rotate.setAttribute('aria-pressed',String(playing));
    rotate.querySelector('span').textContent = playing ? 'Pause' : 'Rotate';
    if (playing) frame = requestAnimationFrame(animate);
  }
  function restore() {
    play(false);
    [yaw,pitch] = initial;
    draw();
  }
  rotate.addEventListener('click',() => play(!playing));
  reset.addEventListener('click',restore);
  figure.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    play(false);
    drag = {x:e.clientX,y:e.clientY,id:e.pointerId};
    figure.setPointerCapture(e.pointerId);
    figure.classList.add('dragging');
  });
  figure.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const speed = 4.4/figure.clientWidth;
    yaw -= (e.clientX-drag.x)*speed;
    pitch += (e.clientY-drag.y)*speed;
    drag.x = e.clientX;
    drag.y = e.clientY;
    draw();
  });
  figure.addEventListener('lostpointercapture',() => {
    drag = null;
    figure.classList.remove('dragging');
  });
  figure.addEventListener('keydown', e => {
    if (e.key === 'Home') {e.preventDefault(); restore(); return;}
    const deltas = {ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};
    if (!Object.hasOwn(deltas,e.key)) return;
    e.preventDefault();
    play(false);
    yaw += deltas[e.key][0];
    pitch += deltas[e.key][1];
    draw();
  });
  document.addEventListener('visibilitychange',() => { if (document.hidden) play(false); });
  reducedMotion.addEventListener('change',() => play(false));
  function showNote(open) {
    note.hidden = !open;
    explain.setAttribute('aria-expanded',String(open));
    explain.title = open ? 'Close explanation' : 'Explore a square face';
    if (open) restore();
    else draw();
  }
  explain.addEventListener('click',() => showNote(note.hidden));
  document.getElementById('close-note').addEventListener('click',() => {
    showNote(false);
    explain.focus();
  });
  explain.hidden = false;
  controls.hidden = false;
  figure.setAttribute('tabindex','0');
  draw();
})();
