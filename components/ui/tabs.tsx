"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";

/**
 * Base UI's tabs, which bring the roles, arrow keys and focus handling.
 * Unstyled: a tab strip looks different everywhere it is used, so style the
 * open tab with `data-active:`.
 *
 * Panels stay in the page while closed, so their links and text are in the
 * server-rendered HTML.
 */
function Tabs(props: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root {...props} />;
}

function TabsList(props: TabsPrimitive.List.Props) {
  return <TabsPrimitive.List activateOnFocus {...props} />;
}

function Tab(props: TabsPrimitive.Tab.Props) {
  return <TabsPrimitive.Tab {...props} />;
}

function TabsPanel(props: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel keepMounted {...props} />;
}

export { Tabs, TabsList, Tab, TabsPanel };
