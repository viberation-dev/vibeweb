/**
 * How the directory's filter options are drawn: one dropdown, or every
 * option as a chip.
 *
 * The page is cached and the same for everyone, so the choice lives in the
 * browser as an attribute on <html>, set before paint the way the theme is.
 * A member's choice is kept in localStorage; a visitor's lasts the session.
 */
export const FILTER_LAYOUT_KEY = "viberation-filter-layout";

/** Present on <html> when chips are on. */
export const FILTER_CHIPS_ATTR = "data-filter-chips";

/** Inlined in <head>, after the script that sets `data-member`. */
export const FILTER_LAYOUT_INIT_SCRIPT = `try{var e=document.documentElement;if((e.hasAttribute("data-member")?localStorage:sessionStorage).getItem("${FILTER_LAYOUT_KEY}")==="chips")e.setAttribute("${FILTER_CHIPS_ATTR}","")}catch(_){}`;
