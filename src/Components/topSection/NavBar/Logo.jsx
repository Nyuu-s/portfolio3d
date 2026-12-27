import React from 'react'
import gsap from 'gsap'

const rescale = (lvl) => {
    gsap.to(".main-icon", { scale: lvl, ease: 'back' })
}

function Logo({icon, clickFunc, label, expanded}) {
  return (
    <button type='button' aria-label={label} aria-expanded={expanded} onMouseOver={() => rescale(1.2)} onMouseLeave={()=>rescale(1)}  className='main-icon z-50 block' onClick={clickFunc} >
        {icon}
    </button>
  )
}

export default Logo
