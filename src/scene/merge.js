import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Replaces the meshes of a model by one big mesh for each material, except the ones to keep
export function mergeStatic(model, keep) {
  const kept = new Set()
  for (const object of keep) object.traverse((child) => kept.add(child))

  model.updateMatrixWorld(true)
  const toModel = model.matrixWorld.clone().invert()
  const groups = new Map()
  const merged = []

  model.traverse((mesh) => {
    if (!mesh.isMesh || kept.has(mesh)) return
    const geometry = mesh.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(toModel, mesh.matrixWorld))
    // A mirrored object is inside out once its scale is applied
    if (mesh.matrixWorld.determinant() < 0) geometry.index.array.reverse()

    // Only geometries with the same attributes can be merged
    const key = `${mesh.material.uuid} ${Object.keys(geometry.attributes).sort()}`
    if (!groups.has(key)) groups.set(key, { material: mesh.material, geometries: [] })
    groups.get(key).geometries.push(geometry)
    merged.push(mesh)
  })

  for (const mesh of merged) {
    mesh.removeFromParent()
    mesh.geometry.dispose()
  }
  for (const { material, geometries } of groups.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    model.add(mesh)
  }
}
