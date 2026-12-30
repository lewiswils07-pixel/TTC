// Waiting-list form. Saves first name + email to the Supabase "waitlist"
// table (supabase/migrations/20261004000000_waitlist.sql). The key below is
// the public "anon" key and is meant to be in the browser: row-level security
// only lets it add a row, never read the list. Never put the service_role key here.
(function () {
  var URL = 'https://uibywuqdbkubqqumwzuw.supabase.co'
  var ANON_KEY =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpYnl3dXFkYmt1YnFxdW13enV3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0MDc4NDEsImV4cCI6MjEwNTk4Mzg0MX0.RaXfnoFr48-9CD0dvuQBLDlEb4un3a-Fyo5eVDa784k'
  var EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

  var form = document.querySelector('.join-form')
  if (!form) return
  var success = document.querySelector('.success')
  var error = form.querySelector('.form-error')
  var button = form.querySelector('button[type="submit"]')

  function showError(text) {
    error.textContent = text
    error.hidden = false
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault()
    if (form.website.value) return // spam trap
    var name = form.first_name.value.trim()
    var email = form.email.value.trim()
    if (!name) return showError('Please add your first name.')
    if (!EMAIL.test(email)) return showError('Please check your email address.')
    error.hidden = true
    button.disabled = true
    button.textContent = 'Joining…'
    fetch(URL + '/rest/v1/waitlist', {
      method: 'POST',
      headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + ANON_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ first_name: name, email: email, source: 'website' }),
    })
      .then(function (res) {
        // 409 = already on the list: treat as success so we never reveal who has joined.
        if (!res.ok && res.status !== 409) throw new Error('waitlist ' + res.status)
        form.hidden = true
        success.hidden = false
        success.setAttribute('tabindex', '-1')
        success.focus()
      })
      .catch(function () {
        showError("Sorry, that didn't go through. Please try again in a moment.")
      })
      .then(function () {
        button.disabled = false
        button.textContent = 'Join the waiting list'
      })
  })
})()
