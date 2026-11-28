/**
 * Chapter 2: Photorealistic City District Environment (CityDistrict.jsx)
 * 
 * Features:
 * 1. Wet asphalt boulevard with road markings, drainage grates, and crosswalks.
 * 2. Elevated granite sidewalks with stone curbs and wheelchair/stroller curb cuts.
 * 3. Multistory European & Art Deco architecture on both sides:
 *    - Café de la Nuit with outdoor patio, tables, and striped awning.
 *    - Boulangerie Dorée with warm artisan pastry displays.
 *    - Jazz Club with glowing neon signage and vintage facade.
 *    - Librairie des Étoiles (Antiquarian Bookstore).
 *    - Multistory residential apartments with balconies, illuminated windows, and fire escapes.
 * 4. Rich street furniture: Streetlamps, bus shelter, benches, planters with boxwood shrubs.
 * 5. Outskirts & Forest Transition: Architecture yields to stone walls, pine trees, and a winding trail.
 */

import React, { useMemo } from 'react'
import * as THREE from 'three'
import {
  getWetAsphaltTexture,
  getSidewalkPaverTexture,
  getCityBuildingFacadeTexture,
  getShopDisplayTexture,
  getStripedAwningTexture,
  getNeonSignTexture
} from '../../utils/cityTextures'

// Helper for multistory building block with illuminated windows
function CityBuilding({
  position = [0, 0, 0],
  width = 16,
  height = 16,
  depth = 16,
  facadeStyle = 'classic_brick',
  hasBalconies = true
}) {
  const facadeTexture = useMemo(() => getCityBuildingFacadeTexture(facadeStyle), [facadeStyle])

  const buildingMat = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      map: facadeTexture,
      roughness: 0.7,
      metalness: 0.15
    })
  }, [facadeTexture])

  const windowGlowMat = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.7,
      roughness: 0.2
    })
  }, [])

  const trimMat = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.5,
      metalness: 0.2
    })
  }, [])

  return (
    <group position={position}>
      {/* Main Structural Mass */}
      <mesh position={[0, height / 2, 0]} material={buildingMat} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
      </mesh>

      {/* Roof Cornice / Parapet */}
      <mesh position={[0, height + 0.25, 0]} material={trimMat}>
        <boxGeometry args={[width + 0.6, 0.5, depth + 0.6]} />
      </mesh>

      {/* Grid of Illuminated Windows on Facade Facing the Street */}
      {[...Array(3)].map((_, floor) =>
        [...Array(3)].map((_, col) => {
          const winY = 4.2 + floor * 3.6
          const winZ = -depth * 0.35 + col * (depth * 0.35)
          const isLeft = position[0] < 0
          const winX = isLeft ? width / 2 + 0.05 : -width / 2 - 0.05

          return (
            <group key={`${floor}_${col}`} position={[winX, winY, winZ]}>
              <mesh material={windowGlowMat}>
                <planeGeometry args={[1.2, 1.8]} />
              </mesh>
              {/* Stone Lintels & Sills */}
              <mesh position={[0, 1.0, 0.02]} material={trimMat}>
                <boxGeometry args={[1.5, 0.18, 0.1]} />
              </mesh>
              <mesh position={[0, -1.0, 0.02]} material={trimMat}>
                <boxGeometry args={[1.5, 0.14, 0.15]} />
              </mesh>
              {/* Optional Wrought Iron Balcony */}
              {hasBalconies && floor === 1 && (
                <mesh position={[isLeft ? 0.45 : -0.45, -0.6, 0]} material={trimMat}>
                  <boxGeometry args={[0.7, 0.8, 1.6]} />
                </mesh>
              )}
            </group>
          )
        })
      )}
    </group>
  )
}

// Streetlamp Helper
function Streetlamp({ position = [0, 0, 0] }) {
  const metalMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.9, roughness: 0.2 }), [])
  const glassMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 2.2,
    roughness: 0.1
  }), [])

  return (
    <group position={position}>
      {/* Base Pedestal */}
      <mesh position={[0, 0.25, 0]} material={metalMat} castShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.5, 12]} />
      </mesh>
      {/* Main Column Post */}
      <mesh position={[0, 2.3, 0]} material={metalMat} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 3.8, 12]} />
      </mesh>
      {/* Arched Arm towards Road */}
      <mesh position={[position[0] < 0 ? 0.35 : -0.35, 4.35, 0]} rotation={[0, 0, position[0] < 0 ? -0.4 : 0.4]} material={metalMat}>
        <cylinderGeometry args={[0.05, 0.05, 0.9, 8]} />
      </mesh>
      {/* Lantern Head Housing */}
      <mesh position={[position[0] < 0 ? 0.65 : -0.65, 4.3, 0]} material={metalMat}>
        <coneGeometry args={[0.28, 0.25, 8]} />
      </mesh>
      {/* Glowing Lantern Glass */}
      <mesh position={[position[0] < 0 ? 0.65 : -0.65, 4.15, 0]} material={glassMat}>
        <cylinderGeometry args={[0.18, 0.14, 0.22, 8]} />
      </mesh>
    </group>
  )
}

