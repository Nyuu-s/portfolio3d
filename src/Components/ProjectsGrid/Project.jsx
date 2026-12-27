import React from 'react'
import {AiFillGithub as GitHubIcon} from 'react-icons/ai'
import {GoLinkExternal as ExternalLink} from 'react-icons/go'
import {IoClose as CloseIcon} from 'react-icons/io5'
import { useTranslation, Trans } from 'react-i18next';
import { Link } from 'wouter'

const statusMap = {
  0: <div className='text-status-on px-2'><Trans>Projects.status.on</Trans></div>,
  1: <div className='text-status-off px-2'><Trans>Projects.status.off</Trans></div>,
  2: <div className='text-status-hiatus px-2'><Trans>Projects.status.hiatus</Trans></div>,
  3: <div className='text-status-done px-2'><Trans>Projects.status.done</Trans></div>
}
function Project(props) {
  const {t} = useTranslation()
  var isGithub = props.link.startsWith('https://github.com/')
  return (
    <div className='fixed h-full w-full top-24 pointer-events-auto cursor-default overflow-y-auto overflow-ellipsis z-[50] '>

      <div className='bg-black h-3/4 bg-opacity-95 w-3/4 mx-auto my-10 text-white overflow-auto' >
        <div className='sticky top-0 h-0 flex justify-end z-10'>
          <Link href='/projects'><a href='/projects' aria-label={t('Projects.back')} title={t('Projects.back')} className='h-fit p-2 bg-black rounded-full hover:text-slate-400'><CloseIcon size={25}/></a></Link>
        </div>
        <h1 className='px-10 mx-auto w-fit font-extrabold text-2xl'>
            {props.link ? 
              <a href={props.link} target='_blank' rel='noreferrer' className='flex items-center justify-center'>
                {props.title} 
                <span className={`ml-5 ${isGithub ? '' : 'mt-1'}`}>
                  {isGithub ? <GitHubIcon /> :  <ExternalLink size={20} />} 
                </span>
              </a>
            : props.title}
        </h1> 
        <div className=' my-5 mx-5'>
            <div>{props.shortDesc}</div>
          
        </div>
        <div className='px-5 '>{t('Projects.lang')} {props.lng}</div>
        <div className='px-5 flex'>Status: {statusMap[props.status]}</div>
        <div className='mt-2'>

          {props.children}
        </div>
     

       
    </div>
  </div>
  )
}

export default Project