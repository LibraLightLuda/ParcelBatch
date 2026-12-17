export default function Delivery(){
  return <svg className="art" viewBox="0 0 490 200" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id="truck" x1="0" x2=".8" y1=".4" y2="1"><stop stopColor="#508BFF"/><stop offset="1" stopColor="#2257E8"/></linearGradient>
      <linearGradient id="city" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#CFDFFF"/><stop offset="1" stopColor="#DFEAFF"/></linearGradient>
      <linearGradient id="pin" x1="0" y1="0" x2=".9" y2="1"><stop stopColor="#548BFF"/><stop offset="1" stopColor="#204DE1"/></linearGradient>
      <g id="wheel">
        <circle r="17" fill="#1C3264"/><circle r="10.4" fill="#E1EBFF"/><circle r="5.6" fill="#879FCE"/><circle cx="-1" cy="-1" r="2.5" fill="#BBCDF2"/>
      </g>
      <g id="cloud" fill="#fff"><path d="M0 12C0 6 5 3 10 4c4-14 25-13 29 1 6-2 13 1 13 7Z"/></g>
    </defs>
    <path d="M36 161h40v-21h13v-21h23v42h51v-15h64v-29h22V75h29v58h15v-24h29v52h20v-50h30v-20h33v70h8v-36h21V79h29v82h27v9H36Z" fill="url(#city)" opacity=".72"/>
    <path d="M379 104h16m-16 10h16m-16 10h16m47-31h12m-12 10h12m-12 10h12M257 89h12m-12 10h12" stroke="#EAF2FF" strokeWidth="5" strokeDasharray="4 4"/>
    <use href="#cloud" transform="translate(199 35) scale(.93)"/><use href="#cloud" transform="translate(401 56) scale(.74)"/>
    <use href="#cloud" transform="translate(51 65) scale(.64)"/>
    <path d="M-12 139C43 139 92 74 75 63c-17-10-24 28 27 22 54-6 24-58 83-54 34 3 52 42 110 37 36-3 51-20 77-18" stroke="#87AFFF" strokeWidth="2.3" strokeLinecap="round" strokeDasharray="6 8"/>
    <g transform="rotate(10 355 37)"><path d="M356 69C347 59 333 48 333 35a23 23 0 1 1 46 0c0 13-14 24-23 34" fill="url(#pin)"/><circle cx="356" cy="35" r="9" fill="#F2F7FF"/></g>
    <g stroke="#FFF" strokeWidth="2.6" strokeLinecap="round"><path d="M108 48v10m-5-5h10m187-33v12m-6-6h12m115 50v8m-4-4h8"/></g>
    <ellipse cx="260" cy="170" rx="184" ry="7.7" fill="#B7CEFE" opacity=".68"/>
    <g transform="translate(16 0)">
      <path d="M140 131h184v29H140z" fill="#172F67"/>
      <path d="M251 79h38q10 0 16 8l26 35q4 5 4 12v18h-18a23 23 0 0 0-45 0h-21z" fill="white" stroke="#AFC8FF" strokeWidth="2"/>
      <path d="M270 89h18q5 0 9 5l19 27h-46q-4 0-4-4V93q0-4 4-4" fill="#2D497F"/>
      <path d="m281 89 20 32h9l-20-32m-20 0 20 32h4l-20-32" fill="#42669F"/>
      <path d="M268 130h8" stroke="#809CD3" strokeWidth="4" strokeLinecap="round"/>
      <path d="M325 132h10v9h-10q-4-5 0-9" fill="#FFBF42"/>
      <path d="M317 147h20q3 0 3 3v6q0 3-4 3h-18zm-183 0h136v12H134z" fill="#7397E6"/>
      <path d="M104 67q0-8 8-8h133q8 0 8 8v78H104Z" fill="url(#truck)"/>
      <path d="M108 62q2-3 7-3h128q6 0 8 4H110z" fill="#76A4FF"/>
      <path d="M104 137h149v8H104z" fill="#1B48C9"/>
      <path d="M101 146h52v12h-51q-4 0-4-4v-4q0-4 3-4" fill="#5A7FD1"/>
      <path d="M104 132h7v8h-7" fill="#FFB958"/>
      <path d="M90 100H69m21 15H50m40 15H77" stroke="#FFF" strokeWidth="4" strokeLinecap="round"/>
      <path d="M156 97h-16m16 9h-9" stroke="#fff" strokeWidth="3.6" strokeLinecap="round"/>
      <path d="m162 92 19-9 19 9-19 9zM162 96l17 8v18l-17-9zm38 0-17 8v18l17-9z" fill="#fff"/>
      <path d="m172 87 18 9v9" stroke="#3970F5" strokeWidth="3.6"/>
      <use href="#wheel" x="154" y="155"/><use href="#wheel" x="294" y="155"/>
    </g>
    <g transform="translate(334 117)">
      <path d="m0 11 23-11 38 8-23 12z" fill="#FFDE9D"/><path d="m0 11 38 8v38L0 49Z" fill="#FFBE58"/><path d="m38 19 23-11v38L38 57Z" fill="#ED9636"/>
      <path d="m14 14 24-11 9 2-24 11v11l-9-2z" fill="#FFF1C9"/>
      <path d="m5 37 15 3v7L5 44z" fill="#FFF4DE"/>
    </g>
    <g transform="translate(389 133) scale(.74)">
      <path d="m0 10 20-10 37 8-20 10z" fill="#FFE3A8"/><path d="m0 10 37 8v37L0 47Z" fill="#FFCC73"/><path d="M37 18 57 8v37L37 55Z" fill="#F5A642"/>
      <path d="M14 13 34 3l9 2-20 10v12l-9-2z" fill="#FFF5CD"/>
    </g>
  </svg>
}
