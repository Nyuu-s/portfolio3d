import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import useStore from './Context/ContextZustand';
import resources from './translations.json' 


function Init() {
    // The language comes from the store (saved choice, or the browser language)
    const setHtmlLang = (lng) => { document.documentElement.lang = lng }
    i18n.on('languageChanged', setHtmlLang)

    i18n.use(initReactI18next).init({
        fallbackLng: 'en',
        lng: useStore.getState().lang,
        resources,
    })
}

export default Init
