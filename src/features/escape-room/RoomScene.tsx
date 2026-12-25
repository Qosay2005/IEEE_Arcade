import type { CSSProperties } from 'react'

export type RoomObject = 'door' | 'desk' | 'drawer' | 'clock' | 'shelf' | 'picture' | 'box' | 'paper'
const objects: { id: RoomObject; label: string; x: number; y: number; w: number; h: number }[] = [
  { id: 'door', label: 'الباب', x: 4, y: 20, w: 19, h: 55 },
  { id: 'picture', label: 'الصورة', x: 28, y: 9, w: 16, h: 26 },
  { id: 'clock', label: 'الساعة', x: 49, y: 8, w: 13, h: 24 },
  { id: 'shelf', label: 'رف الكتب', x: 73, y: 13, w: 23, h: 45 },
  { id: 'desk', label: 'المكتب', x: 26, y: 48, w: 34, h: 39 },
  { id: 'drawer', label: 'الدرج', x: 43, y: 67, w: 15, h: 19 },
  { id: 'box', label: 'الصندوق', x: 64, y: 66, w: 17, h: 23 },
  { id: 'paper', label: 'الورقة', x: 30, y: 35, w: 13, h: 19 },
]

function Furniture({ id }: { id: RoomObject }) {
  return <svg viewBox="0 0 120 120" aria-hidden="true" className="furniture-svg">
    {id === 'door' && <><rect x="20" y="5" width="80" height="105" rx="5" fill="#314b62" />
      <rect x="26" y="11" width="68" height="98" rx="3" fill="#a7764e" stroke="#624731" strokeWidth="3" />
      <rect x="34" y="19" width="52" height="36" rx="4" fill="#c39769" /><rect x="34" y="62" width="52" height="37" rx="4" fill="#c39769" />
      <circle cx="39" cy="60" r="5" fill="#f4d17a" /></>}
    {id === 'picture' && <><rect x="9" y="13" width="102" height="81" rx="4" fill="#795336" />
      <rect x="15" y="19" width="90" height="69" fill="#e8d8ac" /><circle cx="78" cy="36" r="9" fill="#e5ab50" />
      <path d="M15 79 L43 40 L70 72 L85 52 L105 77 V88 H15Z" fill="#568a88" /></>}
    {id === 'clock' && <><circle cx="60" cy="53" r="43" fill="#76583e" /><circle cx="60" cy="53" r="36" fill="#f6e8c7" />
      <path d="M60 23v6 M60 77v6 M30 53h6 M84 53h6 M60 53V35 M60 53l16 10" stroke="#425565" strokeWidth="4" strokeLinecap="round" /><circle cx="60" cy="53" r="4" fill="#425565" /></>}
    {id === 'shelf' && <><rect x="10" y="5" width="100" height="106" rx="4" fill="#765337" />
      <rect x="17" y="12" width="86" height="92" fill="#543d30" />
      {[0, 1, 2].map(row => <g key={row}>{[0,1,2,3,4].map((book) =>
        <rect key={book} x={20 + book * 16} y={17 + row * 30 + (book % 2) * 4} width="13" height={21 - (book % 2) * 4} rx="2"
          fill={['#4e95a4','#d2a45e','#a96458','#6b829e','#a49b72'][(book + row) % 5]} />)}
        <rect x="15" y={39 + row * 30} width="90" height="5" fill="#b58a5e" /></g>)}</>}
    {id === 'desk' && <><path d="M13 39 L26 24 H105 L114 42 L102 51 H12Z" fill="#b38961" stroke="#674a36" strokeWidth="3" />
      <path d="M18 49 H102 V64 H18Z" fill="#8d6244" /><path d="M22 61v43 M96 61v43" stroke="#68462f" strokeWidth="10" strokeLinecap="round" />
      <path d="M28 31h25" stroke="#d7b183" strokeWidth="3" /></>}
    {id === 'drawer' && <><rect x="8" y="32" width="104" height="52" rx="5" fill="#9b704c" stroke="#654631" strokeWidth="4" />
      <rect x="44" y="54" width="32" height="7" rx="4" fill="#e6c67d" /></>}
    {id === 'box' && <><path d="M10 42 L25 23 H96 L112 42Z" fill="#cb9d5d" stroke="#75522d" strokeWidth="3" />
      <rect x="11" y="42" width="100" height="55" rx="5" fill="#a37442" stroke="#75522d" strokeWidth="3" />
      <rect x="50" y="39" width="21" height="25" rx="4" fill="#e6c67d" /><circle cx="60" cy="52" r="3" fill="#674a36" /></>}
    {id === 'paper' && <><path d="M23 8 H83 L100 26 V106 H23Z" fill="#fff0c6" stroke="#b89458" strokeWidth="3" />
      <path d="M83 8 V27 H100 M34 45 H86 M34 57 H82 M34 69 H75" fill="none" stroke="#b89458" strokeWidth="3" /></>}
  </svg>
}

export function RoomScene({ exposed, active, onObject }: { exposed: boolean; active: RoomObject | null; onObject: (id: RoomObject) => void }) {
  return <div className="scene-container"><div className="room-scene" dir="ltr" aria-label="الغرفة التفاعلية">
    <svg className="room-background" viewBox="0 0 900 480" preserveAspectRatio="none" aria-hidden="true">
      <rect width="900" height="480" fill="#d5e4e7" />
      <path d="M0 0H900V315H0Z" fill="#dce8e8" />
      <path d="M0 0L95 45V295L0 340Z M900 0L805 45V295L900 340Z" fill="#c0d4d9" />
      <path d="M0 340L95 295H805L900 340V480H0Z" fill="#b6c8cd" />
      <path d="M0 340L95 295H805L900 340 M95 45V295 M805 45V295" fill="none" stroke="#91adb5" strokeWidth="3" />
      {[0,1,2,3,4,5,6].map(i => <path key={i} d={'M' + (100 + i * 116) + ' 295 L' + (-120 + i * 190) + ' 480'} stroke="#99b1b8" strokeWidth="2" />)}
      <path d="M0 375H900 M0 425H900" stroke="#99b1b8" strokeWidth="2" />
    </svg>
    {objects.filter(object => object.id !== 'paper' || exposed).map(object =>
      <button key={object.id} type="button" dir="rtl" className={'room-object object-' + object.id + (active === object.id ? ' object-active' : '')}
        style={{ left: object.x + '%', top: object.y + '%', width: object.w + '%', height: object.h + '%' } as CSSProperties}
        onClick={() => onObject(object.id)} aria-label={'تفحّص ' + object.label}>
        <Furniture id={object.id} /><span>{object.label}</span>
      </button>)}
  </div>
    <details className="room-object-list">
      <summary>قائمة الأشياء التفاعلية</summary>
      <div>{objects.filter(object => object.id !== 'paper' || exposed).map(object =>
        <button key={object.id} type="button" onClick={() => onObject(object.id)}>استكشف {object.label}</button>)}</div>
    </details>
  </div>
}
