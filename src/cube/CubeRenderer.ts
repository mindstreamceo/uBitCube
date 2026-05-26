import * as THREE from 'three';
import { CubeStateData, FACE_COLORS } from './CubeState';

const GAP = 0.05;
const SIZE = 1;
const ANIM_DURATION = 180; // ms

interface Cubelet {
  mesh: THREE.Mesh;
  // logical position in cube grid [-1,0,1] x [-1,0,1] x [-1,0,1]
  pos: THREE.Vector3;
}

type AnimState = {
  cubelets: Cubelet[];
  axis: THREE.Vector3;
  direction: number; // 1 or -1
  startTime: number;
  onDone: () => void;
};

export class CubeRenderer {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  private cubelets: Cubelet[] = [];
  private cubeGroup: THREE.Group;
  private animState: AnimState | null = null;
  private animGroup: THREE.Group | null = null;
  private isAnimating = false;
  private rafId = 0;

  // Orbit state
  private isDragging = false;
  private lastPointer = { x: 0, y: 0 };
  private euler = { x: 0.4, y: -0.6 };

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1a1a2e');

    const w = canvas.clientWidth || 400;
    const h = canvas.clientHeight || 400;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    this.camera.position.set(0, 0, 8);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);
    const dir = new THREE.DirectionalLight(0xffffff, 0.8);
    dir.position.set(5, 10, 7);
    this.scene.add(dir);

    this.cubeGroup = new THREE.Group();
    this.scene.add(this.cubeGroup);

    this.bindEvents(canvas);
    this.loop();
  }

  buildCube(state: CubeStateData) {
    // Clear
    while (this.cubeGroup.children.length) this.cubeGroup.remove(this.cubeGroup.children[0]);
    this.cubelets = [];

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const cubelet = this.makeCubelet(x, y, z, state);
          this.cubelets.push(cubelet);
          this.cubeGroup.add(cubelet.mesh);
        }
      }
    }
    this.applyCubeRotation();
  }

  private makeCubelet(x: number, y: number, z: number, state: CubeStateData): Cubelet {
    const geo = new THREE.BoxGeometry(SIZE, SIZE, SIZE);
    const materials = [
      this.faceMaterial(x === 1 ? FACE_COLORS[5] : '#111'),  // +X = Right (Red)
      this.faceMaterial(x === -1 ? FACE_COLORS[4] : '#111'), // -X = Left (Orange)
      this.faceMaterial(y === 1 ? FACE_COLORS[0] : '#111'),  // +Y = Up (White)
      this.faceMaterial(y === -1 ? FACE_COLORS[1] : '#111'), // -Y = Down (Yellow)
      this.faceMaterial(z === 1 ? FACE_COLORS[2] : '#111'),  // +Z = Front (Green)
      this.faceMaterial(z === -1 ? FACE_COLORS[3] : '#111'), // -Z = Back (Blue)
    ];

    // Override with actual state colors for face cubelets
    this.applyStateColors(x, y, z, state, materials);

    const mesh = new THREE.Mesh(geo, materials);
    mesh.position.set(x * (SIZE + GAP), y * (SIZE + GAP), z * (SIZE + GAP));
    return { mesh, pos: new THREE.Vector3(x, y, z) };
  }

  private applyStateColors(
    x: number, y: number, z: number,
    state: CubeStateData,
    mats: THREE.MeshLambertMaterial[]
  ) {
    // Map cubelet face to state face sticker index
    // U face (y=1): reading order top-left = (-1,1,-1) -> right -> down
    // state.faces[U] index: row*3+col where row: z from -1 to 1 (top to bottom when looking down), col: x from -1 to 1
    if (y === 1) {
      const row = z + 1; // z=-1->0(top), z=0->1, z=1->2(bottom)
      const col = x + 1;
      const idx = row * 3 + col;
      mats[2] = this.faceMaterial(FACE_COLORS[state.faces[0][idx]]);
    }
    if (y === -1) {
      const row = 1 - (z + 1); // z=1->0(top when view from below), z=-1->2
      const col = x + 1;
      const idx = row * 3 + col;
      mats[3] = this.faceMaterial(FACE_COLORS[state.faces[1][idx]]);
    }
    if (z === 1) {
      const row = 1 - (y + 1); // y=1->0(top), y=-1->2(bottom)
      const col = x + 1;
      const idx = row * 3 + col;
      mats[4] = this.faceMaterial(FACE_COLORS[state.faces[2][idx]]);
    }
    if (z === -1) {
      const row = 1 - (y + 1);
      const col = 1 - (x + 1); // mirror x for back face
      const idx = row * 3 + col;
      mats[5] = this.faceMaterial(FACE_COLORS[state.faces[3][idx]]);
    }
    if (x === -1) {
      const row = 1 - (y + 1);
      const col = z + 1;
      const idx = row * 3 + col;
      mats[1] = this.faceMaterial(FACE_COLORS[state.faces[4][idx]]);
    }
    if (x === 1) {
      const row = 1 - (y + 1);
      const col = 1 - (z + 1);
      const idx = row * 3 + col;
      mats[0] = this.faceMaterial(FACE_COLORS[state.faces[5][idx]]);
    }
  }

  private faceMaterial(color: string): THREE.MeshLambertMaterial {
    return new THREE.MeshLambertMaterial({ color });
  }

  // Animate a face rotation: axis unit vector, direction +1 or -1 (quarter turn)
  animateMove(
    axis: 'x' | 'y' | 'z',
    layer: number, // -1, 0, or 1
    direction: number,
    newState: CubeStateData,
    onDone: () => void
  ) {
    if (this.isAnimating) {
      // Skip animation, just rebuild
      this.buildCube(newState);
      onDone();
      return;
    }

    const axisVec = axis === 'x'
      ? new THREE.Vector3(1, 0, 0)
      : axis === 'y'
        ? new THREE.Vector3(0, 1, 0)
        : new THREE.Vector3(0, 0, 1);

    // Collect cubelets in this layer
    const layerCubelets = this.cubelets.filter(c => {
      const v = axis === 'x' ? c.pos.x : axis === 'y' ? c.pos.y : c.pos.z;
      return Math.round(v) === layer;
    });

    if (layerCubelets.length === 0) {
      this.buildCube(newState);
      onDone();
      return;
    }

    // Create temp group
    const group = new THREE.Group();
    this.scene.add(group);
    for (const c of layerCubelets) {
      this.cubeGroup.remove(c.mesh);
      group.add(c.mesh);
    }
    // Apply cube orientation to group
    group.rotation.copy(this.cubeGroup.rotation);

    this.isAnimating = true;
    this.animGroup = group;
    this.animState = {
      cubelets: layerCubelets,
      axis: axisVec,
      direction,
      startTime: performance.now(),
      onDone: () => {
        // Animation done: rebuild with new state
        this.scene.remove(group);
        this.buildCube(newState);
        this.isAnimating = false;
        this.animGroup = null;
        this.animState = null;
        onDone();
      },
    };
  }

  private loop = () => {
    this.rafId = requestAnimationFrame(this.loop);
    this.update();
    this.renderer.render(this.scene, this.camera);
  };

  private update() {
    if (this.animState && this.animGroup) {
      const elapsed = performance.now() - this.animState.startTime;
      const t = Math.min(elapsed / ANIM_DURATION, 1);
      const eased = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      const angle = eased * (Math.PI / 2) * this.animState.direction;

      const ax = this.animState.axis;
      // We need to rotate the group around the cube's local axis
      // The group already has the cube's orientation; rotate around world axis
      const worldAxis = ax.clone().applyQuaternion(this.cubeGroup.quaternion);
      const worldRot = new THREE.Quaternion().setFromAxisAngle(worldAxis, angle);
      this.animGroup.quaternion.copy(worldRot);

      if (t >= 1) {
        this.animState.onDone();
      }
    }
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private applyCubeRotation() {
    const qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.euler.x);
    const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.euler.y);
    this.cubeGroup.quaternion.copy(qy).multiply(qx);
  }

  private bindEvents(canvas: HTMLCanvasElement) {
    // Mouse
    canvas.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.euler.y += dx * 0.01;
      this.euler.x += dy * 0.01;
      this.euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.euler.x));
      this.applyCubeRotation();
    });
    window.addEventListener('mouseup', () => { this.isDragging = false; });

    // Touch
    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.lastPointer = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      if (!this.isDragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - this.lastPointer.x;
      const dy = e.touches[0].clientY - this.lastPointer.y;
      this.lastPointer = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      this.euler.y += dx * 0.012;
      this.euler.x += dy * 0.012;
      this.euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.euler.x));
      this.applyCubeRotation();
    }, { passive: true });
    canvas.addEventListener('touchend', () => { this.isDragging = false; }, { passive: true });
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    this.renderer.dispose();
  }
}
