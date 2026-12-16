import Reactor from './Reactor';
import MissionIntro from './MissionIntro';

export default function Home({ user }) {
    return (
        <div className="home-screen relative h-[calc(100vh-4rem)] w-full overflow-hidden animate-fade-in">
            <div className="absolute inset-y-0 left-0 w-[62%]"><Reactor /></div>
            <div className="home-copy"><MissionIntro user={user} home /></div>
        </div>
    );
}
