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
              backgroundPosition: `${(glyphIndex % columns) * -43}px ${Math.floor(glyphIndex / columns) * -53}px`,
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
        .body-profile-page .embroidered-glyph--lower {
          background-image: url("data:image/webp;base64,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") !important;
          background-size: 301px 212px !important;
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
