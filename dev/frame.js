// Appended only to the authenticated development entry.
export function captureFrame() {
  renderer.render(scene, cam);
  return {
    png: renderer.domElement.toDataURL(),
    context: {
      scene: $("zone").textContent,
      seed: 81491,
      player: hero.position.toArray(),
      companion: pip.position.toArray(),
      camera: {
        position: cam.position.toArray(),
        rotation: cam.quaternion.toArray(),
        projection: cam.projectionMatrix.toArray(),
        view: cam.view,
      },
      viewport: [innerWidth, innerHeight, devicePixelRatio],
      world: structuredClone({ ...state, rev: revision() }),
      selected,
      draft: structuredClone(draft),
      investigation: structuredClone(investigation),
      marks: [...marks],
      panel: $("panel").innerText.slice(0, 1000),
      time: new Date().toISOString(),
    },
  };
}
