export function HeroDeskFallbackSvg() {
  return (
    <svg
      viewBox="0 0 520 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="deskWarmGlow" cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#C97A46" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#C97A46" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0B0C0E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lampBeam" x1="150" y1="126" x2="220" y2="256" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C97A46" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#C97A46" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Warm radial pool */}
      <circle cx="260" cy="215" r="205" fill="url(#deskWarmGlow)" />

      {/* Contact shadow under floating desk */}
      <ellipse cx="260" cy="358" rx="166" ry="28" fill="#000000" fillOpacity="0.58" />

      {/* Isometric desk pedestals */}
      <path d="M132 246 L176 270 L176 340 L132 316 Z" fill="#121417" stroke="#23262B" strokeWidth="1" />
      <path d="M176 270 L206 254 L206 324 L176 340 Z" fill="#171A1E" stroke="#23262B" strokeWidth="1" />

      <path d="M312 292 L356 268 L356 336 L312 360 Z" fill="#171A1E" stroke="#23262B" strokeWidth="1" />
      <path d="M282 276 L312 292 L312 360 L282 344 Z" fill="#121417" stroke="#23262B" strokeWidth="1" />

      {/* Isometric desk top slab */}
      <path d="M104 228 L256 146 L418 232 L266 314 Z" fill="#1B1E24" stroke="#333840" strokeWidth="1.25" />
      <path d="M104 228 L266 314 L266 327 L104 241 Z" fill="#121417" stroke="#23262B" strokeWidth="1" />
      <path d="M266 314 L418 232 L418 245 L266 327 Z" fill="#15181D" stroke="#23262B" strokeWidth="1" />

      {/* Desk mat */}
      <path d="M196 234 L276 191 L344 227 L264 270 Z" fill="#0E1013" stroke="#23262B" strokeWidth="1" />

      {/* Lamp warm light cone */}
      <polygon points="154,138 232,248 134,242" fill="url(#lampBeam)" />

      {/* Dual monitors on one arm */}
      <path d="M250 165 L258 161 L258 196 L250 200 Z" fill="#2A2E36" />
      <path d="M188 122 L248 154 L248 202 L188 170 Z" fill="#121417" stroke="#333840" strokeWidth="1.5" />
      <path d="M193 128 L243 155 L243 196 L193 169 Z" fill="#0B0C0E" />
      <line x1="199" y1="142" x2="229" y2="158" stroke="#43D98B" strokeWidth="2" strokeLinecap="round" />
      <line x1="199" y1="152" x2="236" y2="172" stroke="#ECEDEF" strokeWidth="1.8" strokeOpacity="0.6" strokeLinecap="round" />
      <path d="M256 158 L316 190 L316 238 L256 206 Z" fill="#121417" stroke="#333840" strokeWidth="1.5" />
      <path d="M261 164 L311 191 L311 232 L261 205 Z" fill="#0B0C0E" />
      <circle cx="286" cy="198" r="7" stroke="#43D98B" strokeWidth="1.5" />
      <line x1="270" y1="184" x2="302" y2="212" stroke="#6B8CFF" strokeWidth="1.5" />

      {/* Closed laptop on right */}
      <path d="M312 212 L354 190 L382 205 L340 227 Z" fill="#171A1E" stroke="#333840" strokeWidth="1" />
      <path d="M312 212 L340 227 L340 232 L312 217 Z" fill="#121417" stroke="#23262B" strokeWidth="1" />
      <path d="M340 227 L382 205 L382 210 L340 232 Z" fill="#15181D" stroke="#23262B" strokeWidth="1" />

      {/* Headphone stand on left */}
      <ellipse cx="148" cy="222" rx="10" ry="5" fill="#23262B" stroke="#333840" strokeWidth="1" />
      <line x1="148" y1="222" x2="148" y2="196" stroke="#6E7685" strokeWidth="2" />
      <path d="M138 202 A10 10 0 0 1 158 202" stroke="#C97A46" strokeWidth="2" fill="none" />

      {/* Keyboard */}
      <path d="M222 232 L268 207 L290 219 L244 244 Z" fill="#23262B" stroke="#333840" strokeWidth="1" />
      <circle cx="232" cy="233" r="1.8" fill="#C97A46" />

      {/* Mouse */}
      <ellipse cx="294" cy="236" rx="8" ry="5" fill="#23262B" stroke="#333840" strokeWidth="1" />

      {/* Paper notebook */}
      <path d="M188 250 L214 236 L236 248 L210 262 Z" fill="#F2EFE9" />
      <line x1="188" y1="250" x2="210" y2="262" stroke="#C97A46" strokeWidth="2" />

      {/* Copper mug */}
      <path d="M300 245 L300 260 A9 5 0 0 0 318 260 L318 245 Z" fill="#C97A46" />
      <ellipse cx="309" cy="245" rx="9" ry="5" fill="#DF9665" />

      {/* Desk lamp */}
      <ellipse cx="144" cy="212" rx="14" ry="8" fill="#171A1E" stroke="#333840" strokeWidth="1" />
      <path d="M144 212 L134 152 L160 132" stroke="#333840" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M150 128 L170 134 L164 146 L146 140 Z" fill="#171A1E" stroke="#C97A46" strokeWidth="1.2" />

      {/* Potted plant */}
      <path d="M164 176 L167 194 A10 5 0 0 0 185 194 L188 176 Z" fill="#23262B" stroke="#C97A46" strokeWidth="1" />
      <ellipse cx="176" cy="176" rx="12" ry="5" fill="#14161A" />
      <path d="M176 175 C170 158 160 154 156 156 C162 162 168 168 176 175 Z" fill="#43D98B" fillOpacity="0.82" />
      <path d="M176 175 C176 156 178 148 182 146 C183 156 180 166 176 175 Z" fill="#35B372" />
      <path d="M176 175 C184 162 194 158 198 160 C191 166 184 170 176 175 Z" fill="#43D98B" fillOpacity="0.72" />

      {/* MCP node brick with live dot */}
      <path d="M276 174 L298 162 L314 171 L292 183 Z" fill="#171A1E" stroke="#333840" strokeWidth="1" />
      <circle cx="290" cy="173" r="2.2" fill="#43D98B" />
      <circle cx="297" cy="169" r="2.2" fill="#6B8CFF" />
    </svg>
  );
}
