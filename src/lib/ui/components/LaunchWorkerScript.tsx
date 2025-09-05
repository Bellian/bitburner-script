
import { COLORS, React, win } from '../../helper';
import { Button } from './Button';

export const LaunchWorker = () => {
    return <p>Launch the worker script: <Button onClick={() => {
        win.__dom.runInTerminal('home; run index.ts;');
    }}>Launch!</Button></p>
}