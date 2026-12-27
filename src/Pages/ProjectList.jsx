import React from 'react'
import { Link } from 'wouter'
import { Projects } from '../data/project'

// Replaces the 3D grid of projects when WebGL is not available
function ProjectList() {
  return (
    <ul className='pt-28 pb-10 w-3/4 mx-auto grid gap-5 sm:grid-cols-2 text-white font-raleway'>
      {Projects.map(({props}) => (
        <li key={props.id}>
          <Link href={`/projects/${props.id}`}>
            <a href={`/projects/${props.id}`} className='block h-full p-5 border border-slate-600 rounded hover:bg-white/10'>
              <div className='text-lg font-bold'>{props.menuTitle}</div>
              <div className='text-sm text-slate-300'>{props.shortDesc}</div>
            </a>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default ProjectList
