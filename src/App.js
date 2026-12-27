import React, { Suspense, useRef, useMemo, useState } from 'react';
import './App.css';

import {Canvas} from '@react-three/fiber'
import * as THREE from 'three'
import { Camera, CustomLoader, ErrorBoundary } from './Components/'
import {Preload} from '@react-three/drei';
import { LandingPage } from './Pages';
import { useTheme } from './Context/ContextZustand'
import gsap from 'gsap';
import {  Route , Router, useLocation} from "wouter"
import makeMatcher from "wouter/matcher"
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {ScrollToPlugin} from 'gsap/ScrollToPlugin'
import { Projects } from './data/project';

gsap.registerPlugin(ScrollToPlugin, ScrollTrigger)

const RoomModel = React.lazy(() => import('./Components/Room/PortfolioRoomArcade'))
const Environement = React.lazy(() => import('./Components/Environement/index'))
const Floor = React.lazy(() => import('./Components/Floor/index'))
const SolarSystem = React.lazy(() => import('./Components/SolarSystem'))

const DEBUG = false

const defaultMatcher = makeMatcher();
const multipathMatcher = (patterns, path) => {
  for (let pattern of [patterns].flat()) {
    const [match, params] = defaultMatcher(pattern, path);
    if (match) return [match, params];
  }

  return [false, null];
};

// Background of the page when the 3D scene can't be shown (the other pages are black)
function NoScene() {
  const [location] = useLocation()
  return location === '/' ? <div className='canvas -z-10 bg-[#dddbd9] dark:bg-main-dark-bg' /> : null
}

function App() {
  const container = useRef()
  const [has3D, setHas3D] = useState(true)
  let Theme = useTheme()

  const cameraOrthoProp = useMemo(() => ({
    far: 25000,
    near: -10000,
    scale: 0.005,
    position: [0,0.5,1],
    rotation: [-Math.PI/8,0, 0],
    lookAt: [0,0,0]
  
  }), [])
  
  const cameraPersProp = useMemo(() => ({
    scale:1, 
    position: [0,0,20],
  }), [])
  
  return (
    <div  ref={container} className={`${Theme.mode === 'dark' ? 'dark' : '' } w-screen h-screen fixed `}> 

      <LandingPage has3D={has3D} />

      <ErrorBoundary onFail={() => setHas3D(false)} fallback={<NoScene />}>
        <Canvas
          shadows 
          className="canvas w-full h-full -z-10"
          eventSource={container}
          gl={{ 
            antialias: true,
            toneMapping: THREE.CineonToneMapping,
            toneMappingExposure: 1,
          }}
        >
          <Suspense fallback={<CustomLoader />}>
            { DEBUG && <>
              <gridHelper args={[10, 10]} />
              <axesHelper args={[10]}/>
            </> }

            <Router matcher={multipathMatcher}>
              <Route path='/'>
                <>
                  <Camera default={true} perspective={false} {...cameraOrthoProp}/>
                  <group name='RoomScene'> 
                    <Environement />
                    <RoomModel containerRef={container} />
                    <Floor />
                    <Preload all />
                  </group>
                </>
              </Route>
              <Route path={['/projects', '/projects/:id']}>
                <Camera default={true} perspective={true} {...cameraPersProp}/>
                <group name='SolarSystem' >
                  <SolarSystem Projects={Projects} />
                </group>
              </Route>
            </Router>
          </Suspense>
        </Canvas>
      </ErrorBoundary>
    </div>
  );
}

export default App;
