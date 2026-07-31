"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";

const measurementFields = [
  { key: "height", label: "Height", required: true },
  { key: "bust", label: "Bust", required: true },
  { key: "underbust", label: "Underbust", required: false },
  { key: "waist", label: "Waist", required: true },
  { key: "highHip", label: "High hip", required: false },
  { key: "fullHip", label: "Full hip", required: true },
  { key: "inseam", label: "Inseam", required: true },
  { key: "shoulderWidth", label: "Shoulder width", required: false },
] as const;

type MeasurementKey = (typeof measurementFields)[number]["key"];
type Measurements = Record<MeasurementKey, string>;
type Units = "in" | "cm";

const emptyMeasurements: Measurements = {
  height: "",
  bust: "",
  underbust: "",
  waist: "",
  highHip: "",
  fullHip: "",
  inseam: "",
  shoulderWidth: "",
};

const usernameSymbols = "!?.,:;@#$%&*-_+=/\\()[]{}";

function EmbroideredUsername({ username }: { username: string }) {
  return (
    <span className="body-profile-header__username" aria-label={username}>
      {Array.from(username.toLowerCase()).map((character, characterIndex) => {
        if (character === " ") {
          return <span className="embroidered-glyph embroidered-glyph--space" key={characterIndex} />;
        }

        const letterIndex = character.charCodeAt(0) - 97;
        const digitIndex = character >= "0" && character <= "9" ? Number(character) : -1;
        const symbolIndex = usernameSymbols.indexOf(character);
        const atlas = letterIndex >= 0 && letterIndex < 26 ? "lower" : digitIndex >= 0 ? "digits" : symbolIndex >= 0 ? "symbols" : "";
        const glyphIndex = atlas === "lower" ? letterIndex : atlas === "digits" ? digitIndex : symbolIndex;
        const columns = atlas === "lower" ? 7 : atlas === "digits" ? 5 : 6;

        if (!atlas) return null;

        return (
          <span
            className={`embroidered-glyph embroidered-glyph--${atlas}`}
            key={`${character}-${characterIndex}`}
            style={{
              backgroundPosition: `${(glyphIndex % columns) * -32}px ${Math.floor(glyphIndex / columns) * -53}px`,
            }}
          />
        );
      })}
    </span>
  );
}

function FullBodyGuide() {
  return (
    <svg
      className="body-capture__guide"
      viewBox="0 0 300 520"
      aria-hidden="true"
    >
      <path
        d="M61 35H28v33M239 35h33v33M61 485H28v-33M239 485h33v-33"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <circle
        cx="150"
        cy="83"
        r="35"
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 7"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <path
        d="M116 126c-17 17-21 49-22 86l-18 118m108-204c17 17 21 49 22 86l18 118M116 126c8 12 60 12 68 0l-12 176 19 151m-75-327 12 176-19 151m19-151h44"
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 7"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function resizeImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      const longestEdge = Math.max(image.naturalWidth, image.naturalHeight);
      const scale = Math.min(1, 1800 / longestEdge);
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")?.drawImage(image, 0, 0, width, height);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL("image/jpeg", 0.88));
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("That image could not be opened."));
    };

    image.src = objectUrl;
  });
}

