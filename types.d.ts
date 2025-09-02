import React from "react";
import ReactDOM from "react-dom";
import { GlobalContext } from "/lib/globalContext";
import { HackModule } from "/lib/modules/hackModule";
import { HacknetModule } from "/lib/modules/hacknetModule";
import { ResourceModule } from "/lib/modules/resourceModule";
import { DomInteractionModule } from "/lib/modules/domInteractionModule";

export { }; // Ensure this file is treated as a module

declare global {
    interface Window {
        React: typeof React;
        ReactDOM: typeof ReactDOM;
        __gi: GlobalContext;
        __hack: HackModule;
        __hacknet: HacknetModule;
        __resource: ResourceModule;
        __UI: { timeout?: any };
        __dom: DomInteractionModule;
    }

    type ReactType = typeof React;
    type WWWINDOW = typeof Window;
    type DDDocument = typeof Document;
}