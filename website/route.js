// "How it works": the plane hops from step 1 to 2 to 3 once, when the section
// scrolls into view. Without JS, or with reduced motion, all steps simply show lit.
(function () {
  var wrap = document.querySelector('.route-wrap')
  if (!wrap || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  wrap.classList.add('anim')
  var seen = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return
    wrap.classList.add('go')
    seen.disconnect()
  }, { threshold: 0.6 })
  seen.observe(wrap)
})()
