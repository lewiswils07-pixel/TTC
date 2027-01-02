// Phone menu (top right): close it after tapping a link, tapping elsewhere or pressing Escape.
document.querySelectorAll('details.menu').forEach(function (menu) {
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) menu.open = false
  })
  document.addEventListener('click', function (e) {
    if (menu.open && !menu.contains(e.target)) menu.open = false
  })
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false
      menu.querySelector('summary').focus()
    }
  })
})
