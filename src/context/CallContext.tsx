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
  offer: RTCSessionDescriptionInit
}

interface ActiveCallState {
  callId: string
  peerId: string
  peerName: string
  callType: CallType
  role: 'caller' | 'callee'
  status: 'ringing' | 'connecting' | 'connected'
}

interface CallContextValue {
  startCall: (params: StartCallParams) => void
  isInCall: boolean
}

const CallContext = createContext<CallContextValue | undefined>(undefined)

const CUSTOM_TURN_URL = import.meta.env.VITE_TURN_URL as string | undefined
const CUSTOM_TURN_USER = import.meta.env.VITE_TURN_USERNAME as string | undefined
const CUSTOM_TURN_PASS = import.meta.env.VITE_TURN_CREDENTIAL as string | undefined

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.relay.metered.ca:80' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    {
      urls: 'turns:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    ...(CUSTOM_TURN_URL
      ? [
          {
            urls: CUSTOM_TURN_URL,
            ...(CUSTOM_TURN_USER ? { username: CUSTOM_TURN_USER } : {}),
            ...(CUSTOM_TURN_PASS ? { credential: CUSTOM_TURN_PASS } : {}),
          },
        ]
      : []),
  ],
  iceCandidatePoolSize: 10,
}

function waitForIceGathering(pc: RTCPeerConnection, timeoutMs = 1800): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise(resolve => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      pc.removeEventListener('icegatheringstatechange', onStateChange)
      window.clearTimeout(timer)
      resolve()
    }
    const onStateChange = () => {
      if (pc.iceGatheringState === 'complete') finish()
    }
    pc.addEventListener('icegatheringstatechange', onStateChange)
    const timer = window.setTimeout(finish, timeoutMs)
  })
}

