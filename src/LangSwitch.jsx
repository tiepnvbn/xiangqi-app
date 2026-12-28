import {useLang,setLang,LANGS,LANG_LABEL} from './i18n.js';
import {AccountButton} from './account/AccountUI.jsx';
import {SoundButton} from './SoundUI.jsx';
// Small fixed dock: account button + language switch. The language default comes from the browser language / time zone; a manual choice is remembered.
export default function LangSwitch(){const l=useLang();
  return <div className="dock"><AccountButton/><SoundButton/><div className="langsw" role="group" aria-label="Language">{LANGS.map(x=><button key={x} className={l===x?'on':''} onClick={()=>setLang(x)}>{LANG_LABEL[x]}</button>)}</div></div>}
