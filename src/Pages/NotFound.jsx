import React from 'react'
import { Link } from 'wouter'
import { useTranslation } from 'react-i18next'

function NotFound() {
  const {t} = useTranslation()

  return (
    <div className='h-full flex flex-col items-center justify-center gap-5 text-white font-raleway'>
      <h1 className='text-4xl font-bold'>{t('NotFound.title')}</h1>
      <p>{t('NotFound.text')}</p>
      <Link href='/projects'><a href='/projects' className='underline'>{t('Projects.section')}</a></Link>
    </div>
  )
}

export default NotFound