export default function BodyProfileStudio({
  username,
}: {
  username: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState("");
  const [photo, setPhoto] = useState("");
  const [measurements, setMeasurements] =
    useState<Measurements>(emptyMeasurements);
  const [units, setUnits] = useState<Units>("in");
  const [consent, setConsent] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [doll, setDoll] = useState("");
  const [generationError, setGenerationError] = useState("");

  function clearCountdown() {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
  }

  function stopCamera() {
    clearCountdown();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function openCamera() {
    setCameraError("");
    setGenerationError("");

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is unavailable here. Upload a photo instead.");
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1080 },
          height: { ideal: 1920 },
        },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError(
        "The camera was blocked. Allow camera access in your browser or upload a photo.",
      );
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setCameraError("The camera is still waking up. Try again in a second.");
      return;
    }

    const longestEdge = Math.max(video.videoWidth, video.videoHeight);
    const scale = Math.min(1, 1800 / longestEdge);
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");

    if (!context) {
      setCameraError("The photo could not be captured. Please try again.");
      return;
    }

    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, width, height);
    setPhoto(canvas.toDataURL("image/jpeg", 0.88));
    setDoll("");
    setGenerationError("");
    stopCamera();
  }

  function startPictureCountdown() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setCameraError("The camera is still waking up. Try again in a second.");
      return;
    }

    clearCountdown();
    setCameraError("");
    let nextNumber = 5;
    setCountdown(nextNumber);

    countdownTimerRef.current = window.setInterval(() => {
      nextNumber -= 1;

      if (nextNumber === 0) {
        clearCountdown();
        capturePhoto();
        return;
      }

      setCountdown(nextNumber);
    }, 1000);
  }

  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/") || file.size > 12 * 1024 * 1024) {
      setCameraError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
      return;
    }

    try {
      setPhoto(await resizeImageFile(file));
      setDoll("");
      setCameraError("");
      setGenerationError("");
      stopCamera();
    } catch (error) {
      setCameraError(
        error instanceof Error ? error.message : "That image could not be opened.",
      );
    }
  }

  function updateMeasurement(key: MeasurementKey, value: string) {
    setMeasurements((current) => ({ ...current, [key]: value }));
  }

  const hasRequiredMeasurements = measurementFields
    .filter((field) => field.required)
    .every((field) => Number(measurements[field.key]) > 0);
  const canGenerate = Boolean(photo && consent && hasRequiredMeasurements);

  async function generateDoll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canGenerate || isGenerating) return;

    setIsGenerating(true);
    setGenerationError("");

    try {
      const response = await fetch("/api/dolls/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo, measurements, units, consent }),
      });
      const result = (await response.json()) as { doll?: string; error?: string };

      if (!response.ok || !result.doll) {
        throw new Error(result.error || "Your doll could not be generated.");
      }

      setDoll(result.doll);
    } catch (error) {
      setGenerationError(
        error instanceof Error ? error.message : "Your doll could not be generated.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <main className="body-profile-page">
      <style jsx global>{`
        .body-profile-page .body-profile-header__username {
          height: 53px !important;
        }

        .body-profile-page .embroidered-glyph {
          flex: 0 0 32px !important;
          width: 32px !important;
          height: 53px !important;
          margin-left: 0 !important;
        }

        .body-profile-page .embroidered-glyph--lower {
          background-image: url("data:image/webp;base64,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") !important;
          background-size: 224px 212px !important;
        }

        .body-profile-page .embroidered-glyph--digits {
          background-image: url("data:image/webp;base64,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") !important;
          background-size: 160px 106px !important;
        }

        .body-profile-page .embroidered-glyph--symbols {
          background-image: url("data:image/webp;base64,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") !important;
          background-size: 192px 212px !important;
        }
      `}</style>
      <header className="body-profile-header">
        <div>
          <p className="body-profile-header__howdy">
            <span className="body-profile-header__howdy-art" aria-hidden="true" />
            <EmbroideredUsername username={username} />
          </p>
          <h1 aria-label="Make your paper doll">
            <span className="body-profile-header__title-art" aria-hidden="true" />
          </h1>
        </div>
        <p className="body-profile-header__note">Picture on the left, measurements on the right—then watch your doll take your place.</p>
      </header>

      <form className="body-profile-layout" onSubmit={generateDoll}>
        <section className="body-profile-panel body-profile-panel--visual" aria-labelledby="photo-heading">
          <div className="body-profile-panel__heading">
            <span>01</span>
            <div>
              <h2 id="photo-heading">{doll ? "Your paper doll" : "Your full-length picture"}</h2>
              <p>{doll ? "A lightly illustrated version of you, ready to dress." : "Wear fitted clothing and keep your head and feet in frame."}</p>
            </div>
          </div>

          <div className={`body-capture${isGenerating ? " is-generating" : ""}`}>
            {doll ? (
              <img className="doll-stage__result" src={doll} alt="Your generated Stitch Circle paper doll" />
            ) : photo ? (
              <img className="body-capture__photo" src={photo} alt="Your selected full-body pose" />
            ) : (
              <video
                ref={videoRef}
                className={`body-capture__video${cameraOpen ? " is-visible" : ""}`}
                autoPlay
                muted
                playsInline
              />
            )}
            {!photo && !doll && <FullBodyGuide />}
            {!photo && !doll && !cameraOpen && (
              <p className="body-capture__empty">Stand straight, face forward, and let your arms rest naturally.</p>
            )}
            {countdown !== null && (
              <div
                key={countdown}
                className="body-capture__countdown"
                role="status"
                aria-live="assertive"
                aria-label={`Picture in ${countdown}`}
              >
                <strong>{countdown}</strong>
                <span>{countdown === 1 ? "Hold still" : "Get into position"}</span>
              </div>
            )}
            {isGenerating && (
              <div className="doll-stage__generating" role="status" aria-live="polite">
                <p>Stitching your likeness…</p>
                <div className="doll-loader" aria-hidden="true"><i /><i /><i /></div>
              </div>
            )}
          </div>

          <div className="body-capture__actions">
            {!photo && !doll && !cameraOpen && (
              <button className="stitched-button" type="button" onClick={openCamera}>
                Open camera
              </button>
            )}
            {!photo && !doll && cameraOpen && (
              <>
                <button
                  className="stitched-button"
                  type="button"
                  disabled={countdown !== null}
                  onClick={startPictureCountdown}
                >
                  {countdown !== null ? "Timer running…" : "Start 5-second timer"}
                </button>
                <button className="text-button" type="button" onClick={stopCamera}>
                  {countdown !== null ? "Cancel timer" : "Cancel"}
                </button>
              </>
            )}
            {!cameraOpen && !doll && (
              <label className="text-button body-capture__upload">
                {photo ? "Choose another" : "Upload instead"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} />
              </label>
            )}
            {photo && !doll && (
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setPhoto("");
                  setDoll("");
                }}
              >
                Remove
              </button>
            )}
            {doll && (
              <button className="text-button" type="button" onClick={() => { setPhoto(""); setDoll(""); }}>
                Take a new picture
              </button>
            )}
          </div>
          {cameraError && <p className="body-profile-error" role="alert">{cameraError}</p>}
          {generationError && <p className="body-profile-error" role="alert">{generationError}</p>}
        </section>

        <section className="body-profile-panel body-profile-panel--measurements" aria-labelledby="measurements-heading">
          <div className="body-profile-panel__heading body-profile-panel__heading--measurements">
            <span>02</span>
            <div>
              <h2 id="measurements-heading">Your measurements</h2>
              <p>Tiny stitches mark the required fields.</p>
            </div>
            <div className="unit-toggle" aria-label="Measurement units">
              {(["in", "cm"] as const).map((unit) => (
                <button
                  key={unit}
                  className={units === unit ? "is-active" : ""}
                  type="button"
                  onClick={() => setUnits(unit)}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>

          <div className="measurement-grid">
            {measurementFields.map((field) => (
              <label key={field.key}>
                <span>
                  {field.label}
                  {field.required && <i aria-label="required">✦</i>}
                </span>
                <div>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max={units === "in" ? "120" : "305"}
                    step="0.1"
                    value={measurements[field.key]}
                    required={field.required}
                    onChange={(event) => updateMeasurement(field.key, event.target.value)}
                  />
                  <em>{units}</em>
                </div>
              </label>
            ))}
          </div>

          <label className="body-consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>I am 18 or older, this is a picture of me, and I consent to creating my doll.</span>
          </label>

          <button
            className="stitched-button stitched-button--generate"
            type="submit"
            disabled={!canGenerate || isGenerating}
          >
            {isGenerating ? "Making your doll…" : doll ? "Make another version" : "Make my doll"}
          </button>
          <p className="doll-panel__privacy">
            Your original photo is sent only for this generation and is not displayed publicly.
          </p>
        </section>
      </form>
    </main>
  );
}
