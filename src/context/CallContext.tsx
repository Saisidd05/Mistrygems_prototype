import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Camera,
  Mic,
  MicOff,
  Phone,
  PhoneIncoming,
  PhoneOff,
  RefreshCw,
  ShieldCheck,
  Video,
  VideoOff,
  X,
} from 'lucide-react'
import { useAuth } from './AuthContext'
import { useChatNotificationCenter } from './ChatNotificationContext'
import { useToast } from '../components/ui/Toast'

export type CallType = 'audio' | 'video'

export interface StartCallParams {
  peerId: string
  peerName: string
  callType: CallType
}

interface IncomingCallData {
  id: string
  callerId: string
  callerName: string
  callType: CallType
}

interface ActiveCallState {
  callId: string
  peerId: string
  peerName: string
  callType: CallType
  role: 'caller' | 'callee'
  status: 'ringing' | 'connected'
}

interface CallContextValue {
  startCall: (params: StartCallParams) => void
  isInCall: boolean
}

const CallContext = createContext<CallContextValue | undefined>(undefined)

function getToken() {
  try {
    const saved = sessionStorage.getItem('mistry-auth') ?? localStorage.getItem('mistry-auth')
    return saved ? (JSON.parse(saved)?.token || '') : ''
  } catch {
    return ''
  }
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getToken()}`,
  }
}

function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function getInitials(name: string) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0])
      .join('')
      .toUpperCase() || name.slice(0, 2).toUpperCase()
  )
}

function buildSafeRoomId(callId: string) {
  return `MG${callId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 26)}`
}

function buildDirectStreamUrls(
  callId: string,
  callType: CallType,
  role: 'caller' | 'callee',
  displayName: string,
  facingMode: 'user' | 'environment'
) {
  const room = buildSafeRoomId(callId)
  const myStreamId = role === 'caller' ? `c${room}` : `r${room}`
  const peerStreamId = role === 'caller' ? `r${room}` : `c${room}`

  if (callType === 'audio') {
    const params = new URLSearchParams({
      room,
      miconly: '1',
      vd: '0',
      autostart: '1',
      cleanoutput: '1',
      transparent: '1',
      noheader: '1',
      nopreview: '1',
      nofileshare: '1',
      nochat: '1',
      label: displayName.slice(0, 24),
    })
    return {
      pushUrl: `https://vdo.ninja/?${params.toString()}`,
      viewUrl: null as string | null,
    }
  }

  // Direct 1-to-1 WhatsApp-style Video Call:
  // 1) pushUrl broadcasts local camera (front or back) + mic and renders in the floating PiP corner
  // 2) viewUrl receives the remote peer's camera + mic full-screen
  const pushParams = new URLSearchParams({
    push: myStreamId,
    webcam: '1',
    autostart: '1',
    cleanoutput: '1',
    transparent: '1',
    noheader: '1',
    cover: '1',
    facingmode: facingMode,
    mirror: facingMode === 'user' ? '1' : '0',
    nofileshare: '1',
    nochat: '1',
  })
  const viewParams = new URLSearchParams({
    view: peerStreamId,
    autostart: '1',
    cleanoutput: '1',
    transparent: '1',
    noheader: '1',
    cover: '1',
  })

  return {
    pushUrl: `https://vdo.ninja/?${pushParams.toString()}`,
    viewUrl: `https://vdo.ninja/?${viewParams.toString()}`,
  }
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

async function subscribeBrowserToBackgroundPush() {
  if (typeof window === 'undefined') return
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return
  if (Notification.permission !== 'granted') return
  const token = getToken()
  if (!token) return

  try {
    await navigator.serviceWorker.register('/sw.js').catch(() => {})
    const readyReg = await navigator.serviceWorker.ready
    if (!readyReg?.pushManager) return

    const keyRes = await fetch('/api/push')
    if (!keyRes.ok) return
    const { publicKey } = await keyRes.json()
    if (!publicKey) return

    const appServerKey = urlBase64ToUint8Array(publicKey)
    let subscription = await readyReg.pushManager.getSubscription()
    if (!subscription) {
      try {
        subscription = await readyReg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appServerKey,
        })
      } catch {
        // Retry once after clearing any stale subscription with a mismatched VAPID key
        const stale = await readyReg.pushManager.getSubscription().catch(() => null)
        if (stale) await stale.unsubscribe().catch(() => {})
        subscription = await readyReg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appServerKey,
        })
      }
    }

    await fetch('/api/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ subscription: subscription.toJSON() }),
    })
  } catch {
    // Push subscription is best-effort
  }
}

