import { NS } from "@ns";
import { GlobalContext } from "./lib/globalContext";
import { ResourceModule } from "./lib/modules/resourceModule";
import { HacknetModule } from "./lib/modules/hacknetModule";
import { delay } from "./lib/helper";
import { HackModule } from "./lib/modules/hackModule";
import { RPCModule } from "./lib/modules/rpcModule";
import { main as GUIMain } from "./lib/modules/guiModule";
import { DomInteractionModule } from "./lib/modules/domInteractionModule";

export async function main(ns: NS): Promise<void> {
    if (ns.args[0] && ns.args[0] === 'rpc') {
        await RPCModule.handleCLI(ns);
        return;
    }
    await delay(1000);
    const gi = GlobalContext.createGlobalContext(ns);
    gi.loadPersistentData();

    await ResourceModule.create();
    await HacknetModule.create();
    await HackModule.create();

    await RPCModule.create();

    console.log("All modules initialized.");
    if (ns.args && ns.args[0] === 'restart') {
        ns.tprint("Restart complete.");
    }

    GUIMain(ns);

    await new Promise(resolve => {
        gi.setInterval(async () => {
            const response = await gi.call("ls", 'home');
            if (response.some(f => f === 'reset.ts')) {
                // delete reset file
                await gi.call("rm", 'reset.ts', 'home')
                // restart the script
                ns.exec('index.ts', 'home', {}, 'restart');

                resolve(true);
                ns.tprint("Restarting...");
            }
        }, 1000);
    }); // run for 1 hour
}

