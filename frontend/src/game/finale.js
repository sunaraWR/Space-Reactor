import * as THREE from 'three';

function boom(ctx, volume) {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const bass = ctx.createOscillator();
  bass.frequency.setValueAtTime(155, now);
  bass.frequency.exponentialRampToValueAtTime(34, now + .48);
  const noise = ctx.createBufferSource();
  noise.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random()*2-1;
  const filter = ctx.createBiquadFilter();
  filter.frequency.setValueAtTime(6200, now);
  filter.frequency.exponentialRampToValueAtTime(140, now + 1.2);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume*.48, now+.012);
  gain.gain.exponentialRampToValueAtTime(.0001, now+1.85);
  bass.connect(gain);
  noise.connect(filter).connect(gain);
  gain.connect(ctx.destination);
  bass.start(now);
  bass.stop(now+2);
  noise.start(now);
}

export function createFinale(scene) {
  let audio;
  function unlock() {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(()=>{});
  }
  window.addEventListener('pointerdown',unlock);
  window.addEventListener('keydown',unlock);
  const geometry = new THREE.BufferGeometry();
  const points = [], colors = [];
  for (let i=0; i<850; i++) {
    const p = new THREE.Vector3().randomDirection().multiplyScalar(.5+Math.random()*3.8);
    points.push(p.x,p.y,p.z*.65);
    colors.push(...(i%3 ? [1,.65,.2] : [.35,.92,1]));
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const options = {transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
  const sparks = new THREE.Points(geometry,new THREE.PointsMaterial({...options,vertexColors:true,size:.044}));
  const shock = new THREE.Mesh(new THREE.TorusGeometry(1,.035,8,128),
    new THREE.MeshBasicMaterial({...options,color:0xffe8ac}));
  shock.position.z = .95;
  scene.add(sparks,shock);
  let elapsed = 0, fired = false;
  return {
    update(dt, reduced, online, volume) {
      elapsed = online ? elapsed+dt : 0;
      const t = elapsed-1.2;
      if (!online) fired = false;
      if (t>=0 && !fired) {
        fired = true;
        if (volume>0) boom(audio,volume);
      }
      sparks.visible = shock.visible = !reduced && t>=0 && t<2;
      if (!sparks.visible) return 0;
      sparks.scale.setScalar(1-Math.exp(-2.6*t));
      sparks.material.opacity = (1-t/2)**2;
      shock.scale.setScalar(.25+4.8*t);
      shock.material.opacity = Math.max(0,1-t*1.6);
      return Math.exp(-5*t);
    },
    dispose() {
      window.removeEventListener('pointerdown',unlock);
      window.removeEventListener('keydown',unlock);
      audio?.close();
    }
  };
}
