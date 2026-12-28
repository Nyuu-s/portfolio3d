import * as THREE from 'three'
import { createExhaust } from './exhaust'

// Part of the height of the screen taken by the rocket during the flight.
// The same in the room and in space, so that nobody sees the change of scene.
export const ROCKET_ON_SCREEN = 0.2

// Light on the rocket once it is out of the room
export const SPACE_LIGHT = { ambient: 0.8 * Math.PI, sun: Math.PI }

// A copy of the rocket of the room, for the flight. 1 unit high, (0, 0, 0) is its center.
export function createRocket(mesh) {
  const rocket = new THREE.Group()

  // Same material but its own copy: the one of the room turns red under the mouse
  const body = new THREE.Mesh(mesh.geometry, mesh.material.clone())
  body.material.emissive.set('black')
  mesh.getWorldQuaternion(body.quaternion)
  mesh.getWorldScale(body.scale)

  const box = new THREE.Box3().setFromObject(body, true)
  const height = box.max.y - box.min.y
  body.scale.divideScalar(height)
  body.position.copy(box.getCenter(new THREE.Vector3())).divideScalar(-height)

  const exhaust = createExhaust()
  exhaust.points.position.y = -0.47
  rocket.add(body, exhaust.points)

  return { object: rocket, height, exhaust }
}
