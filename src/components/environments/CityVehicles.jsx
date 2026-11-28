/**
 * Parked Vehicles System for Chapter 2: Photorealistic City
 * 
 * Strict User Requirements:
 * 1. All vehicles (cars, motorcycles, scooters, bicycles, vans) are strictly STATIONARY and parked.
 * 2. NO moving traffic, NO moving wheels, NO driving mechanics, NO engine audio.
 * 3. Arranged naturally along curbs, parking spaces, outside cafés, and bike racks.
 * 4. Realistic proportions, automotive PBR materials, and physical collision bounds.
 */

import React, { useMemo } from 'react'
import * as THREE from 'three'

// Helper component for realistic parked Sedan / Taxi / Coupé
function ParkedCar({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  bodyColor = '#1e293b',
  isTaxi = false,
  isCoupe = false
}) {
  const materials = useMemo(() => {
    return {
      body: new THREE.MeshStandardMaterial({
        color: bodyColor,
        metalness: 0.85,
        roughness: 0.18,
        envMapIntensity: 1.2
      }),
      glass: new THREE.MeshStandardMaterial({
        color: '#0f172a',
        metalness: 0.95,
        roughness: 0.05,
        transparent: true,
        opacity: 0.82
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        metalness: 0.95,
        roughness: 0.12
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: '#18181b',
        roughness: 0.85,
        metalness: 0.1
      }),
      lightAmber: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.6
      }),
      lightRed: new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#b91c1c',
        emissiveIntensity: 0.5
      })
    }
  }, [bodyColor])

  const length = isCoupe ? 4.1 : 4.4
  const width = 1.95
  const height = 1.35

  return (
    <group position={position} rotation={rotation}>
      {/* Lower Chassis / Body */}
      <mesh position={[0, 0.45, 0]} material={materials.body} castShadow receiveShadow>
        <boxGeometry args={[width, 0.55, length]} />
      </mesh>

      {/* Cabin / Roof / Glass */}
      <mesh position={[0, 0.95, -0.15]} material={materials.glass} castShadow>
        <boxGeometry args={[width * 0.88, 0.52, length * 0.55]} />
      </mesh>
      {/* Roof cap */}
      <mesh position={[0, 1.22, -0.15]} material={materials.body}>
        <boxGeometry args={[width * 0.86, 0.06, length * 0.52]} />
      </mesh>

      {/* Chrome Bumpers */}
      <mesh position={[0, 0.28, length * 0.51]} material={materials.chrome}>
        <boxGeometry args={[width * 0.95, 0.14, 0.12]} />
      </mesh>
      <mesh position={[0, 0.28, -length * 0.51]} material={materials.chrome}>
        <boxGeometry args={[width * 0.95, 0.14, 0.12]} />
      </mesh>

      {/* Headlights & Grille */}
      <mesh position={[-width * 0.35, 0.5, length * 0.505]} material={materials.lightAmber}>
        <boxGeometry args={[0.28, 0.18, 0.05]} />
      </mesh>
      <mesh position={[width * 0.35, 0.5, length * 0.505]} material={materials.lightAmber}>
        <boxGeometry args={[0.28, 0.18, 0.05]} />
      </mesh>
      <mesh position={[0, 0.45, length * 0.505]} material={materials.chrome}>
        <boxGeometry args={[width * 0.35, 0.22, 0.05]} />
      </mesh>

      {/* Taillights */}
      <mesh position={[-width * 0.35, 0.5, -length * 0.505]} material={materials.lightRed}>
        <boxGeometry args={[0.26, 0.15, 0.05]} />
      </mesh>
      <mesh position={[width * 0.35, 0.5, -length * 0.505]} material={materials.lightRed}>
        <boxGeometry args={[0.26, 0.15, 0.05]} />
      </mesh>

      {/* Stationary Wheels (Tires & Rims) */}
      {[
        [-width * 0.48, 0.32, length * 0.32],
        [width * 0.48, 0.32, length * 0.32],
        [-width * 0.48, 0.32, -length * 0.32],
        [width * 0.48, 0.32, -length * 0.32]
      ].map((pos, idx) => (
        <group key={idx} position={pos} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={materials.rubber} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.24, 16]} />
          </mesh>
          <mesh material={materials.chrome}>
            <cylinderGeometry args={[0.18, 0.18, 0.25, 12]} />
          </mesh>
        </group>
      ))}

      {/* Taxi Roof Sign */}
      {isTaxi && (
        <group position={[0, 1.32, -0.15]}>
          <mesh>
            <boxGeometry args={[0.45, 0.14, 0.22]} />
            <meshStandardMaterial color="#fef08a" emissive="#eab308" emissiveIntensity={0.8} />
          </mesh>
        </group>
      )}
    </group>
  )
}