// Bus Stop Shelter Helper
function BusStopShelter({ position = [0, 0, 0] }) {
  const metalMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.85, roughness: 0.25 }), [])
  const glassMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#94a3b8', transparent: true, opacity: 0.45, roughness: 0.1 }), [])
  const benchMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.6 }), [])

  return (
    <group position={position}>
      {/* Roof Canopy */}
      <mesh position={[0, 2.4, 0]} material={metalMat} castShadow>
        <boxGeometry args={[1.8, 0.12, 3.8]} />
      </mesh>
      {/* Rear Glass Wall */}
      <mesh position={[0.8, 1.2, 0]} material={glassMat}>
        <boxGeometry args={[0.08, 2.3, 3.6]} />
      </mesh>
      {/* Side Glass Panels */}
      <mesh position={[0, 1.2, 1.8]} material={glassMat}>
        <boxGeometry args={[1.6, 2.3, 0.08]} />
      </mesh>
      <mesh position={[0, 1.2, -1.8]} material={glassMat}>
        <boxGeometry args={[1.6, 2.3, 0.08]} />
      </mesh>
      {/* Wooden Bench inside */}
      <mesh position={[0.3, 0.45, 0]} material={benchMat}>
        <boxGeometry args={[0.45, 0.08, 2.8]} />
      </mesh>
    </group>
  )
}

// Sidewalk Planter with Boxwood Shrub Helper
function PlanterBox({ position = [0, 0, 0] }) {
  const stoneMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.8 }), [])
  const leafMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.9 }), [])

  return (
    <group position={position}>
      {/* Concrete Box */}
      <mesh position={[0, 0.3, 0]} material={stoneMat} castShadow>
        <boxGeometry args={[0.85, 0.6, 1.8]} />
      </mesh>
      {/* Shrub Sphere */}
      <mesh position={[0, 0.75, 0]} material={leafMat} castShadow>
        <sphereGeometry args={[0.55, 8, 8]} />
      </mesh>
    </group>
  )
}

// Outskirts Pine Tree Helper
function PineTree({ position = [0, 0, 0], scale = 1.0 }) {
  const trunkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3f2e18', roughness: 0.9 }), [])
  const foliageMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.85 }), [])

  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Trunk */}
      <mesh position={[0, 2.0, 0]} material={trunkMat} castShadow>
        <cylinderGeometry args={[0.25, 0.4, 4.0, 8]} />
      </mesh>
      {/* Tiered Pine Foliage Cones */}
      <mesh position={[0, 4.0, 0]} material={foliageMat} castShadow>
        <coneGeometry args={[2.0, 2.8, 8]} />
      </mesh>
      <mesh position={[0, 5.8, 0]} material={foliageMat} castShadow>
        <coneGeometry args={[1.6, 2.4, 8]} />
      </mesh>
      <mesh position={[0, 7.3, 0]} material={foliageMat} castShadow>
        <coneGeometry args={[1.1, 2.0, 8]} />
      </mesh>
    </group>
  )
}

