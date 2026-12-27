// The texts are in src/translations.json, under "Projects.<key>":
//   menutitle and shortDesc for the grid, title for the page, then the ones used in "content".
//
// category: a key of "categories", or one of its sub categories ("uni.m1")
// status:   on, off, hiatus or done
// content:  what is on the page after the short description, in order:
//   { text: 'desc' }  { list: 'moreInfo' }  { image, alt }  { video, demo: true }  { youtube, title }
//   demo: a short silent video that plays by itself

export const categories = {
  pers: { color: '#3b82f6', sub: ['games'] },
  uni: { color: '#a855f7', sub: ['m1', 'm2'] },
  work: { color: '#22c55e', sub: [] },
  special: { color: '#ef4444', sub: [] },
}

const unrealVideo = (name) => ({ video: `/videos/PJ12/${name}.mp4` })

export const projects = [
  // Code en Coop
  {
    id: '0', key: 1, category: 'pers', status: 'on', tech: 'Java',
    link: 'https://github.com/Nyuu-s/codeencoop',
    content: [
      { text: 'desc' },
      { image: 'https://www.pcgamesn.com/wp-content/sites/pcgamesn/2022/06/minecraft-mods-better-mc.jpg', alt: 'mod minecraft' },
    ],
  },
  // OpenGl Base
  {
    id: '1', key: 2, category: 'pers', status: 'done', tech: 'C++, GLSL',
    link: 'https://github.com/Nyuu-s/OpenGl_base',
    content: [
      { text: 'desc' },
      { image: '/images/pj_0_openglbase.jpg', alt: 'capture ecran scene 3d' },
    ],
  },
  // Anime List
  {
    id: '2', key: 3, category: 'pers', status: 'on', tech: 'Javascript - Electron - React',
    link: 'https://github.com/Nyuu-s/animelistReact',
    content: [
      { text: 'desc' },
      { image: '/images/pj_0_animelist.jpg', alt: 'capture ecran liste de serie' },
      { text: 'desc2' },
      { image: '/images/pj_1_animelist.jpg', alt: 'capture ecran liste de serie' },
    ],
  },
  // Infectious Engine
  {
    id: '3', key: 4, category: 'pers', status: 'hiatus', tech: 'C# Unity',
    link: 'https://github.com/Nyuu-s/InfectiousEngine',
    content: [{ text: 'desc' }],
  },
  // LabyJS
  {
    id: '4', key: 5, category: 'pers.games', status: 'done', tech: 'Javascript - p5.js',
    link: 'https://github.com/Nyuu-s/labyJs',
    content: [
      { text: 'desc' },
      { video: '/videos/pj_0_labyjs.mp4', demo: true },
    ],
  },
  // Temple Run
  {
    id: '5', key: 6, category: 'uni.m2', status: 'done', tech: 'Qt C++, OpenGL',
    link: 'https://github.com/fds-napolitain/m2-temple-run',
    content: [
      { text: 'desc' },
      { text: 'desc2' },
      { youtube: 'nZomznO4QcE', title: 'Temple Run / Qt - OpenGL ES 3.0' },
    ],
  },
  // Image HDR
  {
    id: '6', key: 7, category: 'uni.m2', status: 'done', tech: 'Qt C++',
    link: 'https://github.com/fds-napolitain/m2-image-hdr',
    content: [
      { text: 'desc' },
      { image: '/images/pj_0_imagehdr.jpg', alt: 'poster fonctionnement hdr' },
    ],
  },
  // ARPA
  {
    id: '7', key: 8, category: 'uni.m2', status: 'done', tech: 'C# Unity',
    link: 'https://github.com/fds-napolitain/m2-projet-ar',
    content: [
      { text: 'desc' },
      { youtube: 'u1Y226gDEoo?list=PLvsOC5PoBqO5ggNxiqPKSkO_ZL5-JctbU', title: 'quantification' },
    ],
  },
  // Inpainting
  {
    id: '8', key: 9, category: 'uni.m1', status: 'hiatus', tech: 'C#, UWP',
    link: 'https://github.com/fds-napolitain/m1-image-inpainting',
    content: [
      { text: 'desc' },
      { video: '/videos/pj_0_inpainting.mp4', demo: true },
    ],
  },
  // Espelyet
  {
    id: '9', key: 10, category: 'work', status: 'done', tech: 'C++',
    content: [{ text: 'desc' }],
  },
  // Portfolio
  {
    id: '10', key: 11, category: 'pers', status: 'on', tech: 'Javascript, Three.js',
    content: [
      { text: 'desc' },
      { text: 'moreInfoSubTitle' },
      { list: 'moreInfo' },
    ],
  },
  // ULearning1
  {
    id: '11', key: 12, category: 'pers.games', status: 'done', tech: 'UnrealEngine, C++',
    link: 'https://github.com/Nyuu-s/ULearning1',
    content: [
      { text: 'desc' },
      { text: 'section1' },
      ...['StartGame', 'WeaponCombat', 'WeaponMovement'].map(unrealVideo),
      { text: 'section2' },
      ...['EnemyType2', 'PlayerDeath'].map(unrealVideo),
      { text: 'section3' },
      ...['PickUps_1', 'PickUps_2', 'PickUps_3'].map(unrealVideo),
      { text: 'section4' },
      ...['Feet_IK', 'OutOfMap'].map(unrealVideo),
      { text: 'section5' },
      ...['EnemyChase', 'BossFight_1', 'EndGame'].map(unrealVideo),
    ],
  },
  // ULearning2
  {
    id: '12', key: 13, category: 'pers.games', status: 'on', tech: 'UnrealEngine, C++',
    content: [{ text: 'desc' }],
  },
]
