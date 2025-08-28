import { NS } from "@ns";
import { GlobalContext } from "./lib/globalContext";
import { ResourceModule } from "./lib/modules/resourceModule";
import { HacknetModule } from "./lib/modules/hacknetModule";
import { delay } from "./lib/helper";

export async function main(ns: NS): Promise<void> {
    if (ns.args && ns.args[0] === 'restart') {
        await delay(1000);
    }
    GlobalContext.ns = ns;

    // new ResourceModule();
    new HacknetModule();

    // init all modules
    await GlobalContext.doInit();

    console.log("All modules initialized.");

    await new Promise(resolve => {
        GlobalContext.setInterval(async () => {
            const response = await GlobalContext.callRemote('home', "ls", 'home');
            if (response.some(f => f === 'reset.ts')) {
                // delete reset file
                await GlobalContext.callRemote('home', "rm", 'reset.ts', 'home')
                // restart the script
                ns.exec('index.ts', 'home', {}, 'restart');

                GlobalContext.kill();
                resolve(true);
            }
        }, 1000);
    }); // run for 1 hour
}

