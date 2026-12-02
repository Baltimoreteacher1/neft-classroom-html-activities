// Device annotation for the opt-out switch of the anonymous activity counts. Format and rules: the header of
// device.js and shared/privacy/inventory.mjs.

// @data field=ewl.signals.off store=device purpose="The viewer's choice to turn anonymous activity counts off ('1'). A single on/off setting; it identifies no one and is never sent." retention="until site data is cleared" delete="clear site data, or turn counts back on" source=shared/signals/vocab.js

export {};
