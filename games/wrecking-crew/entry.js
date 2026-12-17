'use strict'
let runAlias='Player'
function cleanAlias(value){
  if(typeof value!=='string')return ''
  const name=value.normalize('NFC').trim().replace(/ +/g,' ')
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,15}$/u.test(name)?name:''
}
if(timeAttack&&!climbing){
  const gate=$('entry'),input=$('alias')
  try{input.value=cleanAlias(localStorage.getItem('wrecking.alias'))}catch{}
  gate.oncancel=e=>e.preventDefault()
  input.oninput=()=>input.setCustomValidity('')
  $('signup').onsubmit=e=>{
    e.preventDefault()
    const name=cleanAlias(input.value)
    if(!name){
      input.setCustomValidity('Start with a letter or number and use the characters listed below.')
      input.reportValidity()
      return
    }
    runAlias=name
    try{localStorage.setItem('wrecking.alias',name)}catch{}
    $('signup').hidden=true
    $('choices').hidden=false
    gate.setAttribute('aria-labelledby','modeTitle')
    $('startRace').focus()
  }
  $('startRace').onclick=()=>gate.close()
  gate.showModal()
  input.select()
}
