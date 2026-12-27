import React from 'react'


function NavButton( {title, clickFunc, label }) {
  return (
    <div className='menuItem  mx-2 w-full pt-2 sm:text-center'>
        <button className='rounded-full  font-raleway font-bold text-2xl'
        aria-label={label}
        onClick={clickFunc}
        >
                {title}
        </button>
    </div>

  )
}

export default NavButton 