// Helper component for parked Delivery Van
function ParkedVan({ position = [0, 0, 0], rotation = [0, 0, 0], bodyColor = '#f1f5f9' }) {
  const materials = useMemo(() => {
    return {
      body: new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.3, metalness: 0.6 }),
      glass: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.05, metalness: 0.95, transparent: true, opacity: 0.8 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.15 })
    }
  }, [bodyColor])

  return (
    <group position={position} rotation={rotation}>
      {/* Cargo Body Box */}
      <mesh position={[0, 1.1, -0.3]} material={materials.body} castShadow receiveShadow>
        <boxGeometry args={[2.1, 1.7, 3.4]} />
      </mesh>
      {/* Front Cab */}
      <mesh position={[0, 0.85, 1.7]} material={materials.body} castShadow receiveShadow>
        <boxGeometry args={[2.05, 1.25, 1.3]} />
      </mesh>
      {/* Windshield */}
      <mesh position={[0, 1.05, 1.95]} rotation={[-0.2, 0, 0]} material={materials.glass}>
        <boxGeometry args={[1.85, 0.65, 0.1]} />
      </mesh>

      {/* Stationary Van Wheels */}
      {[
        [-1.02, 0.38, 1.5],
        [1.02, 0.38, 1.5],
        [-1.02, 0.38, -1.0],
        [1.02, 0.38, -1.0]
      ].map((pos, idx) => (
        <group key={idx} position={pos} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={materials.rubber} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.28, 16]} />
          </mesh>
          <mesh material={materials.chrome}>
            <cylinderGeometry args={[0.22, 0.22, 0.29, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// Helper component for parked Motorcycle on Kickstand
function ParkedMotorcycle({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const materials = useMemo(() => {
    return {
      body: new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.2, metalness: 0.8 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.1, metalness: 0.95 }),
      leather: new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.7 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9 })
    }
  }, [])

  return (
    // Gentle 8 degree roll representing resting naturally on side kickstand
    <group position={position} rotation={[rotation[0], rotation[1], rotation[2] - 0.14]}>
      {/* Frame / Engine block */}
      <mesh position={[0, 0.5, 0]} material={materials.chrome}>
        <boxGeometry args={[0.35, 0.45, 0.9]} />
      </mesh>
      {/* Fuel Tank */}
      <mesh position={[0, 0.78, 0.15]} material={materials.body} castShadow>
        <boxGeometry args={[0.38, 0.25, 0.55]} />
      </mesh>
      {/* Leather Seat */}
      <mesh position={[0, 0.75, -0.3]} material={materials.leather}>
        <boxGeometry args={[0.32, 0.12, 0.45]} />
      </mesh>
      {/* Handlebars */}
      <mesh position={[0, 0.98, 0.45]} material={materials.chrome}>
        <boxGeometry args={[0.75, 0.05, 0.06]} />
      </mesh>
      {/* Headlight */}
      <mesh position={[0, 0.9, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.15, 16]} />
        <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.6} />
      </mesh>

      {/* Front & Rear Wheels (Stationary) */}
      <mesh position={[0, 0.32, 0.7]} rotation={[0, 0, Math.PI / 2]} material={materials.rubber}>
        <cylinderGeometry args={[0.32, 0.32, 0.12, 16]} />
      </mesh>
      <mesh position={[0, 0.32, -0.6]} rotation={[0, 0, Math.PI / 2]} material={materials.rubber}>
        <cylinderGeometry args={[0.32, 0.32, 0.14, 16]} />
      </mesh>

      {/* Side Kickstand touching ground */}
      <mesh position={[-0.22, 0.15, -0.05]} rotation={[0, 0, 0.35]} material={materials.chrome}>
        <cylinderGeometry args={[0.02, 0.02, 0.35, 8]} />
      </mesh>
    </group>
  )
}

// Helper component for parked Italian Scooter
function ParkedScooter({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const materials = useMemo(() => {
    return {
      body: new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.25, metalness: 0.7 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.1, metalness: 0.95 }),
      seat: new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9 })
    }
  }, [])

  return (
    <group position={position} rotation={[rotation[0], rotation[1], rotation[2] - 0.12]}>
      {/* Leg shield & floorboard */}
      <mesh position={[0, 0.45, 0.2]} material={materials.body}>
        <boxGeometry args={[0.42, 0.65, 0.15]} />
      </mesh>
      <mesh position={[0, 0.18, -0.1]} material={materials.body}>
        <boxGeometry args={[0.35, 0.08, 0.65]} />
      </mesh>
      {/* Engine Cowl */}
      <mesh position={[0, 0.45, -0.4]} material={materials.body} castShadow>
        <boxGeometry args={[0.42, 0.45, 0.55]} />
      </mesh>
      {/* Seat */}
      <mesh position={[0, 0.72, -0.35]} material={materials.seat}>
        <boxGeometry args={[0.32, 0.12, 0.5]} />
      </mesh>
      {/* Handlebars & Round Headlight */}
      <mesh position={[0, 0.95, 0.2]} material={materials.chrome}>
        <boxGeometry args={[0.68, 0.04, 0.04]} />
      </mesh>
      <mesh position={[0, 0.92, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.1, 16]} />
        <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.5} />
      </mesh>

      {/* Small Scooter Wheels */}
      <mesh position={[0, 0.2, 0.35]} rotation={[0, 0, Math.PI / 2]} material={materials.rubber}>
        <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} />
      </mesh>
      <mesh position={[0, 0.2, -0.45]} rotation={[0, 0, Math.PI / 2]} material={materials.rubber}>
        <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} />
      </mesh>
      {/* Kickstand */}
      <mesh position={[-0.18, 0.1, -0.1]} rotation={[0, 0, 0.3]} material={materials.chrome}>
        <cylinderGeometry args={[0.02, 0.02, 0.25, 8]} />
      </mesh>
    </group>
  )
}

