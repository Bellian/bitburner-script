import { NS } from "@ns";
import { GlobalContext } from "./lib/globalContext";
import { ResourceModule } from "./lib/modules/resourceModule";

export async function main(ns: NS): Promise<void> {
    GlobalContext.ns = ns;

    // ns.tprint(`Script running blocking ${ns.getFunctionRamCost}`)

    new ResourceModule();

    // const hackModule = new HackModule();
    // await hackModule.hack("n00dles");

    // const response = await GlobalContext.callRemote('home', "hack", 'n00dles')
    // ns.tprint("analyze hack:", response);

    // await GlobalContext.callRemote('home', "hack", "n00dles")
    // ns.tprint("done hacking n00dles");

    await new Promise(resolve => {
        GlobalContext.setInterval(async () => {
            const response = await GlobalContext.callRemote('home', "ls", 'home')
            ns.print("Files on home:", response);
            if (response.some(f => f === 'reset.ts')) {
                ns.toast('Resetting script...', 'info', 5000);
                // delete reset file
                await GlobalContext.callRemote('home', "rm", 'reset.ts', 'home')
                // restart the script
                await GlobalContext.callRemote('home', "exec", 'index.ts', 'home')

                GlobalContext.kill();
                resolve(true);
            }
        }, 1000);
    }); // run for 1 hour
}

