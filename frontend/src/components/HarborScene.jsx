const FIST = [158, 198];
const BOATS = [
    { bow: [292, 72], delay: '0s', pace: '3.6s' },
    { bow: [318, 188], delay: '0.8s', pace: '3.1s' },
    { bow: [292, 304], delay: '1.4s', pace: '3.8s' },
    { bow: [318, 420], delay: '0.3s', pace: '3.3s' },
];

function chainPoint(bow, t) {
    const [x1, y1] = FIST;
    const [x2, y2] = bow;
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2 + 28;
    const u = 1 - t;
    return [
        u * u * x1 + 2 * u * t * cx + t * t * x2,
        u * u * y1 + 2 * u * t * cy + t * t * y2,
    ];
}

function Chain({ bow }) {
    let length = 0;
    let prev = chainPoint(bow, 0);
    for (let step = 1; step <= 24; step += 1) {
        const point = chainPoint(bow, step / 24);
        length += Math.hypot(point[0] - prev[0], point[1] - prev[1]);
        prev = point;
    }
    const count = Math.max(8, Math.round(length / 9));
    return Array.from({ length: count + 1 }, (_, i) => {
        const t = i / count;
        const [x, y] = chainPoint(bow, t);
        const [nx, ny] = chainPoint(bow, Math.min(1, t + 0.02));
        const angle = Math.atan2(ny - y, nx - x) * (180 / Math.PI);
        const turned = i % 2 === 1;
        return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${angle + (turned ? 70 : 0)})`}>
                <rect x="-8" y="-3.6" width="16" height="7.2" rx="3.6" fill="none" stroke="#66707c" strokeWidth="2.15" />
                <rect x="-6.4" y="-2.2" width="7.2" height="2.2" rx="1" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.7" />
            </g>
        );
    });
}

function Craft({ bow, delay, pace, gone, sunk }) {
    const state = gone ? 'is-away' : sunk ? 'is-sunk' : 'is-held';
    const motion = { animationDelay: delay, animationDuration: pace };
    return (
        <g className={`craft ${state}`}>
            <g className="moor" style={motion}>
                <Chain bow={bow} />
            </g>
            <g transform={`translate(${bow[0] - 18} ${bow[1] - 28}) scale(1.12)`}>
            <g className="hull" style={motion}>
                <ellipse className="wake-glint" cx="46" cy="60" rx="42" ry="8" fill="rgba(255,255,255,0.28)" />
                <ellipse cx="46" cy="62" rx="36" ry="5" fill="rgba(90,20,40,0.28)" />
                <polygon points="6,34 96,34 80,56 2,56" fill="#6d2340" />
                <polygon points="10,38 92,38 78,52 8,52" fill="#a84566" />
                <polygon points="18,42 88,40 74,46 16,48" fill="rgba(255,255,255,0.28)" />
                <polygon points="8,40 94,40 86,48 6,48" fill="#f7d5e2" />
                <rect x="34" y="16" width="26" height="18" rx="3" fill="#fff8fb" />
                <rect x="34" y="16" width="8" height="18" fill="rgba(180,90,120,0.18)" />
                <rect x="40" y="21" width="8" height="7" rx="1" fill="#8ec8e4" />
                <rect x="52" y="21" width="5" height="7" rx="1" fill="#6aafd0" />
                <rect x="68" y="4" width="3" height="32" fill="#3a1c28" />
                <polygon className="pennant" points="71,6 96,13 71,18" fill="#fff7fb" />
                <circle cx="22" cy="44" r="3.2" fill="#3a1c28" />
                <circle cx="21" cy="43" r="1" fill="#f2d2a8" />
            </g>
            </g>
        </g>
    );
}

function Gull({ x, y, scale = 1, flip = false, delay = '0s', duration = '7s' }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
        <g className={flip ? 'gull gull-back' : 'gull'} style={{ animationDelay: delay, animationDuration: duration }}>
            <path className="wing wing-rear" d="M-1 0 Q-12 7 -20 2 Q-12 1 -2 1" fill="#d5dde6" />
            <ellipse cx="0" cy="0" rx="8" ry="2.6" fill="#f7f9fc" />
            <ellipse cx="7" cy="-0.6" rx="2.4" ry="1.7" fill="#fff" />
            <path d="M8.8 -0.4 L12.2 0.5" stroke="#e2a15a" strokeWidth="1.1" strokeLinecap="round" />
            <path className="wing wing-fore" d="M-1 -0.4 Q-14 -12 -24 -3 Q-14 -1 -2 0.2" fill="#f4f7fb" />
            <path d="M-7 0.6 Q-11 3.2 -9.5 4.2" fill="none" stroke="#c5ced8" strokeWidth="0.9" strokeLinecap="round" />
        </g>
        </g>
    );
}

function Sailor() {
    return (
        <g className="sailor">
            <ellipse cx="96" cy="332" rx="46" ry="9" fill="rgba(70,24,40,0.22)" />
            <path d="M78 246 C68 276 64 300 62 320" fill="none" stroke="#1d4f8a" strokeWidth="16" strokeLinecap="round" />
            <path d="M114 244 C124 274 120 302 126 320" fill="none" stroke="#163e70" strokeWidth="16" strokeLinecap="round" />
            <path d="M42 316 H80 L84 330 H40 Z" fill="#6a3b22" />
            <path d="M108 316 H146 L150 330 H104 Z" fill="#5a3018" />
            <path d="M68 164 C54 190 58 236 68 258 H126 C140 232 136 188 120 164 Z" fill="#1b3f73" />
            <path d="M78 168 C86 198 90 230 92 252 H108 C112 220 116 190 118 168 Z" fill="rgba(255,255,255,0.14)" />
            <path d="M76 166 L98 190 L122 166" fill="#e15b73" />
            <rect x="66" y="246" width="64" height="8" rx="2" fill="#3a2418" />
            <rect x="90" y="243" width="14" height="13" rx="2" fill="#e2b15a" />
            <path d="M74 184 C50 198 42 228 48 258" fill="none" stroke="#1b3f73" strokeWidth="14" strokeLinecap="round" />
            <circle cx="48" cy="262" r="8" fill="#e7b48f" />
            <path d="M116 176 C138 164 150 172 156 192" fill="none" stroke="#1b3f73" strokeWidth="15" strokeLinecap="round" />
            <circle cx="162" cy="200" r="11" fill="#e7b48f" />
            <circle cx="96" cy="128" r="28" fill="#e7b48f" />
            <circle cx="70" cy="132" r="6" fill="#d9a07c" />
            <path d="M68 116 Q96 92 128 114 Q118 104 96 104 Q74 104 68 116" fill="#3a2418" />
            <path d="M62 108 Q96 72 134 106 L128 120 Q96 104 66 120 Z" fill="#f7f4ee" />
            <path d="M60 112 H136" stroke="#1b3f73" strokeWidth="7" strokeLinecap="round" />
            <path d="M54 122 H142" stroke="#1b3f73" strokeWidth="5" strokeLinecap="round" />
            <path d="M78 122 Q86 118 94 124" fill="none" stroke="#3a2418" strokeWidth="2" strokeLinecap="round" />
            <path d="M102 124 Q110 118 118 122" fill="none" stroke="#3a2418" strokeWidth="2" strokeLinecap="round" />
            <circle cx="86" cy="130" r="2.6" fill="#24160f" />
            <circle cx="112" cy="130" r="2.6" fill="#24160f" />
            <circle cx="87" cy="129" r="0.8" fill="#fff" />
            <circle cx="113" cy="129" r="0.8" fill="#fff" />
            <path d="M88 146 Q98 154 110 146" fill="none" stroke="#c47b62" strokeWidth="2.2" strokeLinecap="round" />
        </g>
    );
}

export default function HarborScene({ releasedCount = 0, sunk = false, caption, cover = false, className = '' }) {
    return (
        <aside className={`harbor-stage ${cover ? 'harbor-backdrop' : ''} ${className}`} aria-label="A sailor on the dock holding four boats">
            <svg className="harbor-art" viewBox={cover ? '0 0 1000 560' : '0 0 460 520'} preserveAspectRatio={cover ? 'xMidYMid slice' : 'xMidYMid meet'}>
                <defs>
                    <linearGradient id="harbor-sky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#8ecae6" />
                        <stop offset="0.55" stopColor="#d7eef8" />
                        <stop offset="1" stopColor="#f7c3d6" />
                    </linearGradient>
                </defs>
                <rect width={cover ? 1000 : 460} height={cover ? 560 : 520} fill="url(#harbor-sky)" />
                <circle cx={cover ? 860 : 390} cy="54" r="28" fill="#fff6d8" />
                <circle cx={cover ? 860 : 390} cy="54" r="40" fill="#fff6d8" opacity="0.28" />
                <g className="cloud cloud-a">
                    <ellipse cx="70" cy="48" rx="28" ry="12" fill="#fff" opacity="0.85" />
                    <ellipse cx="90" cy="42" rx="18" ry="10" fill="#fff" opacity="0.85" />
                </g>
                <g className="cloud cloud-b">
                    <ellipse cx="250" cy="36" rx="34" ry="12" fill="#fff" opacity="0.8" />
                    <ellipse cx="274" cy="30" rx="16" ry="9" fill="#fff" opacity="0.8" />
                </g>
                <path d={cover
                    ? 'M0 268 C80 236 150 300 230 268 C320 232 420 310 520 268 C620 230 740 312 860 268 C930 236 970 258 1000 262 V560 H0 Z'
                    : 'M0 248 C70 220 130 276 200 248 C270 220 340 280 410 248 C440 232 450 240 460 244 V520 H0 Z'} fill="#d4537e" />
                <path className="sea-wave" d={cover ? 'M-80 292 Q40 266 110 292 T280 292 T450 292 T620 292 T790 292 T960 292 T1140 292 V340 H-80 Z' : 'M-80 270 Q0 246 50 270 T180 270 T310 270 T440 270 T570 270 V310 H-80 Z'} fill="#e888ab" opacity="0.75" />
                <path className="sea-wave sea-wave-b" d={cover ? 'M-80 338 Q20 314 90 338 T260 338 T430 338 T600 338 T770 338 T940 338 V390 H-80 Z' : 'M-80 312 Q-10 292 50 312 T190 312 T330 312 T470 312 V360 H-80 Z'} fill="#c43d72" opacity="0.55" />
                <path className="foam" d={cover ? 'M-40 300 Q30 286 90 300 T210 300 T330 300 T450 300 T570 300 T690 300 T810 300 T930 300' : 'M-20 262 Q30 250 80 262 T180 262 T280 262 T380 262 T480 262'} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
                <g transform={cover ? 'translate(70 36)' : undefined}>
                <rect x="-62" y="318" width="16" height="110" rx="2" fill="#8d5a3c" />
                <rect x="36" y="318" width="16" height="110" rx="2" fill="#7a4b32" />
                <rect x="118" y="318" width="16" height="110" rx="2" fill="#6a4030" />
                <g>
                    {[0, 1, 2, 3, 4].map((plank) => (
                        <rect key={plank} x="-88" y={286 + plank * 12} width="258" height="10" rx="1" fill={plank % 2 ? '#e7cbb4' : '#d7b89d'} />
                    ))}
                </g>
                <rect x="-88" y="284" width="258" height="8" rx="2" fill="#c9845a" />
                {BOATS.map((boat, index) => (
                    <Craft key={boat.bow.join('-')} bow={boat.bow} delay={boat.delay} pace={boat.pace} gone={index < releasedCount} sunk={sunk} />
                ))}
                <g transform={`translate(${FIST[0]} ${FIST[1]}) scale(0.62) translate(${-FIST[0]} ${-FIST[1]})`}>
                    <Sailor />
                </g>
                </g>
                <Gull x="70" y="120" scale="0.85" delay="0s" duration="8s" />
                <Gull x="180" y="150" scale="1.05" flip delay="0.4s" duration="7.2s" />
                <Gull x="280" y="108" scale="0.7" delay="1.1s" duration="9s" />
                <Gull x="370" y="168" scale="0.95" flip delay="0.2s" duration="6.8s" />
                <Gull x="450" y="128" scale="0.6" flip delay="1.6s" duration="8.4s" />
                {cover && <Gull x="580" y="140" scale="0.9" delay="0.7s" duration="7.6s" />}
                {cover && <Gull x="720" y="112" scale="0.65" flip delay="1.3s" duration="9.2s" />}
                {cover && <Gull x="860" y="162" scale="1" flip delay="0.5s" duration="8.1s" />}
            </svg>
            {caption ? <p className="harbor-caption">{caption}</p> : null}
        </aside>
    );
}
