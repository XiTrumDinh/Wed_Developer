import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, useProgress } from '@react-three/drei'
import { Suspense, useEffect, useState, useRef } from 'react'
import { Model } from './components/Room'
import * as THREE from 'three'

const MENU_VIEWS = {
  DEFAULT: { cameraPos: [-10, 5.5, 20], targetPos: [0, -4, 0] },
  ABOUT: { cameraPos: [-0.2, -2.0, 0.5], targetPos: [-0.2, -2, 0] },
  CONTACT: { cameraPos: [0, -2.5, 2], targetPos: [1, -2.5, 2] },
  WORKS: { cameraPos: [-0.2, -2.0, 0.5], targetPos: [-0.2, -2, 0] },
  SKILLS: { cameraPos: [-0.2, -2.0, 0.5], targetPos: [-0.2, -2, 0] }
}

function CameraController({ activeMenu, controlsRef, setIsMoving }) {
  const isAutoMovingRef = useRef(false)
  const lastMenuRef = useRef(activeMenu)

  useEffect(() => {
    if (activeMenu !== lastMenuRef.current) {
      isAutoMovingRef.current = true
      setIsMoving(true) // 🔥 Báo cho App biết camera bắt đầu di chuyển để khóa màn hình
      lastMenuRef.current = activeMenu
    }
  }, [activeMenu, setIsMoving])

  useFrame((state) => {
    if (!isAutoMovingRef.current) return
    const view = MENU_VIEWS[activeMenu] || MENU_VIEWS.DEFAULT
    const targetViewPos = new THREE.Vector3(...view.cameraPos)

    // Camera di chuyển tịnh tiến đến mục tiêu
    state.camera.position.lerp(targetViewPos, 0.05)

    if (controlsRef.current) {
      const currentTarget = controlsRef.current.target
      currentTarget.lerp(new THREE.Vector3(...view.targetPos), 0.05)
      controlsRef.current.update()
    }

    // Khi khoảng cách đến đích siêu nhỏ (đã đến nơi)
    if (state.camera.position.distanceTo(targetViewPos) < 0.01) {
      isAutoMovingRef.current = false
      setIsMoving(false) // 🔥 Báo cho App biết camera đã dừng hẳn, mở khóa tương tác
    }
  })

  useEffect(() => {
    const handleStart = () => {
      isAutoMovingRef.current = false
      setIsMoving(false)
    }
    const controls = controlsRef.current
    if (controls) controls.addEventListener('start', handleStart)
    return () => { if (controls) controls.removeEventListener('start', handleStart) }
  }, [controlsRef, setIsMoving])

  return null
}

function App() {
  const { progress } = useProgress()
  const [loading, setLoading] = useState(true)
  const [activeMenu, setActiveMenu] = useState('DEFAULT')
  const controlsRef = useRef()
  const [isPortrait, setIsPortrait] = useState(false)

  // 🔒 STATE QUẢN LÝ KHÓA MÀN HÌNH LÚC XOAY CAMERA
  const [isMoving, setIsMoving] = useState(false)

  useEffect(() => {
    const checkOrientation = () => {
      const mobileDevice = window.innerWidth <= 1024
      const portraitMode = window.innerHeight > window.innerWidth
      setIsPortrait(mobileDevice && portraitMode)
    }

    checkOrientation()
    window.addEventListener('resize', checkOrientation)
    return () => window.removeEventListener('resize', checkOrientation)
  }, [])

  useEffect(() => {
    if (progress === 100) {
      const timer = setTimeout(() => setLoading(false), 500)
      return () => clearTimeout(timer)
    }
  }, [progress])

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', backgroundColor: '#020205', overflow: 'hidden' }}>

      {/* 🛑 LỚP PHỦ TRONG SUỐT KHÓA CLICK (Chỉ xuất hiện khi camera đang di chuyển) */}
      {/* 🛑 LỚP PHỦ TRONG SUỐT KHÓA CLICK (Giữ con trỏ chuột bình thường) */}
      {isMoving && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'transparent', // Trong suốt hoàn toàn
          zIndex: 9999,                    // Đè lên trên để chặn click
          pointerEvents: 'auto',           // Hấp thụ mọi cú click/chạm
          cursor: 'default'                // 🌟 Trả lại con trỏ chuột mũi tên bình thường cho cậu nè!
        }} />
      )}

      {/* 🔄 Màn hình chặn bắt xoay ngang trên Mobile */}
      {isPortrait && (
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          backgroundColor: '#0a0a12', display: 'flex', flexDirection: 'column',
          justifyContent: 'center', alignItems: 'center', zIndex: 10000, color: '#fff',
          padding: '20px', textAlign: 'center'
        }}>
          <div style={{ fontSize: '50px', marginBottom: '20px', animation: 'rotateDevice 2s infinite ease-in-out' }}>🔄</div>
          <h3 style={{ margin: '0 0 10px 0', color: '#ff69b4' }}>Vui lòng xoay ngang điện thoại</h3>
          <p style={{ fontSize: '14px', color: '#85a5ff', margin: 0 }}>Để có trải nghiệm tham quan phòng 3D tốt nhất cậu nhé!</p>

          <style>{`
            @keyframes rotateDevice {
              0% { transform: rotate(0deg); }
              50% { transform: rotate(-90deg); }
              100% { transform: rotate(0deg); }
            }
          `}</style>
        </div>
      )}

      {/* Màn hình Loading */}
      {loading && !isPortrait && (
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          backgroundColor: '#07070f', display: 'flex', flexDirection: 'column',
          justifyContent: 'center', alignItems: 'center', zIndex: 999, color: '#fff'
        }}>
          <h2>Đang dựng phòng 3D...</h2>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#ff69b4' }}>{Math.round(progress)}%</div>
        </div>
      )}

      {/* Canvas 3D */}
      <Canvas
        camera={{ position: [-10, 5.5, 20], fov: 45 }}
        shadows
        gl={{
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
          antialias: true
        }}
      >
        <color attach="background" args={['#030308']} />

        {/* Truyền hàm setIsMoving vào controller để điều khiển trạng thái khóa */}
        <CameraController activeMenu={activeMenu} controlsRef={controlsRef} setIsMoving={setIsMoving} />

        <ambientLight intensity={0.01} color="#0a0a20" />
        <directionalLight position={[-5, 10, 5]} intensity={0.3} color="#4d62ad" castShadow />

        <pointLight position={[0, -3, 1]} intensity={6} color="#ff69b4" distance={15} decay={2} castShadow />
        <pointLight position={[0, -3, 1]} intensity={18} color="#ff007f" distance={3.5} decay={1} />
        <pointLight position={[2, -3.5, -1]} intensity={5} color="#00ffff" distance={15} decay={2} castShadow />
        <pointLight position={[2, -3.5, -1]} intensity={15} color="#00aaff" distance={3.5} decay={1} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6, 0]} receiveShadow>
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#06060b" roughness={0.7} metalness={0.1} />
        </mesh>

        <Suspense fallback={null}>
          <Model
            position={[0, -6, 0]}
            rotation={[0, Math.PI, 0]}
            activeMenu={activeMenu}
            onSelectMenu={(menu) => setActiveMenu(menu)}
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enableZoom={!isMoving} // 💡 Khóa luôn tính năng dùng ngón tay kéo zoom/xoay của OrbitControls khi cam đang chạy
          maxPolarAngle={Math.PI / 2}
          minPolarAngle={Math.PI / 6}
          enablePan={false}
         
          maxDistance={30}
        />
      </Canvas>

    </div>
  )
}

export default App