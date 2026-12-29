import { useEffect, useRef } from 'react'
import { Camera, CameraOff, Mic, MicOff, PhoneOff } from 'lucide-react'

export default function CallOverlay({ session, title }) {
  const localRef = useRef(null); const remoteRef = useRef(null)
  useEffect(() => { if (localRef.current && session.localStream) localRef.current.srcObject = session.localStream }, [session.localStream])
  useEffect(() => { if (remoteRef.current && session.remoteStream) remoteRef.current.srcObject = session.remoteStream }, [session.remoteStream])
  if (!session.call) return null
  const call = session.call
  if (call.error && !call.id) return <div className="call-toast" role="status">{call.error}<button onClick={() => session.finish(true)}>Dismiss</button></div>
  return <div className="call-backdrop"><section className="call-dialog" aria-label={`${call.media} call`}><div className="call-dialog-head"><span>{call.media === 'video' ? 'Video call' : 'Audio call'}</span><span className="experimental-tag">EXPERIMENTAL</span></div><div className={`call-video-stage ${call.media === 'audio' ? 'audio-call' : ''}`}><video ref={remoteRef} autoPlay playsInline className="remote-video" /><video ref={localRef} autoPlay playsInline muted className="local-video" />{!session.remoteStream && <div className="call-waiting"><span className="call-avatar">{initials(title)}</span><strong>{title}</strong><span>{call.direction === 'incoming' && call.status === 'ringing' ? 'Incoming call' : call.status === 'ringing' ? 'Calling…' : 'Connecting…'}</span></div>}{call.error && <p className="call-error">{call.error}</p>}</div><div className="call-controls">{call.status !== 'ringing' || call.direction === 'outgoing' ? <><button onClick={session.toggleMute} aria-label={session.muted ? 'Unmute microphone' : 'Mute microphone'}>{session.muted ? <MicOff size={18} /> : <Mic size={18} />}</button>{call.media === 'video' && <button onClick={session.toggleCamera} aria-label={session.cameraOff ? 'Turn camera on' : 'Turn camera off'}>{session.cameraOff ? <CameraOff size={18} /> : <Camera size={18} />}</button>}</> : <button onClick={() => session.finish(true)} aria-label="Decline call"><PhoneOff size={18} /></button>}{call.direction === 'incoming' && call.status === 'ringing' && <button className="accept-call" onClick={session.accept} aria-label="Accept call"><Mic size={18} /></button>}<button className="end-call" onClick={() => session.finish(false)} aria-label="End call"><PhoneOff size={18} /></button></div><p className="call-note">Calls use peer-to-peer WebRTC. Reliable connections may require your own TURN service.</p></section></div>
}

function initials(name = '') { return name.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('') || 'SS' }
