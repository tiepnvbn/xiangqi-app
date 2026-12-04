import {useLang,setLang,LANGS,LANG_LABEL} from './i18n.js';
// Small fixed language switch (EN | VI). The default comes from the browser language / time zone; a manual choice is remembered.
export default function LangSwitch(){const l=useLang();
  return <div className="langsw" role="group" aria-label="Language">{LANGS.map(x=><button key={x} className={l===x?'on':''} onClick={()=>setLang(x)}>{LANG_LABEL[x]}</button>)}</div>}
