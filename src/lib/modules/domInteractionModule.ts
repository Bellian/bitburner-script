import { LocationName } from "@ns";
import { delay, doc, win } from "../helper";

export class DomInteractionModule {
    static doesUpdate = false

    async init() {
        console.log("DOM Interaction Module initialized");
        win.__dom = this;
    }

    // OVERPAYS

    isBlockingWindowPresent() {
        return !!this.getOutOfFocusButton()
    }

    private getOutOfFocusButton() {
        return this.getElementIfMatchesContent<HTMLButtonElement>('button', 'Do something else simultaneously');
    }

    isWorkingWindowPresent() {
        return this.getElementIfMatchesContent('h6', 'You are currently working') !== null;
    }

    removeOverlays() {
        this.getElementsIfExists('.MuiBackdrop-root.MuiModal-backdrop').forEach(el => el.click())
    }

    // OVERVIEW

    private isOverviewOpen() {
        const content = this.getOverviewContent();
        return content && content.classList.contains('MuiCollapse-entered');
    }

    private getOverviewContent(): HTMLElement | null {
        return this.getElementIfMatchesContent('.MuiTypography-root.MuiTypography-body1.css-156sm58', 'Overview')?.parentElement?.parentElement?.parentElement?.querySelector<HTMLElement>('.MuiCollapse-root') ?? null;
    }

    private getOverviewExpandButton(): HTMLButtonElement | null {
        return this.getElementIfMatchesContent('.MuiTypography-root.MuiTypography-body1.css-156sm58', 'Overview')?.parentElement?.querySelector('button') ?? null;
    }

    private async toggleOverview() {
        const button = this.getOverviewExpandButton();
        if (button) {
            this.dispatchClick(button.children[0]);
            await delay(100);
        }
    }

    private getOverviewFocusButton() {
        return this.getOverviewContent()?.querySelector<HTMLButtonElement>('button.MuiButton-textPrimary') ?? null;
    }

    dispatchClick(element: Element | null) {
        if (element) {
            element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        }
    }

    // QUICK FILTERS

    getElementIfExists<T extends HTMLElement>(filter: string, container?: Document | HTMLElement) {
        if (!container) {
            container = doc;
        }
        return container.querySelector<T>(filter) ?? undefined
    }
    getElementsIfExists<T extends HTMLElement>(filter: string, container?: Document | HTMLElement) {
        if (!container) {
            container = doc;
        }
        return [...container.querySelectorAll<T>(filter)]
    }
    getElementIfMatchesContent<T extends HTMLElement>(filter: string, content: string, container?: Document | HTMLElement): T | undefined {
        let element: T | null = null;
        if (!container) {
            container = doc;
        }
        [...container?.querySelectorAll<T>(filter)].forEach(el => {
            const text = el.innerText;
            if (text.includes(content)) {
                element = el;
            }
        });
        return element ?? undefined;
    }

    getElementWithAriaLabel<T extends HTMLElement>(label: string) {
        return doc.querySelector<T>(`[aria-label="${label}"]`) ?? undefined;
    }

    // AREAS

    getGameArea() {
        return this.getElementIfExists('.MuiBox-root.css-1mojy8p-root') ?? undefined;
    }
    getMenu() {
        return this.getElementIfExists('.MuiDrawer-root.MuiDrawer-docked.css-v3syqg') ?? undefined;
    }

    // MENUING

    findMenuButton(label: string) {
        return this.getElementIfMatchesContent<HTMLButtonElement>('.MuiButtonBase-root.MuiListItem-root.MuiListItem-gutters.MuiListItem-padding.MuiListItem-button', label);
    }
    findActiveMenuButton() {
        return this.getElementIfExists<HTMLButtonElement>('.MuiButtonBase-root.MuiListItem-root.MuiListItem-gutters.MuiListItem-padding.MuiListItem-button.css-jycw4o-listitem-active');
    }
    async navigateMenu(label: string) {
        const element = this.findMenuButton(label)
        element?.click();
        await delay(100);
        return !!element;
    }
    async navigateMenuTerminal() {
        return await this.navigateMenu('Terminal')
    }
    async navigateMenuFactions() {
        return await this.navigateMenu('Factions')
    }
    async navigateMenuAugmentations() {
        return await this.navigateMenu('Augmentations')
    }
    async navigateMenuCity() {
        return await this.navigateMenu('City')
    }
    async navigateMenuTravel() {
        return await this.navigateMenu('Travel')
    }
    async navigateMenuJob() {
        return await this.navigateMenu('Job')
    }


