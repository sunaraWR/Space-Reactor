import HarborScene from './HarborScene';
import { emit } from '../game/events';

export default function Home({ name }) {
    return (
        <div className="relative h-[calc(100vh-4rem)] w-full overflow-hidden animate-fade-in">
            <HarborScene cover className="h-full w-full" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-[46%] bg-gradient-to-l from-[#2a121c] via-[#2a121c]/80 to-transparent" />
            <div className="relative z-10 flex h-full w-full items-center justify-end px-8 lg:px-16">
                <div className="max-w-md space-y-3 text-left">
                    <p className="text-lg font-black uppercase tracking-[0.16em] text-pink-200">
                        Welcome back{name ? `, ${name}` : ''}
                    </p>
                    <h1 className="game-title text-5xl font-black leading-none tracking-tighter text-white lg:text-6xl">
                        HARBOR <span className="text-pink-300">RELEASE</span>
                    </h1>
                    <p className="text-lg font-bold uppercase tracking-wide text-pink-100">
                        Four boats. One dock. Release them all.
                    </p>
                    <button
                        onClick={() => emit('nav', { view: 'menu' })}
                        className="shine-button mt-4 rounded-2xl px-10 py-4 text-lg font-black uppercase tracking-[0.18em]"
                    >
                        Main Menu
                    </button>
                </div>
            </div>
        </div>
    );
}
