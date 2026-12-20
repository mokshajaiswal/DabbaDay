// Links a prototype to the board it sits on: the board sets its visual options, and Escape leaves full screen.
const VISUALS = {edge:['up', 'down', 'blur'], dates:['shown', 'hidden'], font:['figtree', 'instrument', 'onest', 'anek'], tiffins:['realistic', 'illustrated']}
addEventListener('message', event => {
  if(event.source !== parent || parent === window) return
  const set = document.documentElement.dataset
  for(const key in VISUALS){
    const value = event.data?.[key]
    if(!set[key] || set[key] === value || !VISUALS[key].includes(value)) continue
    set[key] = value
    if(key === 'dates') render({scroll:true}) // the row can't keep its place while it's hidden
    if(key === 'tiffins') redrawTiffins()
  }
})
addEventListener('keydown', event => {
  if(event.key === 'Escape' && parent !== window && !document.querySelector('dialog[open]')) parent.postMessage('close', '*')
}, true)
