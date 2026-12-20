// On a real phone a design fills the screen: the drawn clock and battery give way to the phone's own.
// Loaded before the page draws, so nothing jumps. Add ?phone to the address to see it on a computer.
{
  const root = document.documentElement, asked = new URLSearchParams(location.search)
  const visuals = {edge:['up', 'down', 'blur'], dates:['shown', 'hidden'], font:['figtree', 'instrument', 'onest', 'anek'], tiffins:['realistic', 'illustrated']}
  for(const key in visuals) if(root.dataset[key] && visuals[key].includes(asked.get(key))) root.dataset[key] = asked.get(key) // the board's choices
  if(self === top && (asked.has('phone') || matchMedia('(pointer:coarse) and (max-width:600px)').matches)){
    root.dataset.phone = ''
    // Where the browser allows it (Android, not iPhone), the first tap hides the browser's bars too.
    if(!matchMedia('(display-mode:standalone), (display-mode:fullscreen)').matches)
      addEventListener('click', () => root.requestFullscreen?.({navigationUI:'hide'}).catch(() => {}), {once:true, capture:true})
  }
}
