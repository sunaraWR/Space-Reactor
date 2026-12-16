import { SOCKET_COUNT } from '../game/rules';
import * as THREE from 'three';

export function createSockets(scene, camera, canvas, shell) {
  const rack = new THREE.Group();
  scene.add(rack);
  const metal = new THREE.MeshStandardMaterial({color: 0x172943, metalness: .6});
  const cyan = new THREE.MeshStandardMaterial({color: 0x8fffff, emissive: 0x009bc9});
  const purple = new THREE.MeshStandardMaterial({color: 0xe0bcff, emissive: 0x7627df});
  const silver = new THREE.MeshStandardMaterial({color: 0xb5cced});
  const white = new THREE.MeshBasicMaterial({color: 0xffffff});
  const mesh = (parent, geometry, material, z) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.z = z;
    parent.add(part);
    return part;
  };
  for (const radius of [1.73,2.14,2.61]) {
    mesh(rack, new THREE.TorusGeometry(radius,.045,8,128),shell,-.18);
  }
  const powered = new THREE.MeshBasicMaterial({color:0x85fff5});
  const sockets = Array.from({length:SOCKET_COUNT}, (_,i) => {
    const a = i*2*Math.PI/SOCKET_COUNT;
    const slot = new THREE.Group();
    slot.position.set(2.15*Math.sin(a),2.15*Math.cos(a),0);
    slot.scale.setScalar(.82);
    rack.add(slot);
    const base = mesh(slot,new THREE.CylinderGeometry(.38,.34,.21,12),metal,-.08);
    base.rotation.x = Math.PI/2;
    const rim = mesh(slot,new THREE.TorusGeometry(.354,.032,6,12),shell,.045);
    const cell = mesh(slot,new THREE.SphereGeometry(.265,24,16),cyan,.17);
    mesh(cell,new THREE.TorusGeometry(.26,.018,6,32),silver,0).rotation.x = 1;
    const chip = mesh(slot,new THREE.BoxGeometry(.48,.48,.18),purple,.16);
    mesh(chip,new THREE.BoxGeometry(.29,.29,.03),metal,.096);
    mesh(chip,new THREE.BoxGeometry(.21,.21,.04),purple,.115);
    for (const side of [-1,1]) {
      for (const y of [-.13,0,.13]) {
        mesh(chip,new THREE.BoxGeometry(.07,.045,.05),silver,0).position.set(side*.27,y,0);
      }
    }
    return {base,rim,cell,chip};
  });
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
  }
  function mark(event) {
    point(event);
    ray.setFromCamera(pointer,camera);
    const hit = ray.intersectObjects(sockets.map(s=>s.base),false)[0];
    const slot = sockets.find(s=>s.base===hit?.object);
    if (slot && (slot.cell.visible || slot.chip.visible)) {
      slot.rim.material = slot.rim.material === white ? shell : white;
    }
  }
  canvas.addEventListener('pointermove',point);
  canvas.addEventListener('pointerdown',mark);
  let previous = null, elapsed = 0;
  return {
    update(slots,dt,reduced,charge) {
      if (previous !== slots) {
        previous = slots;
        elapsed = 0;
        sockets.forEach(({cell,chip,rim},i)=>{
          cell.visible = slots?.[i] === 'cell';
          chip.visible = slots?.[i] === 'chip';
          rim.material = shell;
        });
      }
      elapsed += dt;
      rack.rotation.x = reduced ? 0 : -.17-pointer.y*.09;
      rack.rotation.y = reduced ? 0 : pointer.x*.15;
      sockets.forEach(({cell,chip,rim},i)=>{
        if (charge > i / SOCKET_COUNT) {
          chip.visible = false;
          cell.visible = true;
          cell.material = powered;
          rim.material = white;
        } else {
          cell.material = cyan;
        }
        const t = reduced ? 1 : Math.min(1,elapsed*3);
        cell.position.z = chip.position.z = .16 + (1-t)**2*.45 +
          (reduced ? 0 : .035*Math.sin(elapsed*2+i));
      });
    },
    dispose() {
      canvas.removeEventListener('pointermove',point);
      canvas.removeEventListener('pointerdown',mark);
      white.dispose();
      powered.dispose();
    }
  };
}