    // actions

    async focus() {
        if (!this.isOverviewOpen()) {
            await this.toggleOverview();
        }
        this.getOverviewFocusButton()?.click();
        await delay(100);
    }

    async unfocus() {
        const button = this.getOutOfFocusButton();
        if (button) {
            button.click();
        }
    }

    // MAP

    getCityName() {
        return this.getElementIfExists(this.buildClasses('MuiTypography-root MuiTypography-body1 css-1vn74cx'), this.getGameArea());
    }

    async travelCity(label: City) {
        await this.navigateMenuCity();
        const city = this.getElementIfMatchesContent(this.buildClasses('MuiTypography-root MuiTypography-body1 css-1vn74cx'), CityLLabelToFull[label]);
        if (city) {
            // we are in this city!
            return;
        }
        await this.navigateMenuTravel();
        this.getElementIfMatchesContent(this.buildClasses('css-bm9qx3-travel'), label)?.click();
        await delay(100);
        this.getElementIfMatchesContent(this.buildClasses('MuiButtonBase-root MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeMedium MuiButton-textSizeMedium MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeMedium MuiButton-textSizeMedium css-1d6cey9'), 'Travel')?.click()
        await delay(100);
        this.removeOverlays();
    }

    async goCityBuilding(label: LocationName) {
        await this.navigateMenuCity();
        this.getElementWithAriaLabel<HTMLButtonElement>(label)?.click();
        await delay(100);
    }
    async goCityBuildingChoice(labels: string[]) {
        await this.navigateMenuCity();
        for (const label of labels) {
            this.getElementWithAriaLabel<HTMLButtonElement>(label)?.click();
        }
        await delay(100);
    }

    async buyThor() {
        await this.unfocus()
        const active = this.findActiveMenuButton();
        await this.navigateMenuCity();
        const city = this.getCityName();
        console.log(city?.innerText);
        if (['Chongqing', 'New Tokyo'].includes(city?.innerText!)) {
            await this.travelCity(City.Sector12);
        }
        await this.goCityBuildingChoice([
            win.__gi.ns.enums.LocationName.Sector12AlphaEnterprises,
            win.__gi.ns.enums.LocationName.AevumFulcrumTechnologies,
            win.__gi.ns.enums.LocationName.VolhavenOmniTekIncorporated,
            win.__gi.ns.enums.LocationName.IshimaOmegaSoftware,
        ]);
        await delay(100);
        this.getElementIfMatchesContent<HTMLButtonElement>('button', 'Purchase TOR router', this.getGameArea() ?? undefined)?.click();
        await delay(100);
        this.removeOverlays();
        await delay(100);
        active?.click();
    }

    // HELPERS
    buildClasses(input: string) {
        return input.split(' ').map(word => `.${word}`).join('');
    }
}

export enum City {
    NewTokyo = 'N',
    Aevum = 'A',
    Sector12 = 'S',
    Volhaven = 'V',
    Chongqing = "C",
    Ishima = "I",
}
export enum CityLLabelToFull {
    N = 'New Tokyo',
    A = 'Aevum',
    S = 'Sector-12',
    V = 'Volhaven',
    C = "Chongqing",
    I = "Ishima",
}

const worplaces = {
    'FoodNStuff': {
        city: City.Sector12,
        money: 12,
        button: 'Apply to be an Employee',
    },
    'Blade Industries': {
        city: City.Sector12,
        hacking: 225,
        money: 52,
        button: 'Apply for Software Engineering Intern Job',
    },
    'MegaCorp': {
        city: City.Sector12,
        hacking: 250,
        money: 57,
        button: 'Apply for Software Engineering Intern Job',
    },
    'cia': {
        city: City.Sector12,
        hacking: 250,
        money: 57,
        button: 'Apply for Software Engineering Intern Job',
    },
    'Alpha Enterprises': {
        city: City.Sector12,
        hacking: 100,
        money: 28,
        button: 'Apply for Software Engineering Intern Job',
        promitions: [
            {
                button: 'Apply for Junior Software Engineer Job',
                money: 69,
                hacking: 150,
            }
        ],
    },
}
