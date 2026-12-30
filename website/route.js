// "How it works": a curved flight path through the three step numbers. The plane
// follows the page as you scroll, forwards and back, and grows a little at the top
// of each arc (with its shadow shrinking) so the route feels 3D. Numbers light up
// as the plane reaches them. With reduced motion the plane rests at step 3.
(function () {
  var wrap = document.querySelector('.route-wrap')
  if (!wrap) return
  var svg = wrap.querySelector('.route')
  var trail = svg.querySelector('.trail')
  var shadow = svg.querySelector('.shadow')
  var plane = wrap.querySelector('.plane')
  var nums = wrap.querySelectorAll('.num')
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var pts = []
  var stops = []
  var len = 0
  var vertical = false
  var queued = false

  function centre(el, box) {
    var r = el.getBoundingClientRect()
    return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]
  }

  function layout() {
    var box = wrap.getBoundingClientRect()
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height)
    pts = Array.prototype.map.call(nums, function (n) { return centre(n, box) })
    vertical = pts[1][1] - pts[0][1] > 20
    var bulge = vertical ? 44 : -110
    var d = 'M' + pts[0][0] + ' ' + pts[0][1]
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1]
      var b = pts[i]
      var cx = (a[0] + b[0]) / 2 + (vertical ? bulge : 0)
      var cy = (a[1] + b[1]) / 2 + (vertical ? 0 : bulge)
      d += ' Q' + cx + ' ' + cy + ' ' + b[0] + ' ' + b[1]
    }
    trail.setAttribute('d', d)
    len = trail.getTotalLength()
    // Where along the path each number sits.
    stops = pts.map(function (p, i) {
      if (i === 0) return 0
      if (i === pts.length - 1) return len
      var best = 0
      var bestD = Infinity
      for (var s = 0; s <= len; s += 2) {
        var q = trail.getPointAtLength(s)
        var dd = (q.x - p[0]) * (q.x - p[0]) + (q.y - p[1]) * (q.y - p[1])
        if (dd < bestD) { bestD = dd; best = s }
      }
      return best
    })
    draw()
  }

  function progress() {
    if (still) return 1
    var r = wrap.getBoundingClientRect()
    var vh = window.innerHeight
    var p
    if (vertical) {
      // Keep the plane near the middle of the screen as you scroll down the steps.
      var first = r.top + pts[0][1]
      var last = r.top + pts[pts.length - 1][1]
      p = (vh * 0.55 - first) / (last - first)
    } else {
      p = (vh * 0.8 - r.top) / (vh * 0.45)
    }
    return Math.max(0, Math.min(1, p))
  }

  function draw() {
    queued = false
    if (!len) return
    var pos = progress() * len
    var pt = trail.getPointAtLength(pos)
    var ahead = trail.getPointAtLength(Math.min(len, pos + 1))
    var behind = trail.getPointAtLength(Math.max(0, pos - 1))
    var angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180 / Math.PI

    // Which leg of the trip the plane is on, and how far along it.
    var k = 0
    while (k < stops.length - 2 && pos > stops[k + 1]) k++
    var span = stops[k + 1] - stops[k] || 1
    var f = Math.max(0, Math.min(1, (pos - stops[k]) / span))
    var lift = Math.sin(Math.PI * f)
    var scale = 1 + lift * (vertical ? 0.25 : 0.55)

    var size = parseFloat(window.getComputedStyle(plane).width) || 28
    plane.style.transform = 'translate(' + (pt.x - size / 2) + 'px,' + (pt.y - size / 2) + 'px) rotate(' + (angle + 90) + 'deg) scale(' + scale + ')'

    // Shadow sits on the straight line between the two numbers.
    var a = pts[k]
    var b = pts[k + 1]
    shadow.setAttribute('cx', a[0] + (b[0] - a[0]) * f)
    shadow.setAttribute('cy', a[1] + (b[1] - a[1]) * f + (vertical ? 0 : 14))
    shadow.setAttribute('rx', 12 - lift * 5)
    shadow.style.opacity = (0.22 - lift * 0.14).toFixed(3)

    for (var i = 0; i < nums.length; i++) nums[i].classList.toggle('lit', pos >= stops[i] - 6)
  }

  function queue() {
    if (queued) return
    queued = true
    window.requestAnimationFrame(draw)
  }

  wrap.classList.add('anim')
  layout()
  window.addEventListener('resize', layout)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout)
  if (!still) window.addEventListener('scroll', queue, { passive: true })
})()
