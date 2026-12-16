import * as THREE from 'three';

const surface = `
  varying vec3 point, eyeNormal;
  uniform float kind;
  uniform vec3 tint, sun;
  float hash(vec3 p) {
    p = fract(p*.1031);
    p += dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float noise(vec3 p) {
    vec3 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 k=vec2(0.,1.);
    return mix(mix(mix(hash(i),hash(i+k.yxx),f.x),
      mix(hash(i+k.xyx),hash(i+k.yyx),f.x),f.y),
      mix(mix(hash(i+k.xxy),hash(i+k.yxy),f.x),
      mix(hash(i+k.xyy),hash(i+k.yyy),f.x),f.y),f.z);
  }
  float terrain(vec3 p) {
    float v=0., a=.52;
    for(int i=0;i<6;i++){
      v+=a*noise(p);
      p=p.yzx*2.09+7.3;
      a*=.51;
    }
    return v;
  }
  void main() {
    vec3 p=normalize(point), n=normalize(eyeNormal);
    float f=terrain(p*4.), detail=terrain(p*15.+f);
    vec3 color;
    if(kind<.5){
      float bands=.5+.5*sin(p.y*42.+f*8.+detail*3.);
      color=mix(vec3(.58,.19,.08),vec3(1.,.84,.59),bands*.5+detail*.6);
    } else if(kind<1.5){
      color=mix(vec3(.02,.17,.43),vec3(.16,.67,.45),smoothstep(.49,.53,f));
      color=mix(color,vec3(.91,.99,1.),smoothstep(.51,.68,detail+.3*pow(abs(p.y),6.)));
    } else if(kind<2.5){
      color=mix(vec3(.2,.07,.44),vec3(.91,.63,1.),smoothstep(.24,.78,f+.08*sin(24.*p.y+detail*9.)));
    } else {
      color=mix(vec3(.06,.21,.4),vec3(.68,.95,1.),smoothstep(.25,.65,f+detail*.13));
    }
    float day=smoothstep(-.25,.95,dot(n,normalize(sun)));
    float rim=pow(1.-max(0.,n.z),3.);
    gl_FragColor=vec4(color*(.095+day*(.78+.48*detail))+tint*rim*(.24+.75*day),1.);
  }`;

const lightning = `
  varying vec2 v;
  uniform vec3 tint;
  uniform float clock, seed, lengthScale;
  float hash(float x) {return fract(sin(x*127.1+seed)*43758.5453);}
  float noise(float x) {return mix(hash(floor(x)),hash(floor(x)+1.),fract(x))-.5;}
  float jitter(float x,float t) {
    return noise(x*8.+t)*.38+noise(x*23.-t)*.19+
      noise(x*57.+t)*.09+noise(x*123.-t)*.042;
  }
  void main() {
    float x=v.x, y=v.y-.5;
    float t=floor(clock*7.)*17.;
    float shape=sin(x*3.14159);
    float path=jitter(x,t)*shape;
    float d=abs(y-path);
    float branch=abs(y-path*.7-(x-.32)*.71*step(.32,x));
    float offset=(x-fract(clock*.57+seed))*9.;
    float spark=exp(-offset*offset);
    float width=max(.0028,min(.012,fwidth(y)*.72));
    float line=1.-smoothstep(0.,width*1.6,d);
    float fork=(1.-smoothstep(0.,width,branch))*smoothstep(.3,.36,x)*(1.-smoothstep(.38,.72,x));
    float light=.43*exp(-d*44.)+.14*exp(-d*10.)+spark*exp(-d*19.);
    vec3 rgb=tint*(light+fork*.8+line*.6)+vec3(.6)*spark*exp(-d*28.)+vec3(.82,.96,1.)*line*(.66+spark);
    float strength = max(max(rgb.r,rgb.g),rgb.b);
    float fade = smoothstep(0.,.06,x)*smoothstep(0.,.12,1.-x)*lengthScale;
    gl_FragColor=vec4(rgb/max(strength,.001), min(1.,strength)*fade);
  }`;

export function createPlanetPower(scene, reactors) {
  const planets = [0xffaf64,0x5ffaff,0xc298ff,0x70beff].map((color,i)=>{
    const tint={value:new THREE.Color(color)};
    const globe=new THREE.Mesh(new THREE.SphereGeometry(1,64,40), new THREE.ShaderMaterial({
      uniforms:{tint,kind:{value:i},sun:{value:new THREE.Vector3()}},
      vertexShader:`varying vec3 point, eyeNormal;
        void main(){
          point=normal; eyeNormal=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:surface
    }));
    globe.rotation.z=[-.33,.19,.32,-.28][i];
    if(i===0){
      const belt=new THREE.Group();
      for(const [inner,outer,opacity] of [[1.16,1.48,.53],[1.51,1.6,.85],[1.65,1.79,.36]]){
        belt.add(new THREE.Mesh(new THREE.RingGeometry(inner,outer,96),
          new THREE.MeshBasicMaterial({color:0xffd6a8,side:THREE.DoubleSide,transparent:true,opacity})));
      }
      belt.rotation.x=1.28;
      globe.add(belt);
    }
    const bolts=reactors.map((target,index)=>{
      const bolt=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
        uniforms:{tint,seed:{value:i*.283+index*.37},clock:{value:0},lengthScale:{value:1}},
        vertexShader:`varying vec2 v;
          void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:lightning
      }));
      scene.add(bolt);
      return {target,bolt};
    });
    scene.add(globe);
    return {globe,bolts};
  });
  const delta=new THREE.Vector3();
  return (camera,time)=>{
    const h=camera.position.z*Math.tan(camera.fov*Math.PI/360);
    const w=h*camera.aspect;
    planets.forEach(({globe,bolts},i)=>{
      const r=[.43,.47,.37,.34][i];
      const sx=i%2 ? 1 : -1, sy=i<2 ? 1 : -1;
      globe.position.set(sx*(w-(i === 0 ? .91 : .69)),sy*(h-.81)+.09*Math.sin(time+i),0);
      globe.scale.setScalar(r);
      globe.rotation.order = "ZXY";
      globe.rotation.y=i===0 ? 0 : time*.16+i;
      delta.subVectors(reactors[0].position,globe.position);
      globe.material.uniforms.sun.value.copy(delta).normalize().setZ(.45);
      bolts.forEach(({target,bolt},index)=>{
        // Project both endpoints onto a plane behind the cores to avoid drawing over them.
        const z=camera.position.z;
        const scale=(z+3.2)/z;
        delta.copy(target.position).multiplyScalar(z/(z-target.position.z));
        delta.z=0;
        delta.sub(globe.position);
        const distance=delta.length();
        bolt.position.copy(globe.position).addScaledVector(delta,.5).multiplyScalar(scale);
        bolt.position.z=-3.2;
        bolt.rotation.z=Math.atan2(delta.y,delta.x);
        bolt.scale.set(distance*scale,Math.min(index ? .78 : 1.25,distance*.34)*scale,1);
        const {clock,lengthScale}=bolt.material.uniforms;
        clock.value=time*(1+index*.12);
        const pulse=.5+.5*Math.sin(time*2.2+i*1.57+index*2.09);
        lengthScale.value=(index ? .34+.42*pulse : .82+.18*pulse)
          *THREE.MathUtils.smoothstep(distance,.35,.85);
      });
    });
  };
}
