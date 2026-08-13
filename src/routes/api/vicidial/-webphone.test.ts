import { describe, expect, it } from "vitest";

import { rewriteWebphoneDocument } from "./webphone";

describe("Artemis VICIphone bridge", () => {
  it("keeps the SIP engine same-origin and installs the real command bridge", () => {
    const result = rewriteWebphoneDocument(
      "<html><head></head><body><main>legacy phone</main></body></html>",
      "https://phone.example.test",
    );

    expect(result).toContain('<base href="https://phone.example.test/">');
    expect(result).toContain("artemis-phone-command");
    expect(result).toContain("artemis-phone-state");
    expect(result).toContain("window.dialButton()");
    expect(result).toContain("window.hangupCall()");
    expect(result).toContain("window.muteButton()");
    expect(result).toContain("window.my_session.dtmf(event.data.value)");
  });

  it("does not put credentials into the rewritten document", () => {
    const result = rewriteWebphoneDocument(
      "<html><head></head><body></body></html>",
      "https://phone.example.test",
    );
    expect(result).not.toMatch(/password|passwd|secret/i);
  });

  it("installs the microphone prelude before legacy phone scripts and suppresses its generic alert", () => {
    const result = rewriteWebphoneDocument(
      '<html><head><script src="js/vici_phone.js"></script></head><body></body></html>',
      "https://phone.example.test",
    );
    expect(result.indexOf("__artemisPhoneSourceStream")).toBeLessThan(
      result.indexOf('src="js/vici_phone.js"'),
    );
    expect(result).toContain("navigator.mediaDevices");
    expect(result).toContain("Something went wrong with WebRTC");
    expect(result).toContain("Phone WebRTC adapter failed");
  });
});