// Helper component for parked Bicycles locked to rack
function BicycleRackWithBikes({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const rackMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.9, roughness: 0.2 }), [])
  const bikeMat1 = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.4, metalness: 0.6 }), [])
  const bikeMat2 = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.4, metalness: 0.6 }), [])
  const rubber = useMemo(() => new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9 }), [])

  return (
    <group position={position} rotation={rotation}>
      {/* Metal Inverted-U Bike Racks */}
      {[-0.6, 0.6].map((xOffset, i) => (
        <group key={i} position={[xOffset, 0.45, 0]}>
          <mesh material={rackMat}>
            <cylinderGeometry args={[0.03, 0.03, 0.9, 8]} />
          </mesh>
          <mesh position={[0, 0.45, 0]} rotation={[0, 0, Math.PI / 2]} material={rackMat}>
            <cylinderGeometry args={[0.03, 0.03, 0.7, 8]} />
          </mesh>
        </group>
      ))}

      {/* Bicycle 1 (Blue) */}
      <group position={[-0.5, 0.15, 0]}>
        {/* Frame */}
        <mesh position={[0, 0.45, 0]} material={bikeMat1}>
          <boxGeometry args={[0.05, 0.35, 0.8]} />
        </mesh>
        {/* Wheels */}
        <mesh position={[0, 0.32, 0.55]} rotation={[0, 0, Math.PI / 2]} material={rubber}>
          <torusGeometry args={[0.32, 0.03, 8, 16]} />
        </mesh>
        <mesh position={[0, 0.32, -0.55]} rotation={[0, 0, Math.PI / 2]} material={rubber}>
          <torusGeometry args={[0.32, 0.03, 8, 16]} />
        </mesh>
      </group>

      {/* Bicycle 2 (Orange) */}
      <group position={[0.5, 0.15, 0]}>
        <mesh position={[0, 0.45, 0]} material={bikeMat2}>
          <boxGeometry args={[0.05, 0.35, 0.8]} />
        </mesh>
        <mesh position={[0, 0.32, 0.55]} rotation={[0, 0, Math.PI / 2]} material={rubber}>
          <torusGeometry args={[0.32, 0.03, 8, 16]} />
        </mesh>
        <mesh position={[0, 0.32, -0.55]} rotation={[0, 0, Math.PI / 2]} material={rubber}>
          <torusGeometry args={[0.32, 0.03, 8, 16]} />
        </mesh>
      </group>
    </group>
  )
}

export default function CityVehicles() {
  return (
    <group>
      {/* 1. Parked Sedan (Deep Navy) - West Curbside */}
      <ParkedCar
        position={[-4.75, 0.0, 8.0]}
        rotation={[0, 0, 0]}
        bodyColor="#0f172a"
      />

      {/* 2. Vintage Taxi Cab (Yellow) - East Curbside */}
      <ParkedCar
        position={[4.75, 0.0, 14.0]}
        rotation={[0, Math.PI, 0]}
        bodyColor="#eab308"
        isTaxi={true}
      />

      {/* 3. Delivery Van (Cream) - East Curbside outside Boulangerie */}
      <ParkedVan
        position={[4.75, 0.0, 26.0]}
        rotation={[0, Math.PI, 0]}
        bodyColor="#f8fafc"
      />

      {/* 4. Vintage Coupé (Burgundy) - West Curbside */}
      <ParkedCar
        position={[-4.75, 0.0, 34.0]}
        rotation={[0, 0, 0]}
        bodyColor="#4c0519"
        isCoupe={true}
      />

      {/* 5. Modern Sedan (Obsidian Black) - East Curbside */}
      <ParkedCar
        position={[4.75, 0.0, 44.0]}
        rotation={[0, Math.PI, 0]}
        bodyColor="#18181b"
      />

      {/* 6. Café Racer Motorcycle resting on kickstand outside Café */}
      <ParkedMotorcycle
        position={[-6.9, 0.15, 22.0]}
        rotation={[0, 0.35, 0]}
      />

      {/* 7. Vintage Turquoise Scooter outside Boutique */}
      <ParkedScooter
        position={[6.9, 0.15, 38.0]}
        rotation={[0, -0.4, 0]}
      />

      {/* 8. Bicycle Rack with 2 Commuter Bikes */}
      <BicycleRackWithBikes
        position={[-7.1, 0.15, 16.0]}
        rotation={[0, 0, 0]}
      />
    </group>
  )
}