export default function CityDistrict() {
  const wetAsphaltTex = useMemo(() => {
    const t = getWetAsphaltTexture()
    t.repeat.set(1, 6)
    return t
  }, [])

  const sidewalkTex = useMemo(() => {
    const t = getSidewalkPaverTexture()
    t.repeat.set(3, 30)
    return t
  }, [])

  const asphaltMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      map: wetAsphaltTex,
      roughness: 0.16,
      metalness: 0.85,
      envMapIntensity: 1.2
    })
  }, [wetAsphaltTex])

  const sidewalkMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      map: sidewalkTex,
      roughness: 0.35,
      metalness: 0.3
    })
  }, [sidewalkTex])

  const curbMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.4,
      metalness: 0.2
    })
  }, [])

  // Shop Textures
  const cafeDisplay = useMemo(() => getShopDisplayTexture('cafe'), [])
  const bakeryDisplay = useMemo(() => getShopDisplayTexture('bakery'), [])
  const bookDisplay = useMemo(() => getShopDisplayTexture('bookstore'), [])
  const cafeAwningTex = useMemo(() => getStripedAwningTexture('#7f1d1d', '#fef3c7'), [])
  const bakeryAwningTex = useMemo(() => getStripedAwningTexture('#1e3a8a', '#fef3c7'), [])
  const neonJazzTex = useMemo(() => getNeonSignTexture('JAZZ CLUB', '#38bdf8', '#0284c7'), [])

  return (
    <group>
      {/* ================================================================= */}
      {/* 1. STREET & SIDEWALK GROUND SURFACES                              */}
      {/* ================================================================= */}
      {/* Central Wet Asphalt Boulevard (Z = 0 to 66) */}
      <mesh position={[0, 0.0, 33.0]} rotation={[-Math.PI / 2, 0, 0]} material={asphaltMaterial} receiveShadow>
        <planeGeometry args={[12.0, 66.0]} />
      </mesh>

      {/* West Elevated Sidewalk (X = -8.25, width 4.5m, Y = 0.15m) */}
      <mesh position={[-8.25, 0.15, 33.0]} rotation={[-Math.PI / 2, 0, 0]} material={sidewalkMaterial} receiveShadow>
        <planeGeometry args={[4.5, 66.0]} />
      </mesh>
      {/* West Granite Curb Lip */}
      <mesh position={[-6.0, 0.075, 33.0]} material={curbMaterial} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.15, 66.0]} />
      </mesh>

      {/* East Elevated Sidewalk (X = 8.25, width 4.5m, Y = 0.15m) */}
      <mesh position={[8.25, 0.15, 33.0]} rotation={[-Math.PI / 2, 0, 0]} material={sidewalkMaterial} receiveShadow>
        <planeGeometry args={[4.5, 66.0]} />
      </mesh>
      {/* East Granite Curb Lip */}
      <mesh position={[6.0, 0.075, 33.0]} material={curbMaterial} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.15, 66.0]} />
      </mesh>

      {/* Pedestrian Zebra Crossings (Z = 20.0 and Z = 50.0) */}
      {[20.0, 50.0].map((cz, idx) => (
        <group key={idx} position={[0, 0.005, cz]}>
          {[-4.5, -3.0, -1.5, 0, 1.5, 3.0, 4.5].map((cx, i) => (
            <mesh key={i} position={[cx, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.8, 3.2]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.1} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ================================================================= */}
      {/* 2. WEST BUILDINGS & VINTAGE SHOP FRONTS                           */}
      {/* ================================================================= */}
      {/* West Block 1: Residential Apartments (Z = 9) */}
      <CityBuilding position={[-18.5, 0, 9]} width={16} height={18} depth={17} facadeStyle="classic_brick" />

      {/* West Block 2: Café de la Nuit (Z = 26) */}
      <CityBuilding position={[-18.5, 0, 26]} width={16} height={18} depth={16} facadeStyle="limestone" />
      {/* Café Display Window on Streetfront */}
      <mesh position={[-10.45, 1.5, 26]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[6.5, 2.4]} />
        <meshBasicMaterial map={cafeDisplay} />
      </mesh>
      {/* Striped Canopy Awning */}
      <mesh position={[-9.6, 2.8, 26]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[1.6, 0.1, 7.0]} />
        <meshStandardMaterial map={cafeAwningTex} />
      </mesh>

      {/* Outdoor Café Patio: Tables & Chairs on Sidewalk */}
      {[-1.8, 0, 1.8].map((zOffset, i) => (
        <group key={i} position={[-8.8, 0.15, 26 + zOffset]}>
          {/* Round Table */}
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.04, 16]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.4, 8]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          {/* Chairs */}
          <mesh position={[-0.45, 0.3, 0]}>
            <boxGeometry args={[0.32, 0.05, 0.32]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
          <mesh position={[0.45, 0.3, 0]}>
            <boxGeometry args={[0.32, 0.05, 0.32]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
        </group>
      ))}

      {/* West Block 3: Jazz Club & Boutique (Z = 42) */}
      <CityBuilding position={[-18.5, 0, 42]} width={16} height={19} depth={16} facadeStyle="slate_modern" />
      {/* Glowing Neon Jazz Sign */}
      <mesh position={[-10.42, 4.2, 42]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[4.2, 1.1]} />
        <meshBasicMaterial map={neonJazzTex} />
      </mesh>

      {/* West Block 4: Classical Townhouses (Z = 58) */}
      <CityBuilding position={[-18.5, 0, 58]} width={16} height={17} depth={16} facadeStyle="classic_brick" />

      {/* ================================================================= */}
      {/* 3. EAST BUILDINGS & RETAIL FRONTS                                 */}
      {/* ================================================================= */}
      {/* East Block 1: Grand Townhomes (Z = 9) */}
      <CityBuilding position={[18.5, 0, 9]} width={16} height={18} depth={17} facadeStyle="limestone" />

      {/* East Block 2: Boulangerie Dorée (Z = 26) */}
      <CityBuilding position={[18.5, 0, 26]} width={16} height={18} depth={16} facadeStyle="classic_brick" />
      <mesh position={[10.45, 1.5, 26]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[6.5, 2.4]} />
        <meshBasicMaterial map={bakeryDisplay} />
      </mesh>
      <mesh position={[9.6, 2.8, 26]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[1.6, 0.1, 7.0]} />
        <meshStandardMaterial map={bakeryAwningTex} />
      </mesh>

      {/* East Block 3: Bookstore & Gallery (Z = 42) */}
      <CityBuilding position={[18.5, 0, 42]} width={16} height={19} depth={16} facadeStyle="limestone" />
      <mesh position={[10.45, 1.5, 42]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[6.5, 2.4]} />
        <meshBasicMaterial map={bookDisplay} />
      </mesh>

      {/* East Block 4: Residential Terraces (Z = 58) */}
      <CityBuilding position={[18.5, 0, 58]} width={16} height={17} depth={16} facadeStyle="slate_modern" />

      {/* ================================================================= */}
      {/* 4. STREET FURNITURE: LAMPS, BENCHES, BUS STOP, PLANTERS           */}
      {/* ================================================================= */}
      {/* Streetlamps along West & East Curbs */}
      {[6, 20, 34, 48, 62].map((z, idx) => (
        <group key={idx}>
          <Streetlamp position={[-6.2, 0.15, z]} />
          <Streetlamp position={[6.2, 0.15, z]} />
        </group>
      ))}

      {/* Bus Stop Shelter (East Sidewalk at Z = 30) */}
      <BusStopShelter position={[8.2, 0.15, 30]} />

      {/* Sidewalk Planters with Boxwood */}
      <PlanterBox position={[-7.6, 0.15, 10.0]} />
      <PlanterBox position={[-7.6, 0.15, 38.0]} />
      <PlanterBox position={[7.6, 0.15, 10.0]} />
      <PlanterBox position={[7.6, 0.15, 46.0]} />

      {/* Benches */}
      <group position={[-9.2, 0.15, 48.0]}>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[0.5, 0.08, 1.8]} />
          <meshStandardMaterial color="#451a03" roughness={0.7} />
        </mesh>
      </group>
      <group position={[9.2, 0.15, 18.0]}>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[0.5, 0.08, 1.8]} />
          <meshStandardMaterial color="#451a03" roughness={0.7} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 5. OUTSKIRTS & FOREST NATURE TRANSITION (Z = 66 to 100)          */}
      {/* ================================================================= */}
      {/* Winding Country Road Surface */}
      <mesh position={[0, 0.08, 83.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.0, 34.0]} />
        <meshStandardMaterial color="#1e2229" roughness={0.65} metalness={0.2} />
      </mesh>

      {/* Flanking Stone Boundary Walls */}
      <mesh position={[-5.8, 0.6, 83.0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 1.2, 34.0]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>
      <mesh position={[5.8, 0.6, 83.0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 1.2, 34.0]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>

      {/* Pine Trees lining the Outskirts */}
      {[
        [-7.5, 0.0, 70.0, 1.1],
        [-8.2, 0.0, 78.0, 1.3],
        [-7.8, 0.0, 86.0, 1.2],
        [-8.5, 0.0, 94.0, 1.4],
        [7.5, 0.0, 71.0, 1.15],
        [8.4, 0.0, 79.0, 1.25],
        [7.9, 0.0, 87.0, 1.35],
        [8.6, 0.0, 95.0, 1.45]
      ].map(([tx, ty, tz, scale], idx) => (
        <PineTree key={idx} position={[tx, ty, tz]} scale={scale} />
      ))}

      {/* Forest Trail Gate Posts at Z = 92 */}
      <group position={[0, 0, 92]}>
        {/* Left Gate Post */}
        <mesh position={[-2.8, 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 2.8, 8]} />
          <meshStandardMaterial color="#3f2e18" roughness={0.85} />
        </mesh>
        {/* Right Gate Post */}
        <mesh position={[2.8, 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 2.8, 8]} />
          <meshStandardMaterial color="#3f2e18" roughness={0.85} />
        </mesh>
        {/* Wooden Overhead Trail Sign */}
        <mesh position={[0, 2.7, 0]} castShadow>
          <boxGeometry args={[5.8, 0.45, 0.12]} />
          <meshStandardMaterial color="#2d1808" roughness={0.8} />
        </mesh>
      </group>
    </group>
  )
}
