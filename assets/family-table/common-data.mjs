// The words shared by every lesson, loaded once.
const res = await fetch("/assets/family-table/common.json");
if (!res.ok) throw new Error(`family-table: words did not load (${res.status})`);
export default await res.json();
