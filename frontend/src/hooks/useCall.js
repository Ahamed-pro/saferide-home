import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../services/socket';


const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];


export default function useCall() {
  const [callState, setCallState] = useState('idle'); 
  const [peerInfo, setPeerInfo] = useState(null); 
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const pendingCandidatesRef = useRef([]);

  const cleanup = useCallback(() => {
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (localStreamRef.current) { localStreamRef.current.getTracks().forEach((t) => t.stop()); localStreamRef.current = null; }
    pendingCandidatesRef.current = [];
    setCallState('idle');
    setPeerInfo(null);
  }, []);

  const createPeerConnection = useCallback((toUserId) => {
    const socket = getSocket();
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pc.onicecandidate = (e) => {
      if (e.candidate && socket) socket.emit('call:ice', { toUserId, candidate: e.candidate });
    };
    pc.ontrack = (e) => {
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = e.streams[0];
    };
    pcRef.current = pc;
    return pc;
  }, []);

  const startCall = useCallback(async (targetUserId, targetName) => {
    const socket = getSocket();
    if (!socket) return alert('Not connected — please refresh and try again.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      const pc = createPeerConnection(targetUserId);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('call:offer', { toUserId: targetUserId, sdp: offer });
      setPeerInfo({ userId: targetUserId, name: targetName });
      setCallState('calling');
    } catch (err) {
      alert('Could not access microphone: ' + err.message);
    }
  }, [createPeerConnection]);

  const acceptCall = useCallback(async () => {
    if (!peerInfo?.offer) return;
    const socket = getSocket();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      const pc = createPeerConnection(peerInfo.userId);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(peerInfo.offer));
      pendingCandidatesRef.current.forEach((c) => pc.addIceCandidate(new RTCIceCandidate(c)));
      pendingCandidatesRef.current = [];
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('call:answer', { toUserId: peerInfo.userId, sdp: answer });
      setCallState('in-call');
    } catch (err) {
      alert('Could not access microphone: ' + err.message);
      cleanup();
    }
  }, [peerInfo, createPeerConnection, cleanup]);

  const declineCall = useCallback(() => {
    const socket = getSocket();
    if (socket && peerInfo) socket.emit('call:reject', { toUserId: peerInfo.userId });
    cleanup();
  }, [peerInfo, cleanup]);

  const endCall = useCallback(() => {
    const socket = getSocket();
    if (socket && peerInfo) socket.emit('call:end', { toUserId: peerInfo.userId });
    cleanup();
  }, [peerInfo, cleanup]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onOffer = ({ fromUserId, fromName, sdp }) => {
      setPeerInfo({ userId: fromUserId, name: fromName || `User #${fromUserId}`, offer: sdp });
      setCallState('ringing');
    };
    const onAnswer = async ({ sdp }) => {
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
        pendingCandidatesRef.current.forEach((c) => pcRef.current.addIceCandidate(new RTCIceCandidate(c)));
        pendingCandidatesRef.current = [];
        setCallState('in-call');
      }
    };
    const onIce = ({ candidate }) => {
      if (pcRef.current?.remoteDescription) {
        pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    };
    const onEnd = () => cleanup();
    const onReject = () => { alert('Call was declined.'); cleanup(); };

    socket.on('call:offer', onOffer);
    socket.on('call:answer', onAnswer);
    socket.on('call:ice', onIce);
    socket.on('call:end', onEnd);
    socket.on('call:reject', onReject);

    return () => {
      socket.off('call:offer', onOffer);
      socket.off('call:answer', onAnswer);
      socket.off('call:ice', onIce);
      socket.off('call:end', onEnd);
      socket.off('call:reject', onReject);
    };
  }, [cleanup]);

  return { callState, peerInfo, startCall, acceptCall, declineCall, endCall, remoteAudioRef };
}