export const NPC_NAME = '小牧';

export const TALK = {
  cow: {
    eat: '牧草是主食，也要喝很多水。正在產乳的乳牛，一天可能要喝上百公升的水。',
    care: '在圍欄外安靜觀察就好，不要自己餵食。看到牠喘得很厲害，請告訴牧場工作人員。',
    hello: '哞～你好呀'
  },
  goat: {
    eat: '牠最愛抬頭啃樹葉和嫩枝，也會吃牧草。人吃的零食對牠不好喔。',
    care: '保持距離，不拍打欄杆，讓牠自在地走天橋、找陰涼。',
    hello: '咩～你好呀'
  },
  rabbit: {
    eat: '牧草是每天的主食，還能幫牠磨牙。紅蘿蔔只能當少量點心。',
    care: '小聲一點，不追也不抱。看到牠跺腳，就停下來讓牠慢慢放鬆。',
    hello: '鼻子抖抖，你好呀'
  }
};

export const ASKS = [
  { id: 'doing', label: '牠在做什麼？', pose: 'point', short: '你看這裡！' },
  { id: 'eat', label: '牠愛吃什麼？', pose: 'cheer', short: '說到吃我最懂' },
  { id: 'care', label: '我可以怎麼做？', pose: 'think', short: '一起照顧牠' },
  { id: 'hello', label: '跟牠打招呼', pose: 'wave', short: '牠聽到你了！' }
];

export const POKES = ['嘿，你點到我了！', '想問我什麼嗎？', '我每天都來看牠們'];

export function npcSVG() {
  return `<svg viewBox="0 0 300 460" aria-hidden="true" stroke="#2B2620" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="150" cy="446" rx="88" ry="10" fill="#2B2620" opacity=".14" stroke="none"/>
    <path d="M116 360 V424 M184 360 V424" stroke-width="44"/><path d="M116 360 V424 M184 360 V424" stroke="#55708A" stroke-width="35"/>
    <path d="M90 442 C88 418 100 412 138 414 V442 Z M210 442 C212 418 200 412 162 414 V442 Z" fill="#8A6547"/>
    <g class="npc-top">
      <g class="npc-arm-l"><path d="M96 246 C70 268 58 296 62 326" stroke-width="38" fill="none"/><path d="M96 246 C70 268 58 296 62 326" stroke="#F0E6CF" stroke-width="28" fill="none"/><circle cx="62" cy="334" r="15" fill="#F2C9A5"/></g>
      <path d="M88 236 C92 216 208 216 212 236 L218 366 H82 Z" fill="#F0E6CF"/>
      <path d="M108 274 H192 V310 L214 330 L218 376 H82 L86 330 L108 310 Z" fill="#6F8C5B"/>
      <path d="M112 276 L104 224 M188 276 L196 224" stroke-width="20"/><path d="M112 276 L104 224 M188 276 L196 224" stroke="#6F8C5B" stroke-width="11"/>
      <circle cx="113" cy="284" r="5" fill="#E9C46A" stroke-width="3"/><circle cx="187" cy="284" r="5" fill="#E9C46A" stroke-width="3"/>
      <path d="M130 312 H170 V332 C170 344 130 344 130 332 Z" fill="#83A06D" stroke-width="4"/>
      <g class="npc-head">
        <path d="M84 118 C70 160 78 196 92 200 L208 200 C222 196 230 160 216 118 Z" fill="#5B4030"/>
        <path d="M92 130 C88 196 112 224 150 224 C188 224 212 196 208 130 Z" fill="#F8D5B4"/>
        <path d="M94 146 C120 150 140 138 150 122 C164 142 186 150 206 146 L206 112 H94 Z" fill="#5B4030"/>
        <path d="M38 118 C70 92 230 92 262 118 C240 138 60 138 38 118 Z" fill="#E6C177"/>
        <path d="M94 108 C94 40 206 40 206 108 C180 118 120 118 94 108 Z" fill="#EDCE8C"/>
        <path d="M94 104 C122 114 178 114 206 104 L205 90 C178 100 122 100 95 90 Z" fill="#9A5A48" stroke-width="4"/>
        <g class="npc-eyes" fill="#2B2620" stroke="none"><ellipse cx="126" cy="172" rx="7" ry="9"/><ellipse cx="174" cy="172" rx="7" ry="9"/></g>
        <g fill="#EBA58E" stroke="none" opacity=".75"><ellipse cx="110" cy="190" rx="10" ry="6"/><ellipse cx="190" cy="190" rx="10" ry="6"/></g>
        <path class="npc-mouth" d="M136 192 C142 208 158 208 164 192 Z" fill="#9A4A3C" stroke-width="4"/>
      </g>
      <g class="npc-arm-r"><path d="M204 246 C230 268 242 296 238 326" stroke-width="38" fill="none"/><path d="M204 246 C230 268 242 296 238 326" stroke="#F0E6CF" stroke-width="28" fill="none"/><circle cx="238" cy="334" r="15" fill="#F2C9A5"/></g>
    </g>
  </svg>`;
}

export function setPose(el, pose) {
  if (!el) return;
  el.classList.remove('do-wave', 'do-point', 'do-cheer', 'do-think');
  void el.offsetWidth;
  el.classList.add('do-' + pose, 'talking');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('do-' + pose, 'talking'), 2600);
}
