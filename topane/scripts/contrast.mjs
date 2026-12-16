// Checks every text and UI colour pair in both Floodlit modes against WCAG AA. Run: npm run contrast
const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255)
const lin = c => c <= 0.03928 ? c/12.92 : ((c+0.055)/1.055)**2.4
const L = h => { const [r,g,b] = hex(h).map(lin); return 0.2126*r+0.7152*g+0.0722*b }
const ratio = (a,b) => { const [x,y] = [L(a),L(b)].sort((p,q)=>q-p); return (x+0.05)/(y+0.05) }
const mix = (a, b, p) => '#' + hex(a).map((v,i)=>Math.round((v*p + hex(b)[i]*(1-p))*255).toString(16).padStart(2,'0')).join('')
const modes = {
  Night: { base:'#0B1220', panel:'#131D31', text:'#F1EFE6', muted:'#9AA6B8', border:'#6B7896', action:'#B5F23D', onAction:'#0B1220', success:'#4ADE80', waiting:'#FBBF24', error:'#FF7A7A', kit:'#2F6BDF', raised:'#1E2A44' },
  Day:   { base:'#F4F1EA', panel:'#FFFFFF', text:'#0B1220', muted:'#4B5870', border:'#6B7896', action:'#4D7C0F', onAction:'#FFFFFF', success:'#166534', waiting:'#92400E', error:'#B42318', kit:'#2F6BDF', raised:'#EAE6DC' },
}
let fails = 0
for (const [name, c] of Object.entries(modes)) {
  const turf = mix(c.success, c.panel, name==='Night'?0.14:0.12)
  // The main button before it can be used: 22% lime on panel, label 75% text on that.
  const actionOff = mix(c.action, c.panel, 0.22)
  const onActionOff = mix(c.text, actionOff, 0.75)
  const pairs = [
    ['text on base', c.text, c.base, 4.5], ['text on panel', c.text, c.panel, 4.5],
    ['muted on base', c.muted, c.base, 4.5], ['muted on panel', c.muted, c.panel, 4.5],
    ['button label on action', c.onAction, c.action, 4.5],
    ['success on base', c.success, c.base, 4.5], ['success on panel', c.success, c.panel, 4.5],
    ['waiting on base', c.waiting, c.base, 4.5], ['error on base', c.error, c.base, 4.5], ['error on panel', c.error, c.panel, 4.5],
    ['white on kit', '#FFFFFF', c.kit, 4.5], ['text on turf', c.text, turf, 4.5], ['muted on turf', c.muted, turf, 4.5],
    ['border on base (UI)', c.border, c.base, 3], ['border on panel (UI)', c.border, c.panel, 3],
    ['action on base (focus ring, UI)', c.action, c.base, 3], ['selected chip: base on text', c.base, c.text, 4.5],
    ['text on raised (chips, slots, secondary)', c.text, c.raised, 4.5], ['muted on raised', c.muted, c.raised, 4.5],
    ['label on disabled main button', onActionOff, actionOff, 4.5], ['kit bars on base (UI)', c.kit, c.base, 3],
    ['success icon on success tint (UI)', c.success, mix(c.success, c.base, 0.15), 3],
  ]
  for (const [label, fg, bg, need] of pairs) {
    const r = ratio(fg, bg); const ok = r >= need; if (!ok) fails++
    console.log(`${name.padEnd(6)} ${ok?'pass':'FAIL'} ${r.toFixed(2).padStart(5)}:1 (needs ${need}) ${label}`)
  }
}
console.log(fails ? `${fails} failing pairs` : 'All pairs pass')
