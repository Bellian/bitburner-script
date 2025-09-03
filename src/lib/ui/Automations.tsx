import { COLORS, React, win } from '../helper'
import { Debug } from './components/Debug';
import { HorizontalSplit } from './components/HorizontalSplit';
import { Section } from './components/Section';
import { VerticalSplit } from './components/VerticalSplit';

const automations = [
    {
        name: 'Buy Thor',
        action: () => { win.__dom.buyThor() }
    },
    {
        name: 'Buy all Programs',
        action: () => { win.__dom.buyAllPrograms() }
    },
    {
        name: 'buy NeuroFlux Governor',
        action: () => { win.__dom.buyNeuroFlux() }
    },
    {
        name: 'Buy Augments',
        action: () => { win.__dom.buyAugments() }
    },
    {
        name: 'Start The Killing!',
        action: () => { win.__dom.startTheKilling() }
    },


];

export const Automations = () => {

    return (
        <HorizontalSplit wrap>
            {automations.map(a => {
                return <button
                    key={a.name}
                    onClick={a.action}
                    style={{ flex: '0 0 50%', width: 'calc(100% - 1rem)', padding: '0.5rem', margin: '0.5rem', cursor: 'pointer', background: COLORS.BACKGROUND, color: COLORS.FOREGROUND, border: `1px solid ${COLORS.GREEN}` }}
                >{a.name}</button>
            })}
        </HorizontalSplit>
    );
};