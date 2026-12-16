{
  const button = document.querySelector('#install')
  const standalone = matchMedia('(display-mode: standalone)')
  let promptEvent
  function updateButton() {
    button.hidden = standalone.matches || navigator.standalone === true ||
      (!promptEvent && !matchMedia('(pointer: coarse)').matches)
  }
  updateButton()
  standalone.addEventListener('change', updateButton)
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    promptEvent = event
    updateButton()
  })
  window.addEventListener('appinstalled', () => { button.hidden = true })
  button.onclick = async () => {
    if (!promptEvent) return document.querySelector('#instructions').showModal()
    const request = promptEvent
    promptEvent = null
    await request.prompt()
    if ((await request.userChoice).outcome === 'dismissed') updateButton()
  }
}
