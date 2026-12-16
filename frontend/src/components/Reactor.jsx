import { createPlanetPower } from './planetPower';
import { plasmaSphere, containmentRing } from './containment';
import { createFinale } from '../game/finale';
import { createSockets } from './sockets';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function Reactor({ power = 0.45, warning = false, lives, slots, playable = false, volume = 0, ambient = false, travel = false }) {
  const host = useRef(null);
  const state = useRef({ power, warning, slots, lives, volume });
  useEffect(() => { state.current = { power, warning, slots, lives, volume }; }, [power, warning, slots, lives, volume]);

  useEffect(() => {
    const root = host.current;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (!context) {
      return;
    }
    const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    root.append(canvas);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.z = 8;
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = root;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = 8 / Math.min(1, camera.aspect);
      camera.updateProjectionMatrix();
    });
    resize.observe(root);
    const stars = new THREE.BufferGeometry();
    const positions = Float32Array.from({ length: 3600 }, (_, i) =>
      i % 3 === 2 ? -Math.random() * 14 : (Math.random() - .5) * 24);
    stars.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sky = new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xbadfff, size: .026 }));
    scene.add(sky);
    const finale = playable ? createFinale(scene) : null;
    const light = new THREE.PointLight(0x64efff, 32);
    scene.add(light, new THREE.HemisphereLight(0xcceeff, 0x5744cc, 2));
    const plasma = new THREE.MeshBasicMaterial({ color: 0x77eeff });
    const shell = new THREE.MeshStandardMaterial({ color: 0x34466c, metalness: .45, roughness: .32 });
    const core = plasmaSphere(plasma.color);
    const key = new THREE.DirectionalLight(0xe1f4ff, 3.5);
    key.position.set(-3,4,2);
    scene.add(key);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1,1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { tint: { value: plasma.color } },
      vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 v; uniform vec3 tint; void main(){ gl_FragColor=vec4(tint,pow(max(0.,1.-2.*length(v-.5)),3.)); }'
    }));
    halo.scale.setScalar(6);
    scene.add(halo);
    const violet = new THREE.MeshBasicMaterial({ color: 0x967aff });
    const rings = [1.31,1.81,2.27].map((r,i) =>
      containmentRing(r,i,i === 1 ? violet : plasma,shell));
    const assembly = new THREE.Group();
    assembly.add(core,halo,...rings);
    scene.add(assembly);
    // Share the meshes and shader uniforms across the three menu reactors.
    const satellites = travel ? [-1, 1].map(direction => {
      const model = assembly.clone();
      scene.add(model);
      return { direction, model };
    }) : [];
    const planets = playable ? null : createPlanetPower(scene, [
      assembly, ...satellites.map(({ model }) => model)
    ]);
    const rack = playable ? createSockets(scene,camera,canvas,shell) : null;
    const pulse = new THREE.Mesh(
      new THREE.TorusGeometry(1,.035,8,96),
      new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
    );
    pulse.position.z = .72;
    scene.add(pulse);
    const radiance = new THREE.Mesh(new THREE.PlaneGeometry(6,6), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { charge: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
        varying vec2 v;
        uniform float charge, time;
        void main(){
          float r = length(v);
          float a = atan(v.y,v.x);
          float rays = pow(abs(cos(10.*a + time*.3)), 20.);
          float beam = exp(-abs(v.y)*24. - r*.8);
          float glow = exp(-r*1.6) + .34*rays*exp(-r*.95);
          float rim = exp(-abs(r-1.92)*12.);
          vec3 color = vec3(.13,.95,1.)*(glow + .38*rim)
                     + vec3(1.,.95,.68)*(beam + exp(-r*r*5.));
          gl_FragColor = vec4(color,charge*(1.-smoothstep(2.,2.65,r)));
        }
      `
    }));
    radiance.position.z = .9;
    scene.add(radiance);
    let charge = 0;
    let previous = state.current;
    let age = 1, failed = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let orbit = 0;
    let angle = 0, last = performance.now();
    const target = new THREE.Color();
    renderer.setAnimationLoop(() => {
      const now = performance.now();
      const dt = Math.min(.06, (now-last)/1000);
      last = now;
      const { power, warning, slots, lives, volume } = state.current;
      if (power > previous.power || lives < previous.lives) {
        failed = lives < previous.lives;
        age = 0;
        pulse.material.color.setHex(failed ? 0xff2039 : 0x67ffdf);
      }
      previous = state.current;
      age = Math.min(1, age + dt * 1.45);
      pulse.visible = !reduced.matches && age < 1;
      pulse.scale.setScalar(.48 + age * 2.25);
      pulse.material.opacity = 1 - age;
      assembly.position.x = failed && !reduced.matches ? .14*Math.sin(age*35)*(1-age)**2 : 0;
      const online = power === 1;
      const burst = finale?.update(dt, reduced.matches, online, volume) || 0;
      sky.rotation.z = angle*.024;
      if (ambient) {
        const halfWidth = camera.position.z * Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
        if (travel && !reduced.matches) orbit += dt * Math.PI / 12;
        assembly.position.x = travel ? -Math.max(.9, halfWidth - 2.4)*Math.cos(orbit)
          : -halfWidth*.77;
        assembly.position.y = travel ? .22*Math.sin(orbit*2) : .24*Math.sin(angle);
        light.position.copy(assembly.position);
        for (const { direction, model } of satellites) {
          const upper = direction === 1;
          const phase = upper ? orbit : orbit*.71 + .65;
          const depth = upper ? 1.4 : 2.2 + .45*Math.cos(phase);
          const projection = 1 + depth / camera.position.z;
          const span = Math.max(.7, halfWidth - 1.85);
          // The upper reactor counters the main sweep. The lower one orbits independently.
          const x = upper ? span*Math.cos(phase) : span*Math.sin(phase);
          const y = upper ? 2.14 + .18*Math.sin(phase*2) : -2.08 + .35*Math.cos(phase);
          model.position.set(x*projection, y*projection, -depth);
          model.scale.setScalar(upper ? .29 : .24);
          const spin = upper ? -angle*1.32 : angle*.76;
          model.rotation.set(.2*direction, .26*Math.cos(phase), spin*.23);
          rings.forEach((_,i) => {
            model.children[i+2].rotation.set(.58*Math.sin(spin*.52+i),
              .65*Math.cos(spin*.37+i), spin*(i===1 ? -.27 : .35)+i);
          });
        }
      }
      charge = online ? (reduced.matches ? 1 : Math.min(1, charge + dt*.85)) : 0;
      radiance.visible = online;
      radiance.material.uniforms.charge.value = charge * (1 + .09*Math.sin(angle*2));
      radiance.material.uniforms.time.value = angle;
      halo.scale.setScalar(6 + charge*4 + 11*burst);
      light.intensity = 32 + 40*(1-age) + charge*46 + 160*burst;
      if (!reduced.matches) angle += dt * (.28 + power * .85);
      target.setHex(online ? 0xfff6be : warning ? 0xff2848 : 0x46ddff);
      plasma.color.lerp(target, Math.min(1, dt*10));
      light.color.copy(plasma.color);
      core.scale.setScalar(.79 + power*.27 + .018*Math.sin(angle*3));
      core.material.uniforms.time.value = angle*.82;
      core.rotation.y = angle*.16;
      rings.forEach((ring,i) => {
        const tilt = [.47,-.72,.53][i];
        ring.rotation.set(tilt + .11*Math.sin(angle*.46+i),
          [.54,.32,-.48][i] + .12*Math.cos(angle*.37+i),
          angle*[.34,-.21,.13][i]);
      });
      rack?.update(slots, dt, reduced.matches, charge);
      assembly.scale.setScalar(playable ? .54 + burst*.12 : travel ? .82 : 1.08);
      planets?.(camera, angle*1.65);
      renderer.render(scene,camera);
    });
    return () => {
      renderer.setAnimationLoop(null);
      finale?.dispose();
      rack?.dispose();
      resize.disconnect();
      satellites.forEach(({model}) => {
        model.traverse(obj => { if (obj.isInstancedMesh) obj.dispose(); });
        scene.remove(model);
      });
      scene.traverse(obj => { if (obj.isInstancedMesh) obj.dispose(); obj.geometry?.dispose(); obj.material?.dispose(); });
      renderer.dispose();
      canvas.remove();
    };
  }, [playable, ambient, travel]);
  return <div className={power === 1 ? "reactor online" : "reactor"} ref={host} aria-hidden="true">
    {slots && <div className="panel-grid">{slots.map((kind,i) =>
      <span key={i} className={kind || 'empty'} />)}</div>}
  </div>;
}
