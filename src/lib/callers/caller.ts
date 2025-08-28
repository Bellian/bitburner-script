import { NS } from "@ns";

export async function main(ns: NS): Promise<void> {
    const func = ns.args[0] as string;
    const cost = ns.args[1] as number;
    const port = ns.args[2] as number;
    const mid = ns.args[3] as number;
    const args = ns.args.slice(4)
    try {
        ns.ramOverride(cost);
        if (typeof ns[func] === 'function') {
            const data = await ns[func].apply(ns, args);
            ns.writePort(port, {
                mid,
                data
            });
            return;
        }
        ns.writePort(port, {
            mid,
            data: ns[func]
        });
    } catch (error) {
        ns.toast(`Error in ${func}: ${(error as Error).message}`, 'error');
        ns.writePort(port, {
            mid,
            error
        });
    }
}

