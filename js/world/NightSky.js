export function install({ THREE, scene }) {
  const objects = [];
  const skyUniforms = { uTime: { value: 0 } };
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      float wave(float x,float t){ return sin(x*8.0+t*0.24)*0.025+sin(x*17.0-t*0.18)*0.012; }
      void main(){
        vec3 base=mix(vec3(0.018,0.035,0.085),vec3(0.075,0.095,0.19),smoothstep(0.05,0.9,vUv.y));
        float curtain=0.0;
        for(int i=0;i<3;i++){
          float fi=float(i);
          float line=0.68+fi*0.065+wave(vUv.x,uTime+fi*2.1);
          float band=exp(-pow((vUv.y-line)*19.0,2.0));
          float drift=0.62+0.38*sin(vUv.x*10.0+uTime*0.35+fi*2.0);
          curtain+=band*drift*(0.48-fi*0.09);
        }
        vec3 aurora=mix(vec3(0.10,0.88,0.64),vec3(0.40,0.38,0.92),0.5+0.5*sin(vUv.x*5.0+uTime*0.12));
        base+=aurora*curtain*0.58;
        float horizon=smoothstep(0.12,0.36,vUv.y);
        gl_FragColor=vec4(base*horizon+base*(1.0-horizon)*0.42,1.0);
      }`
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(65, 48, 32), skyMaterial);
  dome.frustumCulled = false; scene.add(dome); objects.push(dome);
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = [];
  let seed = 927451;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 520; i++) {
    const y = random() * 0.96 + 0.03;
    const angle = random() * Math.PI * 2;
    const r = 57;
    const horizontal = Math.sqrt(1 - y * y) * r;
    starPositions.push(Math.cos(angle) * horizontal, y * r, Math.sin(angle) * horizontal);
  }
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xe8f2ff, size: 0.13, transparent: true, opacity: 0.88, sizeAttenuation: true }));
  scene.add(stars); objects.push(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.65, 20, 16), new THREE.MeshBasicMaterial({ color: 0xffefcc }));
  moon.position.set(-23, 27, -42); scene.add(moon); objects.push(moon);
  const moonGlow = new THREE.Mesh(new THREE.SphereGeometry(2.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xbad7ff, transparent: true, opacity: 0.08, depthWrite: false }));
  moonGlow.position.copy(moon.position); scene.add(moonGlow); objects.push(moonGlow);
  // Fireflies are confined to the unlit rear garden near the locked shed.
  const flyPositions = [];
  for (let i = 0; i < 34; i++) flyPositions.push(5 + random() * 10, 0.35 + random() * 1.8, -8 - random() * 11);
  const flyGeometry = new THREE.BufferGeometry();
  flyGeometry.setAttribute('position', new THREE.Float32BufferAttribute(flyPositions, 3));
  const flyMaterial = new THREE.PointsMaterial({ color: 0xffe995, size: 0.19, transparent: true, opacity: 0.22, depthWrite: false, sizeAttenuation: true });
  const fireflies = new THREE.Points(flyGeometry, flyMaterial); scene.add(fireflies); objects.push(fireflies);
  let time = 0;
  stars.onBeforeRender = () => {
    time += 0.001;
    skyUniforms.uTime.value = time;
    flyMaterial.opacity = 0.18 + 0.48 * (0.5 + 0.5 * Math.sin(time * 2.2));
  };
  return () => {
    for (const object of objects) { scene.remove(object); object.geometry?.dispose(); object.material?.dispose(); }
    skyMaterial.dispose();
  };
}
