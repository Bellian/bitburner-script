import { COLORS, doc, React, win } from '../../helper'

interface WindowProps {
    children?: React.JSX.Element | React.JSX.Element[];
    name?: string;
    onClose: () => void;
    onReload: () => void;
}

/*
    margin: 0px;
    font-family: JetBrainsMono, "Courier New", monospace;
    font-weight: 400;
    font-size: 1rem;
    line-height: 1.5;
    color: rgb(250, 255, 223);
*/

function getNumberFromLocalStorage(key: string, defaultValue: number) {
    return parseInt(win.localStorage.getItem(key) ?? defaultValue.toString());
}
function setNumberInLocalStorage(key: string, value: number) {
    win.localStorage.setItem(key, value.toString());
}

export const MovableScreen = ({ children, name = "Window", onClose, onReload }: WindowProps) => {
    const [isOpen, setIsOpen] = React.useState(true);
    const [width, setWidth] = React.useState(getNumberFromLocalStorage(name + '_windowWidth', 800));
    const [height, setHeight] = React.useState(getNumberFromLocalStorage(name + '_windowHeight', 500));
    const [top, setTop] = React.useState(getNumberFromLocalStorage(name + '_windowTop', 20));
    const [left, setLeft] = React.useState(getNumberFromLocalStorage(name + '_windowLeft', 20));
    // no explicit min/max bounds

    return (
        <div style={{ position: 'fixed', display: 'flex', flexDirection: 'column', width: `${width}px`, height: isOpen ? `${height}px` : undefined, fontFamily: 'JetBrainsMono, "Courier New", monospace', backgroundColor: COLORS.BACKGROUND, color: COLORS.FOREGROUND, top: `${top}px`, left: `${left}px`, overflow: 'visible', zIndex: 1600, border: `1px solid ${COLORS.BORDER}` }}>
            <div className="MuiBox-root css-19262ez-header" style={{ userSelect: 'none' }}>
                <div
                    className="drag MuiBox-root css-0"
                    style={{ display: 'flex', flex: 1, cursor: 'grab' }}
                    onPointerDown={(e) => {
                        // don't start drag when interacting with controls (buttons, inputs, etc.)
                        const target = e.target as Element | null;
                        if (target && target.closest && target.closest('button, input, textarea, select')) return;

                        e.preventDefault();
                        const pe = e as React.PointerEvent;
                        const startX = pe.clientX;
                        const startY = pe.clientY;
                        const startLeft = left;
                        const startTop = top;

                        const moveHandler = (ev: PointerEvent) => {
                            const dx = ev.clientX - startX;
                            const dy = ev.clientY - startY;
                            setLeft(startLeft + dx);
                            setTop(startTop + dy);
                            setNumberInLocalStorage(name + '_windowLeft', startLeft + dx);
                            setNumberInLocalStorage(name + '_windowTop', startTop + dy);
                        };

                        const upHandler = () => {
                            if (moveHandler) win.removeEventListener('pointermove', moveHandler);
                            if (upHandler) win.removeEventListener('pointerup', upHandler);
                            try { doc.body.style.cursor = ''; } catch { /* ignore */ }
                        };

                        // show dragging cursor
                        try { doc.body.style.cursor = 'grabbing'; } catch { /* ignore */ }

                        win.addEventListener('pointermove', moveHandler);
                        win.addEventListener('pointerup', upHandler);
                        try { (e.target as Element).setPointerCapture?.((e as React.PointerEvent).pointerId); } catch { /* ignore */ }
                    }}
                >
                    <div className="MuiBox-root css-19262ez-header" style={{ display: 'flex', flex: 1 }}>
                        <svg className="MuiSvgIcon-root MuiSvgIcon-colorSecondary MuiSvgIcon-fontSizeMedium css-11dx3ry-icon" focusable="false" aria-hidden="true" viewBox="0 0 24 24" data-testid="EqualizerIcon"><path d="M10 20h4V4h-4v16zm-6 0h4v-8H4v8zM16 9v11h4V9h-4z"></path></svg>

                        <p className="MuiTypography-root MuiTypography-body1 css-156sm58">{name}</p>


                        <button onClick={() => onReload()} style={{ padding: '0 0.6rem' }} className="MuiButtonBase-root MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeSmall MuiButton-textSizeSmall MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeSmall MuiButton-textSizeSmall css-1stirav-visibilityToggle" tabIndex={0} type="button" aria-label="expand or collapse character overview">
                            <span className="">⟳</span>
                        </button>
                        <button onClick={() => onClose()} style={{ padding: '0 0.6rem', margin: "0 0.25rem" }} className="MuiButtonBase-root MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeSmall MuiButton-textSizeSmall MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeSmall MuiButton-textSizeSmall css-1stirav-visibilityToggle" tabIndex={0} type="button" aria-label="expand or collapse character overview">
                            <span className="">X</span>
                        </button>
                        <button onClick={() => setIsOpen(!isOpen)} className="MuiButtonBase-root MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeSmall MuiButton-textSizeSmall MuiButton-root MuiButton-text MuiButton-textPrimary MuiButton-sizeSmall MuiButton-textSizeSmall css-1stirav-visibilityToggle" tabIndex={0} type="button" aria-label="expand or collapse character overview">
                            {isOpen && <svg className="MuiSvgIcon-root MuiSvgIcon-colorSecondary MuiSvgIcon-fontSizeMedium css-gsuung-icon" focusable="false" aria-hidden="true" viewBox="0 0 24 24" data-testid="KeyboardArrowUpIcon"><path d="M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z"></path></svg>}
                            {!isOpen && <svg className="MuiSvgIcon-root MuiSvgIcon-colorSecondary MuiSvgIcon-fontSizeMedium css-gsuung-icon" focusable="false" aria-hidden="true" viewBox="0 0 24 24" data-testid="KeyboardArrowDownIcon"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"></path></svg>}
                            <span className="MuiTouchRipple-root css-w0pj6f"></span>
                        </button>
                    </div>
                </div>
            </div>
            {isOpen && <>
                <div className="b-window-content" style={{ borderTop: `1px solid ${COLORS.BORDER}`, overflowY: 'auto', overflowX: 'hidden', flex: '1', display: 'flex', flexDirection: 'column' }}>
                    {children}
                </div>
                <div
                    className="resizer"
                    style={{ position: 'absolute', bottom: '-2px', right: '-2px', height: '15px', width: '15px', borderBottom: `3px solid ${COLORS.GREEN}`, borderRight: `3px solid ${COLORS.GREEN}`, cursor: 'pointer' }}
                    onPointerDown={(e) => {
                        // start drag
                        e.preventDefault();
                        const pe = e as React.PointerEvent;
                        const startXRef = pe.clientX;
                        const startYRef = pe.clientY;
                        const startWidthRef = width;
                        const startHeightRef = height;

                        // stable handlers stored in refs so we can remove them later
                        const moveHandlerRef = (ev: PointerEvent) => {
                            const dx = ev.clientX - startXRef;
                            const dy = ev.clientY - startYRef;
                            setWidth(startWidthRef + dx);
                            setHeight(startHeightRef + dy);
                            setNumberInLocalStorage(name + '_windowWidth', startWidthRef + dx);
                            setNumberInLocalStorage(name + '_windowHeight', startHeightRef + dy);
                        };

                        const upHandlerRef = (ev: PointerEvent) => {
                            if (moveHandlerRef) win.removeEventListener('pointermove', moveHandlerRef);
                            if (upHandlerRef) win.removeEventListener('pointerup', upHandlerRef);
                            // restore cursor
                            try { doc.body.style.cursor = ''; } catch { /* ignore */ }
                        };

                        // set global cursor to indicate resize

                        if (moveHandlerRef) win.addEventListener('pointermove', moveHandlerRef);
                        if (upHandlerRef) win.addEventListener('pointerup', upHandlerRef);
                        // capture the pointer for the element when supported
                        try { (e.target as Element).setPointerCapture?.((e as React.PointerEvent).pointerId); } catch { /* ignore */ }
                    }}
                ></div>
            </>}
        </div >
    );
};