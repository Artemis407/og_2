import { createFileRoute } from "@tanstack/react-router";

const PRELUDE = String.raw`<script>
(function () {
  var genericAlert = 'Something went wrong with WebRTC';
  var nativeAlert = window.alert.bind(window);
  window.alert = function (message) {
    if (String(message || '').indexOf(genericAlert) === 0) {
      window.parent.postMessage({ type: 'artemis-phone-state', state: 'error', message: 'Phone WebRTC adapter failed. Open Diagnostics for the exact media state.' }, window.location.origin);
      return;
    }
    nativeAlert(message);
  };
  var media = navigator.mediaDevices;
  if (!media || !media.getUserMedia) return;
  var original = media.getUserMedia.bind(media);
  media.getUserMedia = function (constraints) {
    var source = window.parent.__artemisPhoneSourceStream;
    if (constraints && constraints.audio && source && source.getAudioTracks) {
      var tracks = source.getAudioTracks().filter(function (track) { return track.readyState === 'live'; });
      if (tracks.length) return Promise.resolve(new MediaStream(tracks.map(function (track) { return track.clone(); })));
    }
    return original(constraints);
  };
  Object.defineProperty(media, '__artemisPatched', { value: true });
})();
</script>`;

const BRIDGE = String.raw`<script>
(function () {
  var last = '';
  var originalGetUserMedia = navigator.mediaDevices && navigator.mediaDevices.getUserMedia
    ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    : null;
  var artemisSourceStream = null;
  window.__artemisPhoneMedia = { providerInstalled: false, senderExists: false, trackAttached: false, connectionState: 'unavailable' };

  function peerConnection() {
    var session = window.my_session;
    var handler = session && session.sessionDescriptionHandler;
    return handler && handler.peerConnection ? handler.peerConnection : null;
  }

  function updatePhoneMedia() {
    var pc = peerConnection();
    var senders = pc && pc.getSenders ? pc.getSenders() : [];
    var audioSender = senders.find(function (sender) { return sender.track && sender.track.kind === 'audio'; });
    window.__artemisPhoneMedia.senderExists = !!audioSender;
    window.__artemisPhoneMedia.trackAttached = !!(audioSender && audioSender.track && audioSender.track.readyState === 'live');
    window.__artemisPhoneMedia.connectionState = pc ? (pc.connectionState || pc.iceConnectionState || 'unavailable') : 'unavailable';
  }

  window.__artemisInstallMicrophone = function (stream) {
    if (!stream || !stream.getAudioTracks || !stream.getAudioTracks().some(function (track) { return track.readyState === 'live'; })) return false;
    artemisSourceStream = stream;
    window.mediaStream = stream;
    window.__artemisPhoneMedia.providerInstalled = true;
    if (navigator.mediaDevices && originalGetUserMedia && !navigator.mediaDevices.__artemisPatched) {
      navigator.mediaDevices.getUserMedia = function (constraints) {
        if (constraints && constraints.audio && artemisSourceStream) {
          var tracks = artemisSourceStream.getAudioTracks().filter(function (track) { return track.readyState === 'live'; });
          if (tracks.length) return Promise.resolve(new MediaStream(tracks.map(function (track) { return track.clone(); })));
        }
        return originalGetUserMedia(constraints);
      };
      Object.defineProperty(navigator.mediaDevices, '__artemisPatched', { value: true });
    }
    return true;
  };
  function snapshot() {
    var registered = !!(window.ua && window.ua.isRegistered && window.ua.isRegistered());
    var state = 'offline';
    if (!window.ua) state = 'registering';
    else if (window.ringing) state = 'incoming';
    else if (window.incall) state = window.muted ? 'muted' : 'connected';
    else if (registered) state = 'ready';
    else state = 'disconnected';
    var payload = { type: 'artemis-phone-state', state: state, registered: registered, caller: window.caller || '', muted: !!window.muted };
    var encoded = JSON.stringify(payload);
    if (encoded !== last) { last = encoded; window.parent.postMessage(payload, window.location.origin); }
  }
  window.addEventListener('message', function (event) {
    if (event.origin !== window.location.origin || !event.data || event.data.type !== 'artemis-phone-command') return;
    try {
      switch (event.data.command) {
        case 'answer': if (window.ringing) window.dialButton(); break;
        case 'hangup':
          if (window.ringing && window.my_session) {
            window.my_session.reject({ statusCode: 486, reasonPhrase: 'Busy Here' });
            window.ringing = false; window.incall = false; window.my_session = false;
            if (window.ringAudio) { window.ringAudio.pause(); window.ringAudio.currentTime = 0; }
          } else if (window.incall) window.hangupCall();
          break;
        case 'mute': if (window.incall) window.muteButton(); break;
        case 'dtmf': if (window.incall && /^[0-9*#]+$/.test(event.data.value || '')) window.my_session.dtmf(event.data.value); break;
        case 'reconnect': if (window.ua) window.ua.register(); break;
      }
      setTimeout(snapshot, 30);
    } catch (error) {
      window.parent.postMessage({ type: 'artemis-phone-state', state: 'error', message: 'Phone command failed' }, window.location.origin);
    }
  });
  window.addEventListener('error', function () { window.parent.postMessage({ type: 'artemis-phone-state', state: 'error', message: 'WebRTC phone error' }, window.location.origin); });
  setInterval(snapshot, 250);
  setInterval(updatePhoneMedia, 250);
  snapshot();
})();
</script>`;

const DEFAULT_WEBPHONE_ASSET_ORIGIN = "https://phone.viciphone.com";

function webphoneAssetOrigin(): string {
  const configured = process.env.VICIDIAL_WEBPHONE_ASSET_ORIGIN || DEFAULT_WEBPHONE_ASSET_ORIGIN;
  const parsed = new URL(configured);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("VICIDIAL_WEBPHONE_ASSET_ORIGIN must use http or https");
  }
  return parsed.origin;
}

export function rewriteWebphoneDocument(
  html: string,
  assetOrigin = webphoneAssetOrigin(),
): string {
  const withBase = html.replace(
    /<head([^>]*)>/i,
    `<head$1><base href="${assetOrigin}/">${PRELUDE}`,
  );
  return withBase.replace(/<\/body>/i, `${BRIDGE}</body>`);
}

export const Route = createFileRoute("/api/vicidial/webphone")({
  server: {
    handlers: {
      GET: async () => {
        const { getVicidialWebphoneLaunch } = await import("@/server/vicidial/webphone.server");
        const launch = await getVicidialWebphoneLaunch();
        if (!launch.ok)
          return new Response(launch.message, {
            status: 401,
            headers: { "cache-control": "no-store" },
          });
        const upstream = await fetch(launch.url, {
          headers: { "user-agent": "Artemis Webphone Bridge/1.0" },
          cache: "no-store",
        });
        if (!upstream.ok) return new Response("Phone engine unavailable", { status: 502 });
        const html = rewriteWebphoneDocument(await upstream.text());
        const assetOrigin = webphoneAssetOrigin();
        return new Response(html, {
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "no-store, private",
            "referrer-policy": "same-origin",
            "content-security-policy": `default-src 'self' ${assetOrigin} https://webrtc.github.io; script-src 'self' 'unsafe-inline' ${assetOrigin} https://webrtc.github.io; style-src 'self' 'unsafe-inline' ${assetOrigin}; img-src 'self' data: ${assetOrigin}; media-src 'self' ${assetOrigin} blob:; connect-src 'self' wss: ${assetOrigin}; frame-ancestors 'self'`,
          },
        });
      },
    },
  },
});
