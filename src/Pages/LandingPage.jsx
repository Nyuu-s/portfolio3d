import React , { useRef, useState, useEffect } from 'react'
import { Main} from './'
import { BsLightbulb as Flashon, BsLightbulbOff as Flashoff} from 'react-icons/bs'
import useStore, { useToggleTheme, useTheme }  from '../Context/ContextZustand'
import gsap from 'gsap'

import {useLocation, Route, Switch} from 'wouter'
import { Trans, useTranslation } from 'react-i18next'
import { Logo, NavButton } from '../Components'
import {GiHamburgerMenu as BurgerIcon}  from 'react-icons/gi'
import {TiHome as HomeIcon}  from 'react-icons/ti'
import { Projects } from '../data/project'
import NotFound from './NotFound'
import ProjectList from './ProjectList'


function LandingPage({has3D}) {
  const Menu = useRef()
  const bSlide = useRef()
  const page = useRef()
  const logo = useRef()
  const firstRender = useRef(true)
  const toggleTheme = useToggleTheme()  
  const [NavbarDeploy, setNavbarDeploy] = useState(false)
  const {mode} = useTheme()
  const {lang, setLang} = useStore()
  const [location, setLocation] = useLocation();
  const [section, setSection] = useState('.page')
  const {t, i18n} = useTranslation()
  // Everything but the room is on a black background, whatever the theme is
  const isDarkPage = location !== '/'

  



  const toggleNav = () => {
    setNavbarDeploy(!NavbarDeploy); 
}

  useEffect(() => {
    i18n.changeLanguage(lang)
  }, [lang, i18n])
  

  useEffect(() => {

    if(Menu.current)
    {
     
      const menuItems = Menu.current.children;

      if(firstRender.current)
      {
        // Closed on load: hide it right away, without playing the closing animation
        firstRender.current = false
        gsap.set(menuItems, {autoAlpha: 0});
        return
      }
      
      const mq = window.matchMedia("(min-width: 768px)");
      if(mq.matches) //Desketop
      {
        if (NavbarDeploy) {
          gsap.set(menuItems, {autoAlpha: 0, x: -50});
          gsap.to(menuItems, {duration: 0.5, autoAlpha: 1, x: 0, stagger: 0.1, ease: "power2.inOut"});
        } else {
            gsap.set(menuItems, {autoAlpha: 0, y: 0});
            gsap.set(menuItems, {autoAlpha: 1, x: 0});
            gsap.to(menuItems, {duration: 0.5, autoAlpha: 0, x: -50, stagger: 0.1, ease: "power2.inOut"});
        }

      } 
      else 
      { // Mobile
        if (NavbarDeploy) {
            gsap.set(menuItems, {autoAlpha: 0, y: -50});
            gsap.set(menuItems, {autoAlpha: 0, x: 0});
            
            gsap.to(menuItems, {duration: 0.5, autoAlpha: 1, y: 0, stagger: 0.1, ease: "power2.inOut"});
        } else {
            gsap.set(menuItems, {autoAlpha: 1, y: 0});
            gsap.to(menuItems, {duration: 0.5, autoAlpha: 0, y: -50, stagger: 0.1, ease: "power2.inOut"});
            
        }
      }
      

    }
  }, [NavbarDeploy])

  const goTo = (path, sectionLabel) => {
    if(location !== path)
      setLocation(path)
    setSection(sectionLabel)
    // On phones the open menu covers the page
    if(window.matchMedia("(max-width: 639px)").matches)
      setNavbarDeploy(false)
  } 

  return (
  


      <div ref={page} onScroll={() => {setSection('undefined')}} className={`w-full h-full overflow-y-auto scrollbar-hide pointer-events-auto page`} >
          <div className={`toggle-bar fixed w-full top-0 z-20 dark:text-white ${isDarkPage ? 'text-white' : NavbarDeploy ? 'text-white sm:text-[#522263] dark:sm:text-white' : 'text-[#522263]'}`}>
            <div className={`flex  flex-col sm:flex-row ${ NavbarDeploy ?  'bg-main-dark-bg' : 'bg-transparent'  } sm:bg-transparent w-full h-16 pointer-events-auto `}>
              <div ref={logo} className='sm:ml-5 ml-10 z-20  mt-8'>
                
                <Logo label={t('Nav.menu')} expanded={NavbarDeploy} icon={<BurgerIcon size={25}/>} clickFunc={() => {
                  // NavbarDeploy ? setNavbarDeploy(false) : setNavbarDeploy(true)
                  toggleNav();
                  
                }}/>  
              </div>
 
            <div ref={Menu} className={`menuItems flex flex-col sm:flex-row gap-8 ${ NavbarDeploy ?  'bg-main-dark-bg' : 'bg-transparent'  } sm:bg-transparent w-full pl-3 pt-5  `}>

              <NavButton label={t('Nav.home')} title={<HomeIcon size={35}/>} clickFunc={() => goTo('/', '.page')}/>
              <NavButton title={<Trans >About.section</Trans>} clickFunc={() => goTo('/', '.aboutSection')}/>
              <NavButton title={<Trans >Projects.section</Trans>} clickFunc={() => goTo('/projects', 'undefined')}/>
              <NavButton title={'CV'} clickFunc={() => goTo('/', '.CVSection')}/>
              <NavButton title={<Trans >Contact.section</Trans>} clickFunc={() => goTo('/', '.ContactSection')}/>
              <NavButton label={t('Nav.language')} title={<img width={35} alt="" src={`${process.env.PUBLIC_URL}/images/${lang === 'en' ? 'uk' : 'fr'}.png`}></img>} clickFunc={() => {
                     lang === "en" ? setLang("fr") : setLang("en")
                  }}/>
                <div className="menuItem flex mr-5  items-center py-5 z-50">

                  <div className="sun"> 
                    <Flashon size={20}/>
                  </div>
                  <button role='switch' aria-checked={mode === 'dark'} aria-label={t('Nav.theme')} onClick={() => { 
                                            toggleTheme()
                                            }} className='group cursor-pointer relative w-[56px] h-7 flex justify-center items-center dark:bg-[#0D0D21] bg-[#522263] rounded-full mx-4 border-none shadow-lg'>
                    <div ref={bSlide}   className={`circle ${mode === 'dark' ? 'slide' : ''} absolute  left-[6px] rounded-[50%] w-5 h-5 bg-[#904F87] dark:bg-white group-hover:scale-90`}></div>
                  </button>
                  <div className="moon"> 
                    <Flashoff size={20} />
                  </div> 
                </div>
              </div>
            </div>
          </div>

          <Switch>
            <Route path='/'>
              {
                () => {     
                  return(<Main Section={section} changeSection={setSection} />)
                }

              }
            </Route>
            <Route path='/projects/:id'>
              {(params) => {
                
                return(
                  Projects.find((project) => String(project.props.id) === params.id) ?? <NotFound />
                )
              }}
            </Route>
            {/* The projects grid is drawn in the 3D scene, there is only a plain list when 3D is not available */}
            <Route path='/projects'>
              {() => has3D ? null : <ProjectList />}
            </Route>
            <Route>
              <NotFound />
            </Route>

          </Switch>



      </div>

    

  )
}

export default LandingPage