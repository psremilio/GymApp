import { registerRootComponent } from 'expo';

import ThemeBootstrap from './src/ThemeBootstrap';

// ThemeBootstrap laedt zuerst die gespeicherte Darstellung (Hell/Dunkel/System) und danach App.js,
// damit alle StyleSheets mit den richtigen Farben entstehen.
registerRootComponent(ThemeBootstrap);
