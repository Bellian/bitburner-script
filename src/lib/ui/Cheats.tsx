import { exploitCoinFlip } from '../exploits/rng';
import { COLORS, doc, React, win } from '../helper'
import { City } from '../modules/domInteractionModule';
import { Debug } from './components/Debug';
import { HorizontalSplit } from './components/HorizontalSplit';
import { Section } from './components/Section';
import { VerticalSplit } from './components/VerticalSplit';

const cheats = [
    {
        name: 'Get a WELL paying job at foodnstuff.',
        action: async () => {
            win.__dom.cheeseFoodNStuff();
        }
    },
    {
        name: 'Get All Jobs',
        action: async () => {
            const dom = win.__dom;
            dom.GetAllJobs();
        }
    },
    {
        name: 'Get All Augmentations',
        action: async () => {
            const dom = win.__dom;
            dom.getAllAugmentations();
        }
    },
    {
        name: 'Get All Augmentations With NeuroFlux',
        action: async () => {
            const dom = win.__dom;
            dom.getAllAugmentations(true);
        }
    },
    {
        name: 'Win!',
        action: async () => {
            const dom = win.__dom;
            dom.win();
        }
    },
    {
        name: 'Exploit CoinFlip',
        action: async () => {
            await exploitCoinFlip();
        }
    },
];

let dateTimeOriginal: any = undefined;
let speedStarted = Date.now();
let speedOffset = 0;
let speedFactor = 1;

export const Cheats = () => {
    const [speed, setSpeed] = React.useState(1);
    React.useEffect(() => {
        const current = (new Date()).getTime();
        speedStarted = Date.now();
        speedOffset = current - speedStarted;
        speedFactor = speed;
        // if (!dateTimeOriginal) {
        //     dateTimeOriginal = Date.prototype.getTime
        //     Date.prototype.getTime = function () { return speedOffset + (Date.now() - speedStarted) * speedFactor }
        // }
        console.log('cheat hack initialized');
        console.log(current)
        console.log(speedStarted)
        console.log(speedOffset)
        console.log(speedOffset)
    }, [speed]);

    return (
        <VerticalSplit>
            <HorizontalSplit>
                <label style={{ flex: '0 0 auto', marginRight: '0.5rem' }}> Speed: </label>
                <input style={{ flex: 1, width: '100%' }} type="range" min="1" max="100" step={5} value={speed} onChange={e => setSpeed(Number(e.target.value))} />
            </HorizontalSplit>
            <HorizontalSplit wrap>
                {cheats.map(cheat => {
                    return <button
                        style={{ flex: '0 0 33%', width: 'calc(100% - 1rem)', padding: '0.5rem', margin: '0.5rem', cursor: 'pointer', background: COLORS.BACKGROUND, color: COLORS.FOREGROUND, border: `1px solid ${COLORS.GREEN}` }}
                        tabIndex={0}
                        type="button"
                        key={cheat.name}
                        onClick={cheat.action}
                    >
                        {cheat.name}
                    </button>
                })}
            </HorizontalSplit>
        </VerticalSplit>
    );
};