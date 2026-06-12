import React, { createContext, useContext, useRef, useCallback, useEffect } from 'react';

interface PanelRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

interface PanelMaskContextType {
    panelRectsRef: React.MutableRefObject<PanelRect[]>;
    panelElementsRef: React.MutableRefObject<Set<HTMLElement>>;
    registerPanel: (el: HTMLElement) => () => void;
}

const PanelMaskContext = createContext<PanelMaskContextType>({
    panelRectsRef: { current: [] } as React.MutableRefObject<PanelRect[]>,
    panelElementsRef: { current: new Set<HTMLElement>() } as React.MutableRefObject<Set<HTMLElement>>,
    registerPanel: () => () => {},
});

export function PanelMaskProvider({ children }: { children: React.ReactNode }) {
    const panelsRef = useRef<Set<HTMLElement>>(new Set());
    const panelRectsRef = useRef<PanelRect[]>([]);
    const observersRef = useRef<Map<HTMLElement, ResizeObserver>>(new Map());

    const updateRects = useCallback(() => {
        panelRectsRef.current = Array.from(panelsRef.current).map(el => {
            const { left, top, width, height } = el.getBoundingClientRect();
            return { left, top, width, height };
        });
    }, []);

    const registerPanel = useCallback((el: HTMLElement) => {
        panelsRef.current.add(el);
        updateRects();

        // ResizeObserver fires after initial layout settles and on any subsequent
        // size change (e.g. images loading, font swap) — fixes the stale rect on mount.
        const ro = new ResizeObserver(() => updateRects());
        ro.observe(el);
        observersRef.current.set(el, ro);

        return () => {
            panelsRef.current.delete(el);
            ro.disconnect();
            observersRef.current.delete(el);
            updateRects();
        };
    }, [updateRects]);

    useEffect(() => {
        window.addEventListener('scroll', updateRects, { passive: true });
        window.addEventListener('resize', updateRects);
        return () => {
            window.removeEventListener('scroll', updateRects);
            window.removeEventListener('resize', updateRects);
        };
    }, [updateRects]);

    return (
        <PanelMaskContext.Provider value={{ panelRectsRef, panelElementsRef: panelsRef, registerPanel }}>
            {children}
        </PanelMaskContext.Provider>
    );
}

export function usePanelMask() {
    return useContext(PanelMaskContext);
}

/** Attach the returned ref to any glassmorphism panel div to register it as a
 *  flow-field viewport. The panel's bounding rect will be used as the clip
 *  region in the global canvas, so particles are only rendered inside it. */
export function usePanelRegistration() {
    const ref = useRef<HTMLDivElement>(null);
    const { registerPanel } = usePanelMask();
    useEffect(() => {
        if (!ref.current) return;
        return registerPanel(ref.current);
    }, [registerPanel]);
    return ref;
}
