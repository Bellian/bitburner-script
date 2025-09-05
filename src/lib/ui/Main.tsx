import { COLORS, React, win } from '../helper'
import { Automations } from './Automations';
import { Cheats } from './Cheats';
import TabNavigation, { Tab } from './components/TabNavigation';
import { MovableScreen } from './components/Window';
import { Dashboard } from './Dashboard';
import { Hacks } from './Hacks';
import { Nodes } from './Nodes';
import { Pools } from './Pools';


interface MainProps {
}

export const Main = ({ }: MainProps) => {
    const [isOpen, setIsOpen] = React.useState(true);

    return (
        <>
            {isOpen &&
                <MovableScreen onReload={() => {
                    // win.__gi.call('exec', 'lib/modules/guiModule.tsx', 'home')
                    // run lib/modules/guiModule.tsx 
                    win.__dom.runInTerminal('home; run lib/modules/guiModule.tsx;')
                }} onClose={() => setIsOpen(false)} name="Bellian's Tools">
                    <TabNavigation defaultIndex={0}>
                        <Tab title="Dashboard">
                            <Dashboard />
                        </Tab>
                        <Tab title="Nodes">
                            <Nodes />
                        </Tab>
                        <Tab title="Pools">
                            <Pools />
                        </Tab>
                        <Tab title="Automations">
                            <Automations />
                        </Tab>
                        <Tab title="Cheats">
                            <Cheats />
                        </Tab>
                    </TabNavigation>
                </MovableScreen>
            }
            <div className="fab">
                <button style={{ position: 'fixed', bottom: '4px', right: '4px', width: '56px', height: '56px', fontSize: '24px', color: COLORS.BACKGROUND, backgroundColor: COLORS.GREEN, border: 'none', cursor: 'pointer' }} onClick={() => { setIsOpen(!isOpen) }}>B+</button>
            </div>
        </>
    );
};