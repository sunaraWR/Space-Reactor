export default function FloatingBoats() {
    return (
        <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
            <svg className="float-boat float-boat-0" viewBox="0 0 240 150" aria-label="Sailboat">
                <ellipse className="boat-shadow" cx="122" cy="132" rx="78" ry="7" />
                <path className="boat-wake" d="M34 126 Q88 116 140 126 T214 120" />
                <path d="M40 108 Q78 94 122 92 Q172 94 204 108 L186 122 Q122 132 56 122 Z" fill="#1b3346" />
                <path d="M56 108 Q122 98 188 108 L178 114 Q122 122 66 114 Z" fill="#8d5a32" />
                <path d="M74 104 H168 L162 110 H80 Z" fill="#f3efe6" />
                <rect x="118" y="30" width="3.5" height="76" rx="1" fill="#3d2b22" />
                <path className="sail-cloth" d="M122 34 C150 48 168 78 164 98 C140 90 124 96 122 102 Z" fill="#f7f4ee" />
                <path d="M122 52 C142 62 156 82 154 98 C138 92 126 96 122 100 Z" fill="#e4ebf0" opacity="0.55" />
                <path className="sail-cloth sail-jib" d="M118 42 C92 58 70 82 66 98 C90 90 110 94 118 100 Z" fill="#eef3f6" />
                <path className="boat-pennant" d="M120 28 L98 34 L120 39 Z" fill="#b23b55" />
            </svg>
            <svg className="float-boat float-boat-1" viewBox="0 0 260 110" aria-label="Kayak">
                <ellipse className="boat-shadow" cx="130" cy="86" rx="104" ry="7" />
                <path className="boat-wake" d="M18 80 Q80 70 140 80 T246 74" />
                <path d="M10 54 Q46 34 130 32 Q214 34 250 54 Q214 70 130 72 Q46 70 10 54 Z" fill="#1a4552" />
                <path d="M34 52 Q78 40 130 40 Q184 40 226 52 Q184 62 130 62 Q78 62 34 52 Z" fill="#2c6a74" />
                <path d="M48 52 Q130 46 214 52" fill="none" stroke="#d5ebe6" strokeWidth="1.6" />
                <ellipse cx="130" cy="52" rx="18" ry="9" fill="#102028" />
                <ellipse cx="130" cy="52" rx="14" ry="6" fill="none" stroke="#eadcc8" strokeWidth="2" />
                <g className="kayak-paddle">
                    <line x1="74" y1="64" x2="190" y2="36" stroke="#b8895a" strokeWidth="4" strokeLinecap="round" />
                    <ellipse cx="66" cy="70" rx="7" ry="15" fill="#f4efe6" transform="rotate(-32 66 70)" />
                    <ellipse cx="198" cy="30" rx="7" ry="15" fill="#d5ebe6" transform="rotate(-32 198 30)" />
                </g>
            </svg>
            <svg className="float-boat float-boat-2" viewBox="0 0 260 130" aria-label="Canoe">
                <ellipse className="boat-shadow" cx="130" cy="112" rx="96" ry="7" />
                <path className="boat-wake" d="M24 104 Q90 94 150 104 T236 98" />
                <path d="M16 78 Q42 46 130 42 Q218 46 244 78 L226 98 Q130 114 34 98 Z" fill="#7a4a2b" />
                <path d="M36 76 Q130 56 224 76 L212 90 Q130 104 48 90 Z" fill="#e4c093" />
                <path d="M24 76 Q130 54 236 76" fill="none" stroke="#4e301c" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M70 78 H190" stroke="#a56b3c" strokeWidth="2" />
                <rect x="116" y="74" width="28" height="5" rx="1" fill="#5c3822" />
                <g className="canoe-paddle canoe-paddle-a">
                    <line x1="156" y1="36" x2="198" y2="104" stroke="#b8895a" strokeWidth="4" strokeLinecap="round" />
                    <ellipse cx="204" cy="110" rx="8" ry="13" fill="#f4efe6" transform="rotate(18 204 110)" />
                </g>
            </svg>
            <svg className="float-boat float-boat-3" viewBox="0 0 260 130" aria-label="Row boat">
                <ellipse className="boat-shadow" cx="132" cy="114" rx="88" ry="7" />
                <path className="boat-wake" d="M36 108 Q100 98 150 108 T228 102" />
                <path d="M48 74 Q62 60 86 62 H184 Q210 62 220 78 L204 104 Q132 116 64 104 Z" fill="#f6f1ea" />
                <path d="M62 78 H198 L188 98 H74 Z" fill="#ddd4c8" />
                <path d="M72 84 H190" stroke="#b7aea3" strokeWidth="1.5" />
                <path d="M76 92 H184" stroke="#b7aea3" strokeWidth="1.5" />
                <path d="M58 74 Q132 66 208 78" fill="none" stroke="#8d6844" strokeWidth="3" strokeLinecap="round" />
                <g className="row-oar row-oar-port">
                    <line x1="96" y1="76" x2="28" y2="98" stroke="#b8895a" strokeWidth="4" strokeLinecap="round" />
                    <ellipse cx="22" cy="104" rx="16" ry="6" fill="#f4efe6" transform="rotate(-18 22 104)" />
                </g>
                <g className="row-oar row-oar-starboard">
                    <line x1="156" y1="76" x2="226" y2="98" stroke="#b8895a" strokeWidth="4" strokeLinecap="round" />
                    <ellipse cx="232" cy="104" rx="16" ry="6" fill="#f4efe6" transform="rotate(18 232 104)" />
                </g>
            </svg>
        </div>
    );
}
