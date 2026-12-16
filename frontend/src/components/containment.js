import * as THREE from 'three';

export function plasmaSphere(tint) {
  const material = new THREE.ShaderMaterial({
    uniforms: { tint: { value: tint }, time: { value: 0 } },
    vertexShader: `
      varying vec3 p;
      varying float facing;
      void main() {
        p = normal;
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        facing = dot(normalize(normalMatrix * normal), normalize(-eye.xyz));
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec3 p;
      varying float facing;
      uniform vec3 tint;
      uniform float time;
      float field(vec3 q) {
        float f = 0.;
        float strength = .54;
        for (int i = 0; i < 5; i++) {
          q += .53*sin(q.yzx*1.7 + time);
          f += strength*dot(sin(q),cos(q.zxy))*.55;
          q = q.zxy*1.91 + 1.8;
          strength *= .55;
        }
        return f;
      }
      void main() {
        vec3 q = normalize(p)*3.6;
        float n = field(q + vec3(time*.28,0.,0.));
        float veins = exp(-12.*abs(n + .08*sin(q.y*3.+time)));
        float edge = pow(1.-clamp(facing,0.,1.), 2.);
        vec3 base = mix(vec3(.018,.034,.19),tint, smoothstep(-.65,.6,n)*.76);
        vec3 color = base + tint*(veins*.85 + edge*1.7) + vec3(.8,.94,1.)*(edge*edge + .34*pow(veins,4.));
        gl_FragColor = vec4(color,1.);
      }`
  });
  return new THREE.Mesh(new THREE.SphereGeometry(.98,80,48),material);
}

export function containmentRing(radius, index, signal, shell) {
  const ring = new THREE.Group();
  const segments = 12 + index*4;
  const step = 2*Math.PI/segments;
  const arc = new THREE.CylinderGeometry(radius,radius,.135,16,1,true,0,step*.92);
  arc.rotateX(Math.PI/2);
  const strip = new THREE.TorusGeometry(radius,.012,6,16,step*.68);
  const rim = new THREE.TorusGeometry(radius,.026,8,144);
  for (const z of [-.067,.067]) {
    const rail = new THREE.Mesh(rim,shell);
    rail.position.z = z;
    ring.add(rail);
  }
  const steel = new THREE.MeshStandardMaterial({
    color:0x6684a5, roughness:.32, metalness:.55, side:THREE.DoubleSide
  });
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.014,.055,.012),signal,segments*4);
  const marker = new THREE.Object3D();
  for (let i=0; i<segments; i++) {
    const plate = new THREE.Mesh(arc,steel);
    plate.rotation.z = step*i;
    const line = new THREE.Mesh(strip,signal);
    line.rotation.z = step*(i+.1);
    line.position.z = .093;
    ring.add(plate,line);
    for (let j=0;j<4;j++) {
      const a = step*(i+j/4);
      marker.position.set(-Math.sin(a)*(radius+.065),Math.cos(a)*(radius+.065),.064);
      marker.rotation.z = a;
      marker.scale.y = j === 0 ? 1.35 : .48;
      marker.updateMatrix();
      ticks.setMatrixAt(i*4+j,marker.matrix);
    }
  }
  ring.add(ticks);
  return ring;
}
