import { useCallback, useEffect, useRef, useState } from 'react'

function iceServers() {
  const servers = [{ urls: import.meta.env.VITE_STUN_URL || 'stun:stun.l.google.com:19302' }]
  if (import.meta.env.VITE_TURN_URL) servers.push({ urls: import.meta.env.VITE_TURN_URL, username: import.meta.env.VITE_TURN_USERNAME, credential: import.meta.env.VITE_TURN_CREDENTIAL })
  return servers
}

export function useCallSession(socket) {
  const [call, setCall] = useState(null)
  const [localStream, setLocalStream] = useState(null)
  const [remoteStream, setRemoteStream] = useState(null)
  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const callRef = useRef(null)
  const peerRef = useRef(null)
  const streamRef = useRef(null)
  const candidates = useRef([])
  const activeCall = useRef(null)
  useEffect(() => { callRef.current = call }, [call])

  const closeMedia = useCallback(() => {
    peerRef.current?.close()
    peerRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    candidates.current = []
    setLocalStream(null)
    setRemoteStream(null)
    setMuted(false)
    setCameraOff(false)
  }, [])

  const preparePeer = useCallback(async (media, callId) => {
    if (peerRef.current) return peerRef.current
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: media === 'video' })
    streamRef.current = stream
    setLocalStream(stream)
    const peer = new RTCPeerConnection({ iceServers: iceServers() })
    peerRef.current = peer
    stream.getTracks().forEach((track) => peer.addTrack(track, stream))
    peer.ontrack = (event) => setRemoteStream(event.streams[0])
    peer.onicecandidate = (event) => { if (event.candidate) socket?.emit('call:signal', { callId, signalType: 'ice', signal: event.candidate.toJSON() }) }
    peer.onconnectionstatechange = () => { if (peer.connectionState === 'connected') setCall((current) => current?.id === callId ? { ...current, status: 'connected' } : current) }
    return peer
  }, [socket])

  useEffect(() => {
    if (!socket) return undefined
    const incoming = (event) => { activeCall.current = event.callId; setCall({ id: event.callId, conversationId: event.conversationId, media: event.media, direction: 'incoming', status: 'ringing' }) }
    const accepted = async ({ callId }) => {
      if (activeCall.current !== callId) return
      setCall((current) => current ? { ...current, status: 'connecting' } : current)
      try {
        const peer = await preparePeer(callRef.current?.media || 'audio', callId)
        const offer = await peer.createOffer()
        await peer.setLocalDescription(offer)
        socket.emit('call:signal', { callId, signalType: 'offer', signal: peer.localDescription.toJSON() })
      } catch { socket.emit('call:end', { callId }); closeMedia(); setCall(null) }
    }
    const signal = async ({ callId, signalType, signal }) => {
      if (activeCall.current !== callId) return
      try {
        const peer = await preparePeer(callRef.current?.media || 'audio', callId)
        if (signalType === 'offer') {
          await peer.setRemoteDescription(new RTCSessionDescription(signal))
          for (const candidate of candidates.current) await peer.addIceCandidate(candidate)
          candidates.current = []
          const answer = await peer.createAnswer()
          await peer.setLocalDescription(answer)
          socket.emit('call:signal', { callId, signalType: 'answer', signal: peer.localDescription.toJSON() })
          setCall((value) => value ? { ...value, status: 'connecting' } : value)
        } else if (signalType === 'answer') {
          await peer.setRemoteDescription(new RTCSessionDescription(signal))
          for (const candidate of candidates.current) await peer.addIceCandidate(candidate)
          candidates.current = []
        } else if (signalType === 'ice') {
          if (peer.remoteDescription) await peer.addIceCandidate(new RTCIceCandidate(signal))
          else candidates.current.push(new RTCIceCandidate(signal))
        }
      } catch { setCall((current) => current ? { ...current, error: 'Connection setup failed. Check microphone and camera permissions.' } : current) }
    }
    const ended = ({ callId }) => { if (activeCall.current === callId) { closeMedia(); activeCall.current = null; setCall(null) } }
    socket.on('call:incoming', incoming)
    socket.on('call:accepted', accepted)
    socket.on('call:signal', signal)
    socket.on('call:rejected', ended)
    socket.on('call:ended', ended)
    return () => { socket.off('call:incoming', incoming); socket.off('call:accepted', accepted); socket.off('call:signal', signal); socket.off('call:rejected', ended); socket.off('call:ended', ended) }
  }, [socket, preparePeer, closeMedia])

  useEffect(() => () => { peerRef.current?.close(); streamRef.current?.getTracks().forEach((track) => track.stop()) }, [])

  const start = (conversationId, media) => {
    if (!socket) return
    socket.emit('call:initiate', { conversationId, media }, (result) => {
      if (result?.ok) { activeCall.current = result.callId; setCall({ id: result.callId, conversationId, media, direction: 'outgoing', status: 'ringing' }) }
      else setCall({ error: result?.error || 'Could not start the call.' })
    })
  }
  const accept = async () => {
    const current = callRef.current
    if (!current) return
    try {
      await preparePeer(current.media, current.id)
      socket.emit('call:accept', { callId: current.id }, (result) => {
        if (!result?.ok) { closeMedia(); setCall({ error: 'This call is no longer available.' }) }
        else setCall((value) => value ? { ...value, status: 'connecting' } : value)
      })
    } catch { setCall((value) => value ? { ...value, error: 'Allow microphone and camera access to answer.' } : value) }
  }
  const finish = (reject = false) => { const callId = callRef.current?.id; if (callId && socket) socket.emit(reject ? 'call:reject' : 'call:end', { callId }); closeMedia(); activeCall.current = null; setCall(null) }
  const toggleMute = () => { const next = !muted; streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next }); setMuted(next) }
  const toggleCamera = () => { const next = !cameraOff; streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = !next }); setCameraOff(next) }
  return { call, localStream, remoteStream, muted, cameraOff, start, accept, finish, toggleMute, toggleCamera }
}
