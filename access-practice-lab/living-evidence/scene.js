// Scene draws authored relative positions only. It does not model the movement of water.
export async function mountScene(host, onFailure, recommendation = '') {
  let renderer, observer;
  try {
    const THREE = await import('/assets/vendor/three-0.160.0/build/three.module.js');
    const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
    if (!context) throw new Error('WebGL unavailable');
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    host.replaceChildren(canvas);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#d7ebe1');
    const camera = new THREE.OrthographicCamera(-6, 6, 4, -4, 0.1, 100); camera.position.set(9, 10, 12); camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x60785b, 2));
    const add = (w,h,d,x,y,z,color) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshLambertMaterial({color})); mesh.position.set(x,y,z); scene.add(mesh); return mesh; };
    add(11,.2,7,0,-.15,0,'#8eaf7d'); const path = add(4,.12,6,-2,.22,0,'#a9b2ac'); path.rotation.z = -.09; add(3,.45,3,2,.25,-.6,recommendation.includes('rain garden')?'#b68537':'#765b3e');
    for (const x of [1.1,2,2.9]) for (const z of [-1.3,-.4,.5]) add(.24,.55,.24,x,.7,z,'#397b46');
    add(1,.04,.65,.2,.03,2,'#3d777d'); add(.6,.05,.6,1,.03,2,recommendation.includes('drain')?'#e0a331':'#4c5652');
    const draw = () => { if (!host.isConnected) return; const w=host.clientWidth,h=host.clientHeight; if (!w||!h) return; renderer.setSize(w,h,false); const aspect=w/h; camera.left=-4.5*aspect; camera.right=4.5*aspect; camera.top=4.5; camera.bottom=-4.5; camera.updateProjectionMatrix(); renderer.render(scene,camera); };
    observer = new ResizeObserver(draw); observer.observe(host); draw();
    const lost = (event) => { event.preventDefault(); dispose(); onFailure(); }; canvas.addEventListener('webglcontextlost',lost,{once:true});
    function dispose() { observer?.disconnect(); scene.traverse((o)=>{ o.geometry?.dispose(); if (Array.isArray(o.material)) o.material.forEach((m)=>m.dispose()); else o.material?.dispose(); }); renderer?.dispose(); }
    return { setView(view) { camera.position.set(...(view === 'side' ? [10,4,12] : [9,10,12])); camera.lookAt(0,0,0); draw(); }, dispose };
  } catch { observer?.disconnect(); renderer?.dispose(); onFailure(); return null; }
}