function serializeDescription(desc: RTCSessionDescription | null): RTCSessionDescriptionInit | null {
  if (!desc) return null
  return { type: desc.type, sdp: desc.sdp }
}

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
    const reg = await navigator.serviceWorker.register('/sw.js').catch(() => navigator.serviceWorker.ready)
    const readyReg = reg || (await navigator.serviceWorker.ready)
    if (!readyReg?.pushManager) return

    const keyRes = await fetch('/api/push')
    if (!keyRes.ok) return
    const { publicKey } = await keyRes.json()
    if (!publicKey) return

    let subscription = await readyReg.pushManager.getSubscription()
    if (!subscription) {
      subscription = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      })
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
    // Push subscription is best-effort (unsupported browser or offline)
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

  // Step 3: Active WebRTC call state
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null)
  const [micMuted, setMicMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false)
  const [audioBlocked, setAudioBlocked] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const pcRef = useRef<RTCPeerConnection | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const remoteStreamRef = useRef<MediaStream | null>(null)
  const localVideoRef = useRef<HTMLVideoElement | null>(null)
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null)
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null)
  const ringtoneRef = useRef<HTMLAudioElement | null>(null)

  const activeCallRef = useRef<ActiveCallState | null>(null)
  activeCallRef.current = activeCall
  const incomingCallRef = useRef<IncomingCallData | null>(null)
  incomingCallRef.current = incomingCall

  const appliedCandidatesRef = useRef<Set<string>>(new Set())
  const answerAppliedRef = useRef(false)
  const ignoredIncomingIdsRef = useRef<Set<string>>(new Set())

  const attachStreamsToElements = useCallback(() => {
    if (localVideoRef.current && localStreamRef.current) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current
      }
      void localVideoRef.current.play().catch(() => {})
    }
    if (remoteVideoRef.current && remoteStreamRef.current) {
      if (remoteVideoRef.current.srcObject !== remoteStreamRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current
      }
      void remoteVideoRef.current.play().catch(() => {})
    }
    if (remoteAudioRef.current && remoteStreamRef.current) {
      if (remoteAudioRef.current.srcObject !== remoteStreamRef.current) {
        remoteAudioRef.current.srcObject = remoteStreamRef.current
      }
      remoteAudioRef.current.muted = false
      remoteAudioRef.current.volume = 1
      void remoteAudioRef.current.play().then(() => {
        setAudioBlocked(false)
      }).catch(() => {
        setAudioBlocked(true)
      })
    }
  }, [])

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

  const cleanupCall = useCallback(() => {
    stopRingtone()
    if (pcRef.current) {
      pcRef.current.onicecandidate = null
      pcRef.current.ontrack = null
      pcRef.current.onconnectionstatechange = null
      pcRef.current.oniceconnectionstatechange = null
      pcRef.current.close()
      pcRef.current = null
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop())
      localStreamRef.current = null
    }
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach(track => track.stop())
      remoteStreamRef.current = null
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null

    appliedCandidatesRef.current.clear()
    answerAppliedRef.current = false
    setActiveCall(null)
    setMicMuted(false)
    setCameraOff(false)
    setHasRemoteVideo(false)
    setAudioBlocked(false)
    setElapsedSeconds(0)
  }, [])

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

  const requestUserMedia = useCallback(async (callType: CallType): Promise<MediaStream> => {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      throw new Error('Your browser does not support audio/video calls on this connection (HTTPS required).')
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: callType === 'video' ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } : false,
      })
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

  const createPeerConnection = useCallback((callIdRef: { current: string | null }, queuedIce: RTCIceCandidateInit[]) => {
    const pc = new RTCPeerConnection(RTC_CONFIG)
    const remoteStream = new MediaStream()
    remoteStreamRef.current = remoteStream

    pc.ontrack = event => {
      event.streams[0]?.getTracks().forEach(track => {
        if (!remoteStream.getTracks().some(t => t.id === track.id)) {
          remoteStream.addTrack(track)
        }
      })
      if (!event.streams[0] && event.track) {
        if (!remoteStream.getTracks().some(t => t.id === event.track.id)) {
          remoteStream.addTrack(event.track)
        }
      }
      setHasRemoteVideo(remoteStream.getVideoTracks().length > 0)
      attachStreamsToElements()
    }

    pc.onicecandidate = event => {
      if (!event.candidate) return
      const candidateJson = event.candidate.toJSON()
      if (callIdRef.current) {
        void fetch('/api/call', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'ice', callId: callIdRef.current, candidate: candidateJson }),
        }).catch(() => {})
      } else {
        queuedIce.push(candidateJson)
      }
    }

    let restartedOnce = false
    const handleConnected = () => {
      setActiveCall(prev => (prev ? { ...prev, status: 'connected' } : prev))
      attachStreamsToElements()
    }
    const handleFailed = () => {
      if (!restartedOnce && typeof pc.restartIce === 'function') {
        restartedOnce = true
        try {
          pc.restartIce()
          return
        } catch {
          // fall through to end call
        }
      }
      showToast('Call connection failed. Please check your network and try again.', 'error')
      void endCall(true)
    }

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
        handleConnected()
      } else if (pc.iceConnectionState === 'failed') {
        handleFailed()
      }
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        handleConnected()
      } else if (pc.connectionState === 'failed') {
        handleFailed()
      } else if (pc.connectionState === 'closed') {
        void endCall(false)
      }
    }

    pcRef.current = pc
    return pc
  }, [attachStreamsToElements, endCall, showToast])

  // Open pre-call "Allow & Continue" prompt
  const startCall = useCallback((params: StartCallParams) => {
    if (activeCallRef.current) {
      showToast('You are already in an active call.', 'info')
      return
    }
    setPermissionError(null)
    setPendingOutgoing(params)
  }, [showToast])

  // User clicked "Allow & Continue" on outgoing call permission modal
  const confirmAndStartCall = useCallback(async () => {
    if (!pendingOutgoing) return
    setRequestingMedia(true)
    setPermissionError(null)
    const callIdHolder = { current: null as string | null }
    const queuedIce: RTCIceCandidateInit[] = []

    try {
      const stream = await requestUserMedia(pendingOutgoing.callType)
      localStreamRef.current = stream

      const pc = createPeerConnection(callIdHolder, queuedIce)
      stream.getTracks().forEach(track => pc.addTrack(track, stream))

      const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: pendingOutgoing.callType === 'video' })
      await pc.setLocalDescription(offer)
      await waitForIceGathering(pc, 1800)

      const res = await fetch('/api/call', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          action: 'start',
          calleeId: pendingOutgoing.peerId,
          calleeName: pendingOutgoing.peerName,
          callType: pendingOutgoing.callType,
          offer: serializeDescription(pc.localDescription),
        }),
      })

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.error || 'Could not start call.')
      }

      const data = await res.json()
      callIdHolder.current = String(data.id)

      // Flush any ICE candidates gathered before callId returned
      for (const candidate of queuedIce) {
        void fetch('/api/call', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ action: 'ice', callId: callIdHolder.current, candidate }),
        }).catch(() => {})
      }

      setActiveCall({
        callId: callIdHolder.current,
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
  }, [pendingOutgoing, requestUserMedia, createPeerConnection, cleanupCall])

  // Receiver clicked "Allow & Accept" on incoming call modal
  const acceptIncomingCall = useCallback(async () => {
    const incoming = incomingCallRef.current
    if (!incoming) return
    setRequestingMedia(true)
    setPermissionError(null)
    const callIdHolder = { current: incoming.id as string | null }
    const queuedIce: RTCIceCandidateInit[] = []

    try {
      const stream = await requestUserMedia(incoming.callType)
      localStreamRef.current = stream

      const pc = createPeerConnection(callIdHolder, queuedIce)
      stream.getTracks().forEach(track => pc.addTrack(track, stream))

      await pc.setRemoteDescription(new RTCSessionDescription(incoming.offer))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      await waitForIceGathering(pc, 1800)

      const res = await fetch('/api/call', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          action: 'answer',
          callId: incoming.id,
          answer: serializeDescription(pc.localDescription),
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
        status: 'connecting',
      })
    } catch (err) {
      cleanupCall()
      setPermissionError(err instanceof Error ? err.message : 'Unable to accept call.')
    } finally {
      setRequestingMedia(false)
    }
  }, [requestUserMedia, createPeerConnection, cleanupCall])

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

  // Attach media streams whenever the active call overlay mounts/updates
  useEffect(() => {
    if (!activeCall) return
    attachStreamsToElements()
  }, [activeCall, cameraOff, hasRemoteVideo, attachStreamsToElements])

  // Call duration timer
  useEffect(() => {
    if (!activeCall || activeCall.status !== 'connected') return
    const timer = window.setInterval(() => setElapsedSeconds(s => s + 1), 1000)
    return () => window.clearInterval(timer)
  }, [activeCall])

  // Subscribe signed-in user to background Web Push so calls arrive even when website is closed
  useEffect(() => {
    if (!isAuthenticated || !user) return
    void subscribeBrowserToBackgroundPush()

    const onPermissionGranted = () => {
      void subscribeBrowserToBackgroundPush()
    }
    window.addEventListener('mistry-notif-permission-granted', onPermissionGranted)
    return () => {
      window.removeEventListener('mistry-notif-permission-granted', onPermissionGranted)
    }
  }, [isAuthenticated, user])

  // Handle opening the app from a background call notification (?incomingCall=<id>&callAction=...)
  useEffect(() => {
    if (!isAuthenticated || !user) return
    const params = new URLSearchParams(location.search)
    const callId = params.get('incomingCall')
    if (!callId) return
    const callAction = params.get('callAction')

    // Clean query params so refresh doesn't re-trigger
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
        if (!data || data.status !== 'ringing' || !data.offer) return
        setPermissionError(null)
        setIncomingCall({
          id: data.id,
          callerId: data.callerId,
          callerName: data.callerName,
          callType: data.callType === 'video' ? 'video' : 'audio',
          offer: data.offer,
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
              title: `Incoming ${call.callType === 'video' ? 'Video' : 'Audio'} Call`,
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
      // Retry on first interaction if browser blocked autoplay before gesture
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

  // Poll active call state for SDP answer, ICE candidates, and remote end/decline
  useEffect(() => {
    if (!activeCall) return
    let cancelled = false

    const syncCall = async () => {
      const current = activeCallRef.current
      const pc = pcRef.current
      if (!current || !pc) return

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

        if (current.role === 'caller' && data.answer && !answerAppliedRef.current) {
          answerAppliedRef.current = true
          await pc.setRemoteDescription(new RTCSessionDescription(data.answer))
          setActiveCall(prev => (prev ? { ...prev, status: 'connecting' } : prev))
        }

        const remoteCandidates: RTCIceCandidateInit[] =
          current.role === 'caller' ? (data.calleeCandidates || []) : (data.callerCandidates || [])

        if (pc.remoteDescription) {
          for (const candidate of remoteCandidates) {
            const key = JSON.stringify(candidate)
            if (appliedCandidatesRef.current.has(key)) continue
            appliedCandidatesRef.current.add(key)
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate))
            } catch {
              // ignore late/duplicate candidates
            }
          }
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
  }, [activeCall?.callId, cleanupCall, showToast])

  // Cleanup on page unload
  useEffect(() => {
    return () => cleanupCall()
  }, [cleanupCall])

  const toggleMic = () => {
    const stream = localStreamRef.current
    if (!stream) return
    const nextMuted = !micMuted
    stream.getAudioTracks().forEach(track => {
      track.enabled = !nextMuted
    })
    setMicMuted(nextMuted)
  }

  const toggleCamera = () => {
    const stream = localStreamRef.current
    if (!stream) return
    const nextOff = !cameraOff
    stream.getVideoTracks().forEach(track => {
      track.enabled = !nextOff
    })
    setCameraOff(nextOff)
  }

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

      {/* Remote audio element (sr-only instead of display:none so browsers never throttle audio) */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="sr-only" />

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
                    <h3 className="font-heading text-base font-extrabold text-[#111111]">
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
                Incoming {incomingCall.callType === 'video' ? 'Video' : 'Audio'} Call
              </p>
              <h3 className="mt-1 font-heading text-xl font-extrabold text-[#111111]">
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
              className="relative flex h-[min(86vh,720px)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/60 text-[#111111] shadow-2xl"
            >
              {/* Top status bar */}
              <div
                className={`absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-5 py-4 ${
                  hasRemoteVideo && activeCall.callType === 'video'
                    ? 'bg-gradient-to-b from-black/65 to-transparent text-white'
                    : 'bg-gradient-to-b from-white/45 to-transparent text-[#111111]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <img src="/logo-icon.png" alt="Mistry Gems" className="h-5 w-5 rounded-md bg-white/90 p-0.5 object-contain shadow-sm" />
                    <span
                      className="text-[10px] font-extrabold uppercase tracking-wider"
                      style={{ color: hasRemoteVideo && activeCall.callType === 'video' ? '#E0F2FE' : '#0B1F4D' }}
                    >
                      Mistry Gems
                    </span>
                  </div>
                  <h3
                    className="mt-0.5 font-heading text-base font-extrabold"
                    style={{ color: hasRemoteVideo && activeCall.callType === 'video' ? '#FFFFFF' : '#111111' }}
                  >
                    {activeCall.peerName}
                  </h3>
                  <p
                    className={`text-xs font-semibold ${
                      hasRemoteVideo && activeCall.callType === 'video'
                        ? 'text-sky-200'
                        : 'text-[#0B1F4D]'
                    }`}
                  >
                    {activeCall.status === 'ringing'
                      ? 'Ringing…'
                      : activeCall.status === 'connecting'
                      ? 'Connecting…'
                      : `${activeCall.callType === 'video' ? 'Video' : 'Audio'} Call · ${formatDuration(elapsedSeconds)}`}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-md ${
                    hasRemoteVideo && activeCall.callType === 'video'
                      ? 'border-white/25 bg-black/40 text-white'
                      : 'border-[#111111]/15 bg-white/65 text-[#111111]'
                  }`}
                >
                  {activeCall.callType === 'video' ? 'Video Call' : 'Voice Call'}
                </span>
              </div>

              {/* Main media stage */}
              <div
                className="relative flex flex-1 items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #99D6F2 0%, #EFE6FC 50%, #FFB58A 100%)' }}
              >
                {activeCall.callType === 'video' ? (
                  <>
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className={`h-full w-full object-cover ${hasRemoteVideo ? 'opacity-100' : 'opacity-0'}`}
                    />
                    {!hasRemoteVideo && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                        <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#0B1F4D] text-2xl font-extrabold text-white shadow-2xl ring-4 ring-white/60">
                          {getInitials(activeCall.peerName)}
                          {activeCall.status !== 'connected' && (
                            <span className="absolute inset-0 rounded-full border-2 border-[#0B1F4D]/50 animate-ping" />
                          )}
                        </div>
                        <p className="text-sm font-semibold text-[#111111]">
                          {activeCall.status === 'ringing' ? `Calling ${activeCall.peerName}…` : 'Waiting for video…'}
                        </p>
                      </div>
                    )}

                    {/* Picture-in-picture local camera preview */}
                    <div className="absolute bottom-24 right-4 z-20 h-32 w-24 sm:h-40 sm:w-56 overflow-hidden rounded-2xl border border-white/70 bg-white/65 shadow-xl backdrop-blur-md">
                      <video
                        ref={localVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className={`h-full w-full object-cover -scale-x-100 ${cameraOff ? 'hidden' : 'block'}`}
                      />
                      {cameraOff && (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#3A3A40]">
                          <VideoOff size={20} />
                          <span className="text-[11px] font-semibold">Camera off</span>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-4 px-6 text-center">
                    <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-[#0B1F4D] text-3xl font-extrabold text-white shadow-2xl ring-4 ring-white/60">
                      {getInitials(activeCall.peerName)}
                      {activeCall.status !== 'connected' && (
                        <span className="absolute inset-0 rounded-full border-2 border-[#0B1F4D]/50 animate-ping" />
                      )}
                    </div>
                    <div>
                      <p className="text-lg font-extrabold text-[#111111]">{activeCall.peerName}</p>
                      <p className="mt-1 text-xs font-semibold text-[#3A3A40]">
                        {activeCall.status === 'ringing'
                          ? 'Waiting for answer…'
                          : activeCall.status === 'connecting'
                          ? 'Establishing secure voice connection…'
                          : `Connected · ${formatDuration(elapsedSeconds)}`}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Tap-to-unmute audio fallback if browser autoplay blocked speaker output */}
              {audioBlocked && (
                <div className="absolute bottom-20 left-0 right-0 z-20 flex justify-center">
                  <button
                    type="button"
                    onClick={() => attachStreamsToElements()}
                    className="rounded-full bg-[#0B1F4D] px-4 py-1.5 text-xs font-bold text-white shadow-lg hover:bg-[#143275]"
                  >
                    Tap to Enable Call Audio
                  </button>
                </div>
              )}

              {/* Bottom Controls Bar */}
              <div className="absolute bottom-5 left-0 right-0 z-20 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border shadow-lg transition-colors ${
                    micMuted
                      ? 'border-red-500/50 bg-red-500 text-white'
                      : 'border-white/50 bg-[#111111]/85 text-white hover:bg-[#111111]'
                  }`}
                  title={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                  aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                >
                  {micMuted ? <MicOff size={20} /> : <Mic size={20} />}
                </button>

                {activeCall.callType === 'video' && (
                  <button
                    type="button"
                    onClick={toggleCamera}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border shadow-lg transition-colors ${
                      cameraOff
                        ? 'border-red-500/50 bg-red-500 text-white'
                        : 'border-white/50 bg-[#111111]/85 text-white hover:bg-[#111111]'
                    }`}
                    title={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                    aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                  >
                    {cameraOff ? <VideoOff size={20} /> : <Video size={20} />}
                  </button>
                )}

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
