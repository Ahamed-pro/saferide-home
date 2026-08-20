import React from 'react';


export default function CallOverlay({ callState, peerInfo, onAccept, onDecline, onEnd, remoteAudioRef }) {
  if (callState === 'idle') return <audio ref={remoteAudioRef} autoPlay style={{ display: 'none' }} />;

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay style={{ display: 'none' }} />
      <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-6">
        <div className="card p-5 w-full max-w-sm text-center shadow-2xl">
          {callState === 'ringing' && (
            <>
              <div className="text-sm text-slate-400 mb-1">Incoming call</div>
              <div className="font-display text-lg font-semibold mb-4">{peerInfo?.name}</div>
              <div className="flex gap-3 justify-center">
                <button onClick={onDecline} className="btn-danger flex-1">Decline</button>
                <button onClick={onAccept} className="btn-primary flex-1">📞 Answer</button>
              </div>
            </>
          )}
          {callState === 'calling' && (
            <>
              <div className="text-sm text-slate-400 mb-1">Calling…</div>
              <div className="font-display text-lg font-semibold mb-4">{peerInfo?.name}</div>
              <button onClick={onEnd} className="btn-danger w-full">Cancel</button>
            </>
          )}
          {callState === 'in-call' && (
            <>
              <div className="text-sm text-teal-400 mb-1">● On call</div>
              <div className="font-display text-lg font-semibold mb-4">{peerInfo?.name}</div>
              <button onClick={onEnd} className="btn-danger w-full">🔴 End call</button>
            </>
          )}
        </div>
      </div>
    </>
  );
}