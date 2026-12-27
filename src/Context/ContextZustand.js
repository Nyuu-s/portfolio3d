import create from 'zustand'

const THEME_COLORS = {
    light: "#000",
    dark: "#333"
}

const LANGUAGES = {
    french: "fr",
    english: "en"
}

// Saved choice first, then the language of the browser
const defaultLang = () => (
    window.localStorage.getItem('Lang') ||
    (window.navigator.language?.startsWith('fr') ? LANGUAGES.french : LANGUAGES.english)
)

const useStore = create((set) => ({

    AmbiantLight: undefined,
    DirLight: undefined,
    mainCamera: undefined,
    setCamera: (cam) => {set(() => ({mainCamera: cam}))},
    setLights: (amblight, dirlight) => { set(() => ({AmbiantLight: amblight, DirLight: dirlight}))},
    ProjectsAnim: true,
    setProjectsAnim : (value) => {set(() => ({ProjectsAnim: value}))},
    lang: defaultLang(),
    setLang: (str) => set(() => {
        localStorage.setItem('Lang', str)
        return {lang: str}
    }
    )
  
    
}))

const useThemeStore = create((set) => ({
    Theme: {color: window.localStorage.getItem('ThemeColor') || THEME_COLORS.light, mode: window.localStorage.getItem('ThemeMode') || 'light' }, 
    toggleTheme: () => 
    {      
        set((state) => {
                let temp = {Theme: {
                    mode: state.Theme.mode === 'dark' ? 'light' : 'dark',
                    color: state.Theme.mode === 'dark' ?  THEME_COLORS.light : THEME_COLORS.dark,
                }}
                localStorage.setItem('ThemeColor',temp.Theme.color)
                localStorage.setItem('ThemeMode' ,temp.Theme.mode)
                return (temp)
            }
        )
    },
    setTheme: (color, mode) => {
        set(() => {
            return (
                {
                    Theme: {
                        mode: mode,
                        color: color
                    }
                }
            )
        })
    }
    
}))


export default useStore
export const useSetRoom = (room) => useStore((state) => {state.RoomRef = room})
export const useTheme = () => useThemeStore((state) => state.Theme)
export const useToggleTheme = () => useThemeStore((state) => state.toggleTheme)
export const useSetTheme = (color, mode) => useThemeStore((state) => state.setTheme(color, mode))

  
