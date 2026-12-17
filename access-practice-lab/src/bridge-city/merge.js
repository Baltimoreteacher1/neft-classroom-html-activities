// Bridge City's saved shape and how two copies join. The functions live in src/store.js, which already
// loads on every page to import a backup. Re-exported here so the city and its tests keep this path,
// without a second modulepreload on every route.
export { CITY_KEY, isObject, mergeCity, validCity, cleanCity as clean } from "../store.js";