export function CallProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { triggerNotification } = useChatNotificationCenter()
  const { showToast } = useToast()

  // Step 1: Outgoing permission confirmation modal ("Allow & Continue")
  const [pendingOutgoing, setPendingOutgoing] = useState<StartCallParams | null>(null)
  const [requestingMedia, setRequestingMedia] = useState(false)
  const [permissionError, setPermissionError] = useState<string | null>(null)

  // Step 2: Incoming call modal
  const [incomingCall, setIncomingCall] = useState<IncomingCallData | null>(null)

  // Step 3: Active real-time call state
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null)
  const [micMuted, setMicMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const callIframeRef = useRef<HTMLIFrameElement | null>(null)
  const ringingVideoRef = useRef<HTMLVideoElement | null>(null)
  const ringingStreamRef = useRef<MediaStream | null>(null)
  const ringtoneRef = useRef<HTMLAudioElement | null>(null)
  const activeCallRef = useRef<ActiveCallState | null>(null)
  activeCallRef.current = activeCall
  const incomingCallRef = useRef<IncomingCallData | null>(null)
  incomingCallRef.current = incomingCall
  const ignoredIncomingIdsRef = useRef<Set<string>>(new Set())

  const selfDisplayName = user?.workshopName || user?.companyName || user?.name || 'Mistry Gems'

  const stopRingtone = useCallback(() => {
    const ring = ringtoneRef.current
    if (!ring) return
    ring.pause()
    ring.currentTime = 0
  }, [])

  const startRingtone = useCallback(() => {
    try {
      if (!ringtoneRef.current) {
        const audio = new Audio('/call-ringtone.mp3')
        audio.loop = true
        audio.preload = 'auto'
        audio.volume = 0.9
        ringtoneRef.current = audio
      }
      const ring = ringtoneRef.current
      ring.loop = true
      ring.volume = 0.9
      if (ring.paused) {
        ring.currentTime = 0
        void ring.play().catch(() => {})
      }
    } catch {
      // ignore audio errors
    }
  }, [])

  const stopRingingPreview = useCallback(() => {
    if (ringingStreamRef.current) {
      ringingStreamRef.current.getTracks().forEach(track => track.stop())
      ringingStreamRef.current = null
    }
    if (ringingVideoRef.current) {
      ringingVideoRef.current.srcObject = null
    }
  }, [])

  const cleanupCall = useCallback(() => {
    stopRingtone()
    stopRingingPreview()
    setActiveCall(null)
    setMicMuted(false)
    setCameraOff(false)
    setElapsedSeconds(0)
  }, [stopRingtone, stopRingingPreview])

  const endCall = useCallback(async (notifyServer = true) => {
    const current = activeCallRef.current
    cleanupCall()
    if (current) {
      triggerNotification({
        id: `call-ended-${current.callId}`,
        purpose: 'Incoming Call',
        title: `${current.callType === 'video' ? 'Video' : 'Voice'} Call Ended`,
        message: `Call with ${current.peerName} has ended.`,
        playSound: false,
        showBrowserPopup: false,
      })
    }
    if (notifyServer && current?.callId) {
      try {
        await fetch('/api/call', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'end', callId: current.callId }),
        })
      } catch {
        // best-effort
      }
    }
  }, [cleanupCall, triggerNotification])

  // Verify browser microphone/camera permission cleanly, then immediately release probe tracks
  const verifyMediaPermission = useCallback(async (callType: CallType): Promise<void> => {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      throw new Error('Your browser does not support audio/video calls on this connection (HTTPS required).')
    }
    try {
      const probeStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video',
      })
      probeStream.getTracks().forEach(track => track.stop())
    } catch (err) {
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        throw new Error(
          callType === 'video'
            ? 'Camera & microphone permission was denied. Please allow access in your browser address bar and try again.'
            : 'Microphone permission was denied. Please allow microphone access in your browser address bar and try again.'
        )
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        throw new Error(
          callType === 'video'
            ? 'No camera or microphone was detected on this device.'
            : 'No microphone was detected on this device.'
        )
      }
      throw new Error('Unable to access your microphone/camera. Please check device permissions.')
    }
  }, [])

  // Open pre-call "Allow & Continue" prompt (and ensure browser push is subscribed for background calls)
  const startCall = useCallback((params: StartCallParams) => {
    if (activeCallRef.current) {
      showToast('You are already in an active call.', 'info')
      return
    }
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission().then(res => {
        if (res === 'granted') {
          window.dispatchEvent(new Event('mistry-notif-permission-granted'))
          void subscribeBrowserToBackgroundPush()
        }
      }).catch(() => {})
    }
    setPermissionError(null)
    setPendingOutgoing(params)
  }, [showToast])

  // User clicked "Allow & Continue" on outgoing call permission modal
  const confirmAndStartCall = useCallback(async () => {
    if (!pendingOutgoing) return
    setRequestingMedia(true)
    setPermissionError(null)

    try {
      await verifyMediaPermission(pendingOutgoing.callType)

      const res = await fetch('/api/call', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          action: 'start',
          calleeId: pendingOutgoing.peerId,
          calleeName: pendingOutgoing.peerName,
          callType: pendingOutgoing.callType,
          offer: { type: 'room' },
        }),
      })

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.error || 'Could not start call.')
      }

      const data = await res.json()
      setActiveCall({
        callId: String(data.id),
        peerId: pendingOutgoing.peerId,
        peerName: pendingOutgoing.peerName,
        callType: pendingOutgoing.callType,
        role: 'caller',
        status: 'ringing',
      })
      setPendingOutgoing(null)
    } catch (err) {
      cleanupCall()
      setPermissionError(err instanceof Error ? err.message : 'Unable to start call.')
    } finally {
      setRequestingMedia(false)
    }
  }, [pendingOutgoing, verifyMediaPermission, cleanupCall])

  // Receiver clicked "Allow & Accept" on incoming call modal
  const acceptIncomingCall = useCallback(async () => {
    const incoming = incomingCallRef.current
    if (!incoming) return
    setRequestingMedia(true)
    setPermissionError(null)

    try {
      await verifyMediaPermission(incoming.callType)

      const res = await fetch('/api/call', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          action: 'answer',
          callId: incoming.id,
          answer: { type: 'room', accepted: true },
        }),
      })

      if (!res.ok) {
        throw new Error('Call is no longer available.')
      }

      ignoredIncomingIdsRef.current.add(incoming.id)
      setIncomingCall(null)
      setActiveCall({
        callId: incoming.id,
        peerId: incoming.callerId,
        peerName: incoming.callerName,
        callType: incoming.callType,
        role: 'callee',
        status: 'connected',
      })
    } catch (err) {
      cleanupCall()
      setPermissionError(err instanceof Error ? err.message : 'Unable to accept call.')
    } finally {
      setRequestingMedia(false)
    }
  }, [verifyMediaPermission, cleanupCall])

  const declineIncomingCall = useCallback(async () => {
    const incoming = incomingCallRef.current
    if (!incoming) return
    ignoredIncomingIdsRef.current.add(incoming.id)
    setIncomingCall(null)
    setPermissionError(null)
    try {
      await fetch('/api/call', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ action: 'decline', callId: incoming.id }),
      })
    } catch {
      // ignore
    }
  }, [])

  // Call duration timer
  useEffect(() => {
    if (!activeCall || activeCall.status !== 'connected') return
    const timer = window.setInterval(() => setElapsedSeconds(s => s + 1), 1000)
    return () => window.clearInterval(timer)
  }, [activeCall?.callId, activeCall?.status])

  // WhatsApp-style live local camera preview while an outgoing video call is ringing
  useEffect(() => {
    if (!activeCall || activeCall.callType !== 'video' || activeCall.status !== 'ringing' || cameraOff) {
      stopRingingPreview()
      return
    }
    let cancelled = false
    void navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode }, audio: false })
      .then(stream => {
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop())
          return
        }
        ringingStreamRef.current = stream
        if (ringingVideoRef.current) {
          ringingVideoRef.current.srcObject = stream
          void ringingVideoRef.current.play().catch(() => {})
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
      stopRingingPreview()
    }
  }, [activeCall?.callId, activeCall?.callType, activeCall?.status, cameraOff, facingMode, stopRingingPreview])

  // Subscribe signed-in user to background Web Push so calls arrive even when website is closed (mobile & laptop)
  useEffect(() => {
    if (!isAuthenticated || !user) return
    void subscribeBrowserToBackgroundPush()

    const onPermissionGranted = () => {
      void subscribeBrowserToBackgroundPush()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void subscribeBrowserToBackgroundPush()
      }
    }
    window.addEventListener('mistry-notif-permission-granted', onPermissionGranted)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('mistry-notif-permission-granted', onPermissionGranted)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [isAuthenticated, user])

  // Handle opening the app from a background call notification (?incomingCall=<id>&callAction=...)
  useEffect(() => {
    if (!isAuthenticated || !user) return
    const params = new URLSearchParams(location.search)
    const callId = params.get('incomingCall')
    if (!callId) return
    const callAction = params.get('callAction')

    params.delete('incomingCall')
    params.delete('callAction')
    const cleanSearch = params.toString()
    navigate(`${location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`, { replace: true })

    if (callAction === 'decline') {
      ignoredIncomingIdsRef.current.add(callId)
      void fetch('/api/call', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ action: 'decline', callId }),
      }).catch(() => {})
      return
    }

    void fetch(`/api/call?callId=${encodeURIComponent(callId)}`, { headers: authHeaders() })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!data || data.status !== 'ringing') return
        setPermissionError(null)
        setIncomingCall({
          id: data.id,
          callerId: data.callerId,
          callerName: data.callerName,
          callType: data.callType === 'video' ? 'video' : 'audio',
        })
      })
      .catch(() => {})
  }, [isAuthenticated, user, location.search, location.pathname, navigate])

  // Poll for incoming calls globally while logged in
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setIncomingCall(null)
      cleanupCall()
      return
    }
    let cancelled = false
    const checkIncoming = async () => {
      if (activeCallRef.current) return
      try {
        const token = getToken()
        if (!token) return
        const res = await fetch('/api/call?incoming=1', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok || cancelled) return
        const data = await res.json()
        const call = data?.call as IncomingCallData | null
        if (!call) {
          if (incomingCallRef.current) setIncomingCall(null)
          return
        }
        if (ignoredIncomingIdsRef.current.has(call.id)) return
        if (incomingCallRef.current?.id !== call.id) {
          setPermissionError(null)
          setIncomingCall(call)
          if (document.hidden) {
            triggerNotification({
              id: `incoming-call-${call.id}`,
              purpose: 'Incoming Call',
              title: `Incoming ${call.callType === 'video' ? 'Video' : 'Voice'} Call`,
              message: `${call.callerName} is calling you on Mistry Gems`,
              tag: `call-${call.id}`,
              playSound: false,
            })
          }
        }
      } catch {
        // silent while offline
      }
    }

    void checkIncoming()
    const timer = window.setInterval(() => void checkIncoming(), 2000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [isAuthenticated, user, cleanupCall, triggerNotification])

  // Play custom /call-ringtone.mp3 in a loop while outgoing or incoming call is ringing (voice & video)
  const isRinging = Boolean(
    (incomingCall && !activeCall) ||
    (activeCall && activeCall.status === 'ringing')
  )

  useEffect(() => {
    if (isRinging) {
      startRingtone()
      const retryPlay = () => {
        if (ringtoneRef.current && ringtoneRef.current.paused) {
          void ringtoneRef.current.play().catch(() => {})
        }
      }
      window.addEventListener('pointerdown', retryPlay, { passive: true })
      window.addEventListener('keydown', retryPlay, { passive: true })
      return () => {
        window.removeEventListener('pointerdown', retryPlay)
        window.removeEventListener('keydown', retryPlay)
        stopRingtone()
      }
    }
    stopRingtone()
  }, [isRinging, startRingtone, stopRingtone])

  // Poll active call status for accept, decline, or remote hangup
  useEffect(() => {
    if (!activeCall) return
    let cancelled = false

    const syncCall = async () => {
      const current = activeCallRef.current
      if (!current) return

      try {
        const res = await fetch(`/api/call?callId=${encodeURIComponent(current.callId)}`, {
          headers: authHeaders(),
        })
        if (!res.ok || cancelled) return
        const data = await res.json()

        if (data.status === 'declined') {
          triggerNotification({
            id: `call-declined-${current.callId}`,
            purpose: 'Incoming Call',
            title: 'Call Declined',
            message: `${current.peerName} declined your ${current.callType} call.`,
            playSound: false,
            showBrowserPopup: false,
          })
          cleanupCall()
          return
        }
        if (data.status === 'ended') {
          triggerNotification({
            id: `call-remote-ended-${current.callId}`,
            purpose: 'Incoming Call',
            title: `${current.callType === 'video' ? 'Video' : 'Voice'} Call Ended`,
            message: `${current.peerName} ended the call.`,
            playSound: false,
            showBrowserPopup: false,
          })
          cleanupCall()
          return
        }

        if (data.status === 'accepted' && current.status !== 'connected') {
          stopRingtone()
          stopRingingPreview()
          setActiveCall(prev => (prev ? { ...prev, status: 'connected' } : prev))
        }
      } catch {
        // retry on next tick
      }
    }

    void syncCall()
    const timer = window.setInterval(() => void syncCall(), 1000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [activeCall?.callId, cleanupCall, stopRingtone, stopRingingPreview, triggerNotification])

  useEffect(() => {
    return () => cleanupCall()
  }, [cleanupCall])

  const toggleMic = () => {
    const nextMuted = !micMuted
    setMicMuted(nextMuted)
    try {
      callIframeRef.current?.contentWindow?.postMessage({ mic: !nextMuted }, '*')
    } catch {
      // ignore
    }
  }

  const toggleCamera = () => {
    const nextOff = !cameraOff
    setCameraOff(nextOff)
    try {
      callIframeRef.current?.contentWindow?.postMessage({ camera: !nextOff }, '*')
    } catch {
      // ignore
    }
  }

  const switchCameraFacing = () => {
    setFacingMode(current => {
      const next = current === 'user' ? 'environment' : 'user'
      return next
    })
  }

  const directStreams = useMemo(() => {
    if (!activeCall || activeCall.status !== 'connected') return null
    return buildDirectStreamUrls(activeCall.callId, activeCall.callType, activeCall.role, selfDisplayName, facingMode)
  }, [activeCall?.callId, activeCall?.callType, activeCall?.role, activeCall?.status, selfDisplayName, facingMode])

  const value = useMemo(
    () => ({
      startCall,
      isInCall: Boolean(activeCall),
    }),
    [startCall, activeCall]
  )

  return (
    <CallContext.Provider value={value}>
      {children}

      {/* ── 1. Outgoing Permission ("Allow & Continue") Modal ── */}
      <AnimatePresence>
        {pendingOutgoing && !activeCall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              style={{ background: 'linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%)' }}
              className="w-full max-w-md rounded-3xl border border-white/60 p-6 text-[#111111] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F4D] text-white shadow-lg">
                    {pendingOutgoing.callType === 'video' ? <Video size={22} /> : <Phone size={22} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <img src="/logo-icon.png" alt="Mistry Gems" className="h-4 w-4 rounded object-contain bg-white/80 p-0.5" />
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B1F4D]">
                        Mistry Gems Call
                      </span>
                    </div>
                    <h3 className="font-heading text-base font-extrabold" style={{ color: '#111111' }}>
                      {pendingOutgoing.callType === 'video' ? 'Start Video Call' : 'Start Audio Call'}
                    </h3>
                    <p className="text-xs font-medium text-[#3A3A40]">Calling {pendingOutgoing.peerName}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setPendingOutgoing(null); setPermissionError(null) }}
                  className="rounded-full p-1.5 text-[#3A3A40] hover:bg-white/50 hover:text-[#111111]"
                  aria-label="Cancel call"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mt-5 space-y-2.5 rounded-2xl border border-[#111111]/10 bg-white/65 p-4 text-xs text-[#2E3137] backdrop-blur-sm">
                <p className="flex items-center gap-2 font-bold text-[#111111]">
                  <ShieldCheck size={15} className="text-[#0B1F4D] shrink-0" />
                  Permissions required to continue
                </p>
                <div className="flex items-center gap-2 text-[#2E3137]">
                  <Mic size={14} className="text-emerald-700 shrink-0" />
                  <span>Microphone access for live voice audio</span>
                </div>
                {pendingOutgoing.callType === 'video' && (
                  <div className="flex items-center gap-2 text-[#2E3137]">
                    <Camera size={14} className="text-[#0284C7] shrink-0" />
                    <span>Camera access for live video preview &amp; call</span>
                  </div>
                )}
              </div>

              {permissionError && (
                <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/15 px-3 py-2 text-xs font-medium text-red-900">
                  {permissionError}
                </p>
              )}

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => { setPendingOutgoing(null); setPermissionError(null) }}
                  disabled={requestingMedia}
                  className="rounded-full border border-[#111111]/15 bg-white/60 px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-white/85 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmAndStartCall()}
                  disabled={requestingMedia}
                  className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2 text-xs font-extrabold text-white shadow-lg transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {pendingOutgoing.callType === 'video' ? <Video size={14} /> : <Phone size={14} />}
                  <span>{requestingMedia ? 'Requesting access…' : 'Allow & Continue'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 2. Incoming Call Modal (Receiver: Allow & Accept / Decline) ── */}
      <AnimatePresence>
        {incomingCall && !activeCall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[115] flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              style={{ background: 'linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%)' }}
              className="w-full max-w-sm rounded-3xl border border-white/60 p-6 text-center text-[#111111] shadow-2xl"
            >
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#111111]/10 bg-white/70 px-3 py-1">
                <img src="/logo-icon.png" alt="Mistry Gems" className="h-4 w-4 rounded object-contain" />
                <span className="text-[11px] font-extrabold text-[#111111]">Mistry Gems Call</span>
              </div>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#0B1F4D] text-white shadow-xl animate-pulse">
                {incomingCall.callType === 'video' ? <Video size={26} /> : <PhoneIncoming size={26} />}
              </div>
              <p className="mt-4 text-[11px] font-extrabold uppercase tracking-widest text-[#0B1F4D]">
                Incoming {incomingCall.callType === 'video' ? 'Video' : 'Voice'} Call
              </p>
              <h3 className="mt-1 font-heading text-xl font-extrabold" style={{ color: '#111111' }}>
                {incomingCall.callerName}
              </h3>
              <p className="mt-1 text-xs font-medium text-[#3A3A40]">
                Allow {incomingCall.callType === 'video' ? 'camera & microphone' : 'microphone'} access to answer.
              </p>

              {permissionError && (
                <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/15 px-3 py-2 text-xs font-medium text-red-900 text-left">
                  {permissionError}
                </p>
              )}

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void declineIncomingCall()}
                  disabled={requestingMedia}
                  className="inline-flex items-center gap-2 rounded-full bg-red-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg hover:bg-red-600 transition-colors"
                >
                  <PhoneOff size={15} />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  onClick={() => void acceptIncomingCall()}
                  disabled={requestingMedia}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg hover:bg-emerald-700 transition-colors disabled:opacity-60"
                >
                  {incomingCall.callType === 'video' ? <Video size={15} /> : <Phone size={15} />}
                  <span>{requestingMedia ? 'Connecting…' : 'Allow & Accept'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 3. Active Audio / Video Call Overlay ── */}
      <AnimatePresence>
        {activeCall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-3 sm:p-6 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{ background: 'linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%)' }}
              className="relative flex h-[min(88vh,760px)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/60 text-[#111111] shadow-2xl"
            >
              {/* Floating Top Call Header (WhatsApp-style) */}
              <div
                className={`absolute left-0 right-0 top-0 z-20 flex items-center justify-between gap-3 px-5 py-4 ${
                  activeCall.callType === 'video'
                    ? 'bg-gradient-to-b from-black/55 to-transparent text-white'
                    : 'bg-gradient-to-b from-white/50 to-transparent text-[#111111]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <img src="/logo-icon.png" alt="Mistry Gems" className="h-5 w-5 rounded-md bg-white/95 p-0.5 object-contain shadow-sm" />
                    <span
                      className="text-[10px] font-extrabold uppercase tracking-wider"
                      style={{ color: activeCall.callType === 'video' ? '#E0F2FE' : '#0B1F4D' }}
                    >
                      Mistry Gems {activeCall.callType === 'video' ? 'Video Call' : 'Voice Call'}
                    </span>
                  </div>
                  <h3
                    className="mt-0.5 truncate font-heading text-base font-extrabold"
                    style={{ color: activeCall.callType === 'video' ? '#FFFFFF' : '#111111' }}
                  >
                    {activeCall.peerName}
                  </h3>
                  <p
                    className={`text-xs font-semibold ${
                      activeCall.callType === 'video' ? 'text-sky-200' : 'text-[#0B1F4D]'
                    }`}
                  >
                    {activeCall.status === 'ringing'
                      ? 'Ringing…'
                      : `${activeCall.callType === 'video' ? 'Video Connected' : 'Voice Call'} · ${formatDuration(elapsedSeconds)}`}
                  </p>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-md ${
                    activeCall.callType === 'video'
                      ? 'border-white/25 bg-black/35 text-white'
                      : 'border-[#111111]/15 bg-white/70 text-[#111111]'
                  }`}
                >
                  {activeCall.callType === 'video' ? 'Direct Video' : 'Voice Call'}
                </span>
              </div>

              {/* Main media stage */}
              <div
                className="relative flex flex-1 items-center justify-center overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%)' }}
              >
                {/* WhatsApp-style full-screen self camera preview while ringing on a video call */}
                {activeCall.callType === 'video' && activeCall.status === 'ringing' && !cameraOff && (
                  <video
                    ref={ringingVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`absolute inset-0 h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                  />
                )}
                {activeCall.callType === 'video' && activeCall.status === 'ringing' && !cameraOff && (
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/55" />
                )}

                {/* Direct 1-to-1 Connected Video Call: Remote Video Full-Screen + Local Self PiP */}
                {activeCall.callType === 'video' && directStreams?.viewUrl && (
                  <>
                    {/* Background avatar while remote video frame connects */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
                      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#0B1F4D] text-2xl font-extrabold text-white shadow-xl ring-4 ring-white/60">
                        {getInitials(activeCall.peerName)}
                      </div>
                      <p className="text-xs font-semibold text-[#111111]">
                        Connecting video with {activeCall.peerName}…
                      </p>
                    </div>

                    {/* Remote Peer Full-Screen Video */}
                    <iframe
                      src={directStreams.viewUrl}
                      title="Customer Video"
                      allow="autoplay *; fullscreen *; speaker-selection *"
                      allowFullScreen
                      className="absolute inset-0 z-10 h-full w-full border-0"
                    />

                    {/* Local Self Camera Floating PiP (WhatsApp corner style) */}
                    <div className="absolute bottom-24 right-4 z-20 h-36 w-28 sm:h-44 sm:w-56 overflow-hidden rounded-2xl border-2 border-white/80 bg-[#0B1F4D]/80 shadow-2xl">
                      <iframe
                        key={`push-${facingMode}`}
                        ref={callIframeRef}
                        src={directStreams.pushUrl}
                        title="Your Camera"
                        allow="camera *; microphone *; autoplay *"
                        className={`h-full w-full border-0 ${cameraOff ? 'opacity-0' : 'opacity-100'}`}
                      />
                      {cameraOff && (
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-white/85">
                          <VideoOff size={20} />
                          <span className="text-[10px] font-semibold">Camera off</span>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Direct Voice Call Hidden Audio Transport */}
                {activeCall.callType === 'audio' && directStreams?.pushUrl && (
                  <iframe
                    ref={callIframeRef}
                    src={directStreams.pushUrl}
                    title="Mistry Gems Voice Call"
                    allow="microphone *; autoplay *; speaker-selection *"
                    className="pointer-events-none absolute bottom-0 right-0 h-1 w-1 opacity-0 border-0"
                  />
                )}

                {/* Ringing / Voice Call Center Avatar Stage */}
                {(activeCall.callType === 'audio' || activeCall.status !== 'connected') && (
                  <div className="relative z-10 flex flex-col items-center justify-center gap-4 px-6 text-center">
                    <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-[#0B1F4D] text-3xl font-extrabold text-white shadow-2xl ring-4 ring-white/70">
                      {getInitials(activeCall.peerName)}
                      {activeCall.status === 'ringing' && (
                        <span className="absolute inset-0 rounded-full border-2 border-white/70 animate-ping" />
                      )}
                    </div>
                    <div>
                      <p
                        className={`text-lg font-extrabold ${
                          activeCall.callType === 'video' && !cameraOff ? 'text-white drop-shadow' : 'text-[#111111]'
                        }`}
                      >
                        {activeCall.peerName}
                      </p>
                      <p
                        className={`mt-1 text-xs font-semibold ${
                          activeCall.callType === 'video' && !cameraOff ? 'text-white/90 drop-shadow' : 'text-[#3A3A40]'
                        }`}
                      >
                        {activeCall.status === 'ringing'
                          ? `Ringing ${activeCall.peerName}…`
                          : `Live Voice Connected · ${formatDuration(elapsedSeconds)}`}
                      </p>
                      {activeCall.status === 'connected' && (
                        <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-600/15 px-3 py-1 text-[11px] font-bold text-emerald-900">
                          <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
                          {micMuted ? 'Microphone Muted' : 'Audio Live — Speak Now'}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* WhatsApp-style Floating Bottom Controls Pill (always visible for Voice & Video) */}
              <div className="absolute bottom-6 left-0 right-0 z-30 flex items-center justify-center">
                <div className="flex items-center gap-3.5 rounded-full border border-white/25 bg-[#121315]/85 px-5 py-2.5 shadow-2xl backdrop-blur-xl">
                  {activeCall.callType === 'video' && (
                    <button
                      type="button"
                      onClick={switchCameraFacing}
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 active:scale-95"
                      title={facingMode === 'user' ? 'Switch to Back Camera' : 'Switch to Front Camera'}
                      aria-label={facingMode === 'user' ? 'Switch to Back Camera' : 'Switch to Front Camera'}
                    >
                      <RefreshCw size={19} />
                    </button>
                  )}

                  {activeCall.callType === 'video' && (
                    <button
                      type="button"
                      onClick={toggleCamera}
                      className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                        cameraOff
                          ? 'bg-red-500 text-white'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                      title={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                      aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                    >
                      {cameraOff ? <VideoOff size={20} /> : <Video size={20} />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={toggleMic}
                    className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                      micMuted
                        ? 'bg-red-500 text-white'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                    title={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                    aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                  >
                    {micMuted ? <MicOff size={20} /> : <Mic size={20} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => void endCall(true)}
                    className="flex h-12 w-14 items-center justify-center rounded-full bg-red-500 text-white shadow-lg transition-colors hover:bg-red-600"
                    title="End call"
                    aria-label="End call"
                  >
                    <PhoneOff size={20} />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </CallContext.Provider>
  )
}

export function useCall() {
  const ctx = useContext(CallContext)
  if (!ctx) throw new Error('useCall must be used within CallProvider')
  return ctx
}
