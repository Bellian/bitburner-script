import { NS } from "@ns";
import { React, ReactDOM, doc, win } from '../helper';
import { Main } from "../ui/Main";
import { DomInteractionModule } from "./domInteractionModule";

function render(container?: HTMLElement | null) {
    if (!container) {
        container = doc['create' + 'Element']('div')! as HTMLElement;
        container.id = 'bellian-root';
        doc.body.appendChild(container);
    }
    ReactDOM.render(<Main />, container);
    (new DomInteractionModule()).init();
    return container;
}

win.__UI = win.__UI ?? { timeout: undefined };

export async function main(ns: NS): Promise<void> {
    // remove old timeout and reload ui.
    if (win.__UI.timeout) {
        clearInterval(win.__UI.timeout);
    }
    render(doc.getElementById('bellian-root'));

    win.__UI.timeout = setInterval(() => {
        if (!doc.getElementById('bellian-root')) {
            render();
        }
    }, 1000);

}