// Logical teaching models, deliberately independent of real chassis port layouts.
const steel = 0x738aa7, edge = 0xb7cde4, dark = 0x202f46, black = 0x0c1729;
const blue = 0x4589ff, cyan = 0x49e3f0, mint = 0x51e6b4, amber = 0xffbc65;
const white = 0xe8f6ff, fault = 0xff8a77, idle = 0x53667e;

export function scene(box, slug, state, weights, time) {
  const tags = [];
  const tag = (text, pos, ink = white) => tags.push({text, pos, ink});
  const [,second,third] = weights;
  const pulse = (Math.sin(time * 3.5) + 1) / 2;
  // A small light follows a connected route. Its speed is illustrative only.
  function route(points, colour, live = true) {
    const lengths = [];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      const p = points[i-1], q = points[i];
      const sizes = p.map((v,k) => Math.abs(v-q[k]));
      const length = Math.max(...sizes);
      lengths.push(length);
      total += length;
      box(...p.map((v,k) => (v+q[k])/2), ...sizes.map(v => v + 0.075), live ? colour : idle, 0.8);
    }
    if (!live || total === 0) return;
    for (const phase of [0, 0.5]) {
      let distance = ((time * 0.34 + 0.15 + phase) % 1) * total;
      for (let i = 0; i < lengths.length; i++) {
        if (lengths[i] && distance <= lengths[i]) {
          const at = points[i].map((v,k) => v + (points[i+1][k]-v)*distance/lengths[i]);
          box(...at,0.21,0.21,0.21,white,1);
          break;
        }
        distance -= lengths[i];
      }
    }
  }

  function chassis(x, y, z, w, d, accent, bays = 6) {
    const front = z+d/2;
    box(x,y,z,w,0.72,d,dark);
    box(x,y+0.35,z,w-0.05,0.075,d-0.06,steel);
    box(x,y+0.4,z-0.21,w-0.3,0.035,d*0.42,black);
    for (let j = -5; j <= 5; j++) {
      box(x+j*(w-0.4)/12,y+0.43,z-0.21,0.045,0.028,d*0.35,steel);
    }
    box(x,y,front,w-0.14,0.57,0.1,black);
    for (let j = 0; j < bays; j++) {
      const step = (w-0.65)/bays;
      const bx = x-w/2+0.17+step*(j+0.5);
      box(bx,y,front+0.07,step*0.82,0.43,0.1,steel);
      box(bx,y+0.035,front+0.13,step*0.67,0.24,0.06,dark);
      box(bx,y-0.13,front+0.13,step*0.62,0.04,0.04,accent,0.95);
    }
    box(x+w/2-0.26,y+0.1,front+0.09,0.17,0.13,0.07,accent,1);
    for (const side of [-1,1]) {
      box(x+side*(w/2-0.04),y,front,0.12,0.74,0.26,edge);
      box(x+side*w/2,y,z,0.034,0.11,d*0.86,accent,0.85);
    }
  }

  function screen(x,y,z,colour) {
    box(x,y-0.84,z,1.18,0.1,0.72,steel);
    box(x,y-0.51,z,0.28,0.68,0.18,steel);
    box(x,y,z,2.25,1.48,0.19,steel);
    box(x,y,z+0.105,2.1,1.32,0.025,black);
    for (let i=0; i<5; i++) {
      const length = [1.2,0.68,1.57,1.1,0.36][i];
      box(x-0.85+length/2,y+0.4-i*0.19,z+0.13,length,0.058,0.04,i%2 ? edge : colour,1);
    }
    box(x,y-0.85,z+0.78,1.72,0.1,0.55,idle);
    for (let j=0;j<3;j++) box(x,y-0.79,z+0.64+0.14*j,1.55,0.038,0.08,edge);
  }

  function tray(x, y, z, w, d, colour) {
    box(x,y,z,w,0.16,d,dark);
    box(x,y+0.09,z,w-0.12,0.055,d-0.12,colour,0.74);
    box(x,y+0.13,z,w-0.23,0.05,d-0.23,black);
  }

  function disk(x, y, z, colour, wide=2.5) {
    box(x,y,z,wide,0.64,2.8,steel);
    box(x,y+0.31,z,wide-0.18,0.1,2.55,edge);
    box(x,y+0.38,z-0.08,wide*0.69,0.05,1.55,white);
    for (let j=0;j<11;j++) {
      box(x+(j-5)*0.095,y+0.415,z+0.29,j%3 ? 0.03 : 0.075,0.015,0.35,black);
    }
    box(x,y+0.42,z-0.48,wide*0.53,0.03,0.21,colour);
    box(x,y,z+1.41,wide,0.7,0.18,dark);
    box(x,y,z+1.51,wide-0.33,0.4,0.08,black);
    box(x,y,z+1.56,wide-0.51,0.17,0.15,colour,0.88);
    for (const i of [-1,1]) for (const j of [-1,1]) {
      box(x+i*(wide/2-0.22),y+0.38,z+j*1.12,0.12,0.05,0.12,idle);
    }
  }

  // The three weights ease between named snapshots. State contains the exact
  // selected condition, so a failed path stops transmitting immediately.
  let span = [10.8,6.3], centre = 1.25;
  switch (slug) {
    case 'compatibility': {
      const spread = second*0.85 + third;
      chassis(0,0.28,0,6.3,3.2,cyan,10);
      const lower = 1.32+spread*0.65, upper = 2.18+spread*1.32;
      tray(0,lower,0,5.7,3.1,blue);
      for (let i=0;i<6;i++) box((i-2.5)*0.84,lower+0.27,0,0.71,0.22,2.42,state===1 ? blue : idle);
      for (const x of [-1.3,1.3]) {
        box(x,upper,0,2.36,0.61,2.54,x<0 ? blue : dark);
        box(x,upper+0.32,0,2.1,0.06,2.28,x<0 ? cyan : steel,0.75);
        if (x<0) box(x-0.8+1.6*pulse,upper+0.37,0,0.18,0.04,2.24,white,1);
      }
      tag(['S1122','PowerVM','AIX-PROD-01'][state], [[0,0.3,1.86],[0,lower+0.2,1.8],[-1.3,upper+0.96,0]][state]);
      centre = 1.9; span = [8.8,6.9];
      break;
    }
    case 'management':
    case 'validation': {
      const admin = slug === 'management';
      const broken = state === 1;
      screen(-3.6,1,-0.5,cyan);
      chassis(0,0.61,0,2.35,1.7,cyan,4);
      chassis(3.65,0.58,-0.5,2.55,2.05,broken ? fault : mint,4);
      chassis(3.65,1.44,-0.5,2.55,2.05,broken ? fault : mint,4);
      route([[-3.6,0.23,0],[-3.6,0.23,2.45],[-0.42,0.23,2.45],[-0.42,0.23,0.68]],cyan);
      const live = state === 2;
      route([[0.45,0.23,0.68],[0.45,0.23,2.45],[broken ? 1.6 : 3.65,0.23,2.45]],mint,live);
      route([[broken ? 2.5 : 3.65,0.23,2.45],[3.65,0.23,2.45],[3.65,0.23,0.4]],mint,live);
      if (broken) {
        for (const x of [1.6,2.5]) box(x,0.23,2.45,0.22,0.32,0.32,fault,1);
        tag('Gap',[2,0,2.8],fault);
      }
      tag(admin ? 'admin01' : 'en0',[-3.6,2.46,-0.5],cyan);
      tag(admin ? 'HMC' : 'Gateway',[0,1.9,0]);
      tag(admin ? 'JHB-01' : 'Monitor',[3.65,2.56,-0.5],broken ? fault : mint);
      span = [12.1,5.2]; centre=0.95;
      break;
    }
    case 'capacity': {
      tray(0,0,0,7.8,4.5,blue);
      for (let i=0;i<4;i++) {
        const x = (i-1.5)*1.65;
        box(x,0.32,0.76,1.47,0.3,1.46,steel);
        for (let j=0;j<8;j++) {
          const active = j < (state===0 ? 8 : 4);
          const h = 0.32-0.19*third;
          box(x,0.52+(j+0.5)*h,0.76,1.25,h*0.85,1.25,active ? (j===Math.floor((time*3)%4) ? cyan : blue) : idle,active ? 0.66 : 0);
        }
      }
      for (let j=0;j<8;j++) {
        const x=(j-3.5)*0.82;
        const h=0.8+third*2.28;
        box(x,0.23+h/2,-1.02,0.66,h,0.44,state===2 ? mint : steel);
        box(x,h+0.25,-1.02,0.66,0.08,0.45,state===2 ? cyan : edge,0.95);
      }
      tag(['4 virtual processors','4 × 0.50 PU','8 × 2 GiB'][state],[0,3.85,state===2 ? -1 : 0.76],state===2 ? mint : cyan);
      span=[10.1,6.6]; centre=1.6;
      break;
    }
    case 'paths': {
      chassis(0,3.92,-2.12,3.6,1.72,blue);
      chassis(0,0,2.3,4.4,1.5,mint,8);
      for (const side of [-1,1]) {
        const x=side*3.28, left=side<0, lost=state===(left ? 1 : 2);
        const name=left ? 'A' : 'B', hue=lost ? fault : left ? cyan : mint;
        chassis(x,2.38,-0.72,2.42,1.42,hue,4);
        tray(x,0.96,1.01,2.12,1.18,hue);
        for (let k=-2;k<=2;k++) box(x+k*0.33,1.24,1.1,0.24,0.23,0.46,hue,0.8);
        route([[side*1.58,3.92,-2.12],[x,3.92,-2.12],[x,3.92,-0.72],[x,2.6,-0.72]],hue,!lost);
        route([[x,2.18,-0.72],[x,1.41,-0.72],[x,1.41,1.01],[x,1.12,1.01]],hue,!lost);
        route([[x,1,1.01],[x,0,1.01],[x,0,2.3],[side*2.12,0,2.3]],hue,!lost);
        tag('VIOS '+name+(lost ? ' ×' : ''),[x,2.64,0.21],hue);
        tag('Fabric '+name,[x,1,1.8],hue);
      }
      tag('AIX',[0,4.96,-2.12]);
      tag('hdisk1',[0,-0.25,3.63]);
      span=[10.9,8.3]; centre=1.97;
      break;
    }
    case 'install': {
      tray(0,0,0.12,7,4.72,steel);
      for (const side of [-1,1]) {
        const x=side*1.62, left=side<0;
        const focus=left ? second : third;
        const y=0.62+1.06*focus, z=-0.4+1.2*focus;
        const hue=left ? amber : cyan;
        disk(x,y,z,hue);
        box(x+(pulse-0.5)*1.95,y+0.47,z,0.065,0.035,2.32,hue,1);
        tag(left ? 'hdisk0 · 08' : 'hdisk1 · 07',[x,y+1.36,z-0.62],hue);
      }
      centre=1.08; span=[9.3,5.9];
      break;
    }
    case 'recovery': {
      for (const side of [-1,1]) {
        const x=side*2.36, os=side<0, hue=os ? cyan : mint;
        const visible=os ? second+third : third;
        disk(x,0.32,1.74,hue);
        tray(x,0,-2,3.25,2.02,visible ? hue : idle);
        for (let i=0;i<4;i++) {
          const h=0.51*visible+0.035;
          box(x,0.23+(i+0.5)*h,-2,2.81,h*0.83,1.54,visible ? hue : idle,0.37);
        }
        route([[x,0.32,0.33],[x,0.32,-1.11]],hue,os ? state>0 : state===2);
        tag(os ? 'rootvg' : 'appvg',[x,0.48,3.92],hue);
        tag(visible ? (os ? 'mksysb' : '13:44') : 'No copy',[x,1.05+2.03*visible,-2],visible ? hue : amber);
      }
      span=[10.3,7.6]; centre=1.21;
      break;
    }
    case 'handover': {
      tray(0,0,0,10.38,2.92,steel);
      for (let j=0;j<12;j++) {
        const x=4.51-j*0.82, visible=j===0 ? 1 : j<4 ? second+third : j<9 ? third : 0;
        const h=0.21+visible*1.72;
        const colour=j===0 ? amber : j<4 ? cyan : blue;
        box(x,0.24+h/2,0,0.74,h,2.12,visible ? colour : idle,0.52);
        box(x,0.25+h,0,0.66,0.06,1.93,visible ? colour : steel,0.86);
      }
      const x=[4.1,1.64,-2.46][state];
      box(x,1.51+0.05*pulse,0,0.075,2.96,2.56,white,1);
      tag(['21:55','21:40','21:15'][state],[x,3.53,0]);
      tag('22:00',[4.95,0,1.9],amber);
      span=[11.8,6]; centre=1.34;
      break;
    }
  }
  return {tags, span, centre};
}
